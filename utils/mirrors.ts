import { REMOTE_BASE_URL } from '../constants';
import type { BlueprintIndex } from '../types';

const repo = '1264600905/Universal-Blueprints-Online-Server';
const sources = {
  GitHub: REMOTE_BASE_URL,
  RawGitHack: `https://raw.githack.com/${repo}/main/`,
  JsDelivr: `https://cdn.jsdelivr.net/gh/${repo}@main/`,
  Fastly: `https://fastly.jsdelivr.net/gh/${repo}@main/`,
  GhProxyOrg: 'https://gh-proxy.org/' + REMOTE_BASE_URL,
  GhProxy: 'https://ghproxy.net/' + REMOTE_BASE_URL,
};
type Source = keyof typeof sources;
type Kind = 'index' | 'thumbnail' | 'image' | 'download' | 'xml' | 'agreement';
const primary: Source[] = ['GitHub', 'RawGitHack', 'JsDelivr', 'Fastly'];
const backups: Source[] = ['GhProxyOrg', 'GhProxy'];
const ttl = 15 * 60_000;
const prefix = '[UB-CDN]';
const name = (source: Source) => new URL(sources[source]).hostname;
const storageKey = (kind: Kind) => 'ub.mirror.' + kind;

interface Choice { source: Source; at: number; generated?: number }
const choices = new Map<Kind, Choice>();
const choicesLogged = new Set<Kind>();
const latencies = new Map<string, number>();
const activeThumbnails = new Set<Source>();
const failures = new Map<string, { count: number; until: number }>();
const rateLimits = new Map<Source, number>();
const rateLimited = (source: Source) => (rateLimits.get(source) ?? 0) > Date.now();

function preferred(kind: Kind) {
  let choice = choices.get(kind);
  if (!choice) {
    try {
      const saved: Choice = JSON.parse(localStorage.getItem(storageKey(kind)) || 'null');
      if (saved && Object.hasOwn(sources, saved.source)) choice = saved;
    } catch { /* Private browsing or unavailable storage. */ }
    if (choice) choices.set(kind, choice);
  }
  if (choice && Date.now() - choice.at < ttl) return choice;
}

function select(kind: Kind, source: Source, ms: number, generated?: number) {
  const previous = preferred(kind);
  if (kind !== 'index' && previous?.source === source && choicesLogged.has(kind)) return;
  const at = previous?.source === source ? previous.at : Date.now();
  const choice = { source, at, generated };
  choices.set(kind, choice);
  choicesLogged.add(kind);
  try { localStorage.setItem(storageKey(kind), JSON.stringify(choice)); } catch { /* optional */ }
  console.info(`${prefix} [${kind}] 选用 ${name(source)} · ${ms} ms`);
}

function cooling(kind: Kind, source: Source) {
  return (failures.get(kind + source)?.until ?? 0) > Date.now();
}

async function attempt<T>(kind: Kind, source: Source, path: string, signal: AbortSignal,
  timeout: number, read: (response: Response) => Promise<T>) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.throwIfAborted();
  signal.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, timeout);
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  const key = kind + source;
  const label = `${prefix} [${kind}] ${name(source)}`;
  let status = 0;
  try {
    const response = await fetch(sources[source] + path, {
      signal: controller.signal, credentials: 'omit',
      cache: kind === 'thumbnail' || kind === 'image' ? 'force-cache' : 'no-store',
    });
    const headersMs = elapsed();
    status = response.status;
    if (status === 429) {
      const value = response.headers.get('retry-after');
      const delay = value ? Number(value) * 1000 || Date.parse(value) - Date.now() : 0;
      rateLimits.set(source, Date.now() + Math.max(60_000, delay || 0));
    }
    if (!response.ok) throw new Error(`HTTP ${status}`);
    if (response.headers.get('content-type')?.includes('text/html')) throw new Error('HTML');
    if (kind === 'index') console.info(`${label} 响应头 ${headersMs} ms`);
    const data = await read(response);
    controller.signal.throwIfAborted();
    failures.delete(key);
    const ms = elapsed();
    const previousMs = latencies.get(key);
    latencies.set(key, previousMs === undefined ? ms : 0.75 * previousMs + 0.25 * ms);
    if (kind === 'index' || previousMs === undefined) {
      const redirect = response.redirected ? ' → ' + new URL(response.url).hostname : '';
      console.info(`${label}${redirect} 校验通过 · ${ms} ms`);
    }
    return { source, data, ms };
  } catch (error) {
    // Scrolling, closing a dialog and cancelling a race are not network failures.
    signal.throwIfAborted();
    const previous = failures.get(key);
    const reason = controller.signal.aborted ? '超时' : String(error);
    // A missing file on one replica says little about its other files.
    if (status !== 404) {
      const count = (previous?.count ?? 0) + 1;
      const delay = count >= 3 ? 60_000 : 5000;
      failures.set(key, { count, until: Date.now() + delay });
    }
    if (!previous || previous.until <= Date.now() || kind === 'index') {
      console.info(`${label} ${reason} · ${elapsed()} ms，尝试其他线路`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    controller.abort();
  }
}

async function readIndex(response: Response): Promise<BlueprintIndex> {
  const value: BlueprintIndex = await response.json();
  if (!Number.isFinite(Date.parse(value?.generated_at)) || !Array.isArray(value?.blueprints)
    || value.count !== value.blueprints.length || !value.count
    || !value.blueprints.every(row => row && typeof row.id === 'string'
      && typeof row.n === 'string' && typeof row.a === 'string'
      && (row.c == null || typeof row.c === 'string') && (row.t == null || typeof row.t === 'string')
      && /^blueprints\/(?:[\w-]+\/)*[\w-]+\.xml$/.test(row.p))) {
    throw new Error('无效索引');
  }
  return value;
}

// Stagger real GETs. Reuse the winning body and cancel unfinished transfers.
export async function fetchBlueprintIndex(signal: AbortSignal): Promise<BlueprintIndex> {
  signal.throwIfAborted();
  const cached = preferred('index');
  const ordered = [...primary, ...backups].filter(s => !rateLimited(s)).sort((a, b) =>
    Number(cooling('index', a)) - Number(cooling('index', b))
    || Number(b === cached?.source) - Number(a === cached?.source));
  const firstBatch = cached && cached.source === ordered[0] ? 1 : 2;
  const groups = [ordered.slice(0, firstBatch), ordered.slice(firstBatch, 4), ordered.slice(4)]
    .filter(group => group.length);
  if (!groups.length) throw new Error('All mirrors rate limited');
  const race = new AbortController();
  const results: { data: BlueprintIndex; source: Source; ms: number }[] = [];
  let pending = 0;
  let next: ReturnType<typeof setTimeout>;
  let grace: ReturnType<typeof setTimeout>;
  const stop = () => race.abort();
  signal.addEventListener('abort', stop, { once: true });
  try {
    await new Promise<void>(resolve => {
      race.signal.addEventListener('abort', () => resolve(), { once: true });
      function launch() {
        clearTimeout(next);
        if (race.signal.aborted || !groups.length) return;
        const group = groups.shift()!;
        pending += group.length;
        if (groups.length) next = setTimeout(launch, groups[0].every(s => backups.includes(s)) ? 1200 : 400);
        for (const source of group) {
          attempt('index', source, 'index.json', race.signal, 10_000, readIndex)
            .then(result => {
              results.push(result);
              const stale = Date.parse(result.data.generated_at) < (cached?.generated ?? 0);
              if (stale && results.length === 1) {
                launch();
                grace = setTimeout(resolve, 2000);
              } else if (!stale) {
                clearTimeout(next);
                clearTimeout(grace);
                grace = setTimeout(resolve, 120);
              }
            }, () => { /* Other candidates remain eligible. */ })
            .finally(() => {
              pending--;
              if (pending || race.signal.aborted) return;
              const fresh = results.some(r => Date.parse(r.data.generated_at) >= (cached?.generated ?? 0));
              if (fresh || !groups.length) resolve();
              else launch();
            });
        }
      }
      launch();
    });
    signal.throwIfAborted();
    if (!results.length) throw new Error('All blueprint mirrors failed');
    results.sort((a, b) => Date.parse(b.data.generated_at) - Date.parse(a.data.generated_at) || a.ms - b.ms);
    const best = results[0];
    const generated = Date.parse(best.data.generated_at);
    if (generated < (cached?.generated ?? 0)) console.info(prefix, '可用索引早于上次记录');
    select('index', best.source, best.ms, Math.max(generated, cached?.generated ?? 0));
    return best.data;
  } finally {
    clearTimeout(next);
    clearTimeout(grace);
    signal.removeEventListener('abort', stop);
    stop();
  }
}

export async function fetchResource<T>(kind: Exclude<Kind, 'index'>, path: string,
  read: (response: Response) => Promise<T>, signal = new AbortController().signal): Promise<T> {
  const images = kind === 'thumbnail' || kind === 'image' || kind === 'download';
  // Fastly can redirect PNGs to Raw. Avoid both jsDelivr endpoints for user images.
  const candidates = [...primary.filter(s => !images || (s !== 'Fastly' && s !== 'JsDelivr')), ...backups];
  const first = preferred(kind)?.source
    ?? (kind === 'download' ? preferred('image')?.source : undefined)
    ?? (images ? preferred('thumbnail')?.source : undefined);
  const index = preferred('index')?.source;
  const rank = (source: Source) => {
    if (cooling(kind, source)) return 10;
    if (source === first) return 0;
    if (source === index) return 1;
    if (cooling('index', source)) return 5;
    return backups.includes(source) ? 4 : 2;
  };
  candidates.sort((a, b) => rank(a) - rank(b));
  // Use a different visible card to sample the other primary image host without
  // duplicating any downloads or exceeding the queue's six-request limit.
  if (kind === 'thumbnail' && !first && activeThumbnails.has(candidates[0])) {
    const alternative = candidates.find(s => !activeThumbnails.has(s) && rank(s) <= 2);
    if (alternative) candidates.unshift(...candidates.splice(candidates.indexOf(alternative), 1));
  }
  for (const source of candidates) {
    signal.throwIfAborted();
    if (cooling(kind, source) || rateLimited(source)) continue;
    if (kind === 'thumbnail') activeThumbnails.add(source);
    try {
      const timeout = kind === 'thumbnail' ? 4000 : images ? 12_000 : 4500;
      const result = await attempt(kind, source, path, signal, timeout, read);
      // A slower in-flight thumbnail should not displace the faster winner.
      const current = preferred(kind)?.source;
      const currentMs = current && latencies.get(kind + current);
      if (!current || current === source || cooling(kind, current) || currentMs === undefined
          || (latencies.get(kind + source) ?? result.ms) < currentMs * 0.85) {
        select(kind, source, result.ms);
      } else if (source !== current && kind !== 'thumbnail') {
        console.info(`${prefix} [${kind}] 本次使用 ${name(source)} · ${result.ms} ms`);
      }
      return result.data;
    } catch {
      signal.throwIfAborted();
    } finally {
      if (kind === 'thumbnail') activeThumbnails.delete(source);
    }
  }
  throw new Error('All blueprint mirrors failed');
}

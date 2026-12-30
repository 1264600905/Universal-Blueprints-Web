// Run with node --test tests/mirrors.test.mjs. No external requests.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => vite.close());

const raw = 'raw.githubusercontent.com';
const githack = 'raw.githack.com';
const latest = '2026-01-02T00:00:00Z';
const old = '2026-01-01T00:00:00Z';
const index = (generated_at = latest) => Response.json({
  generated_at, count: 1, blueprints: [{ id: 'id', n: 'Name', a: 'Author', p: 'blueprints/v2/ab/id.xml' }],
});
const text = response => response.text();
let id = 0;
async function setup(t, respond) {
  const hosts = [];
  const logs = [];
  t.mock.method(console, 'info', message => logs.push(message));
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const host = new URL(url).hostname;
    hosts.push(host);
    return respond(host, init.signal, url);
  });
  const mirrors = await vite.ssrLoadModule('/utils/mirrors.ts?test=' + ++id);
  return { ...mirrors, hosts, logs };
}

test('newer valid index wins within the comparison window and is reused', async t => {
  const { fetchBlueprintIndex, hosts, logs } = await setup(t, async host => {
    if (host === raw) return index(old);
    await wait(20);
    return index();
  });
  const { signal } = new AbortController();
  assert.equal((await fetchBlueprintIndex(signal)).generated_at, latest);
  assert.deepEqual(hosts, [raw, githack]);
  assert.ok(logs.some(line => line.includes('选用 raw.githack.com') && line.includes('ms')));
  await fetchBlueprintIndex(signal);
  assert.deepEqual(hosts, [raw, githack, githack]);
});

test('invalid, HTML and failed primary responses immediately trigger backup sources', async t => {
  const { fetchBlueprintIndex, hosts } = await setup(t, host => {
    if (host === raw) return new Response('login', { headers: { 'Content-Type': 'text/html' } });
    if (host === githack) return Response.json({ blueprints: [] });
    if (host === 'gh-proxy.org') return index();
    return new Response('', { status: 503 });
  });
  assert.equal((await fetchBlueprintIndex(new AbortController().signal)).count, 1);
  assert.equal(new Set(hosts).size, 6);
});

test('a stalled primary is cancelled once another index is validated', async t => {
  let cancelled = false;
  const { fetchBlueprintIndex, hosts } = await setup(t, (host, signal) => {
    if (host === githack) return index();
    return new Promise((_, reject) => signal.addEventListener('abort', () => {
      cancelled = true;
      reject(signal.reason);
    }));
  });
  await fetchBlueprintIndex(new AbortController().signal);
  assert.ok(cancelled);
  assert.equal(hosts.length, 2);
});

test('cancelled requests do not trigger failover or penalize a source', async t => {
  const { fetchResource, hosts } = await setup(t, (_, signal) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))));
  for (let i = 0; i < 3; i++) {
    const controller = new AbortController();
    const request = fetchResource('thumbnail', 'images/a.png', text, controller.signal);
    controller.abort();
    await assert.rejects(request, { name: 'AbortError' });
  }
  assert.deepEqual(hosts, [raw, raw, raw]);
});

test('per-kind failover does not force XML onto a thumbnail mirror', async t => {
  const { fetchResource, hosts } = await setup(t, (host, _, url) =>
    new Response(host === raw && url.endsWith('.png') ? 'broken' : 'ok'));
  const image = async response => {
    if (await response.text() !== 'ok') throw new Error('invalid image');
    return 'valid';
  };
  assert.equal(await fetchResource('thumbnail', 'images/1.png', image), 'valid');
  await fetchResource('thumbnail', 'images/2.png', image);
  await fetchResource('xml', 'blueprints/1.xml', text);
  assert.deepEqual(hosts, [raw, githack, githack, raw]);
});

test('rate limits apply across resource types until the server retry interval ends', async t => {
  const { fetchResource, hosts } = await setup(t, host => host === raw
    ? new Response('', { status: 429, headers: { 'Retry-After': '120' } })
    : new Response('ok'));
  await fetchResource('xml', 'blueprints/1.xml', text);
  await fetchResource('agreement', 'USER_AGREEMENT.md', text);
  assert.deepEqual(hosts, [raw, githack, githack]);
});

test('a late slower thumbnail does not override the faster selection', async t => {
  const { fetchResource, hosts } = await setup(t, async host => {
    if (host === raw) await wait(40);
    return new Response(host);
  });
  const load = id => fetchResource('thumbnail', 'images/' + id + '.png', text);
  await Promise.all([load(1), load(2)]);
  assert.equal(await load(3), githack);
  assert.deepEqual(hosts, [raw, githack, githack]);
});

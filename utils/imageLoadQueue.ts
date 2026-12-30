import { fetchBlueprintImage } from './blueprintImage';

const MAX_CONCURRENT_IMAGE_REQUESTS = 6;
const MAX_CACHED_IMAGES = 180;

interface QueueEntry {
  url: string;
  status: 'queued' | 'loading' | 'loaded';
  priority: number;
  sequence: number;
  consumers: Map<symbol, number>;
  controller?: AbortController;
  objectUrl?: string;
  resolve: (objectUrl: string) => void;
  reject: (error: unknown) => void;
  promise: Promise<string>;
}

export interface ImageRequest {
  promise: Promise<string>;
  setPriority: (priority: number) => void;
  cancel: () => void;
}

const entries = new Map<string, QueueEntry>();
let activeRequests = 0;
let sequence = 0;

const trimCache = () => {
  const loadedEntries = Array.from(entries.values())
    .filter(entry => entry.status === 'loaded' && entry.objectUrl && entry.consumers.size === 0)
    .sort((a, b) => a.sequence - b.sequence);

  while (loadedEntries.length > MAX_CACHED_IMAGES) {
    const entry = loadedEntries.shift();
    if (!entry) break;
    if (entry.objectUrl) URL.revokeObjectURL(entry.objectUrl);
    entries.delete(entry.url);
  }
};

const pump = () => {
  while (activeRequests < MAX_CONCURRENT_IMAGE_REQUESTS) {
    const next = Array.from(entries.values())
      .filter(entry => entry.status === 'queued' && entry.consumers.size > 0)
      .sort((a, b) => a.priority - b.priority || a.sequence - b.sequence)[0];

    if (!next) break;
    void startEntry(next);
  }
};

const startEntry = async (entry: QueueEntry) => {
  entry.status = 'loading';
  activeRequests += 1;
  const controller = new AbortController();
  entry.controller = controller;

  try {
    const blob = await fetchBlueprintImage(entry.url, controller.signal);
    if (controller.signal.aborted || entry.consumers.size === 0) return;

    entry.objectUrl = URL.createObjectURL(blob);
    entry.status = 'loaded';
    entry.sequence = ++sequence;
    entry.resolve(entry.objectUrl);
    trimCache();
  } catch (error) {
    if (entries.get(entry.url) === entry) entries.delete(entry.url);
    entry.reject(error);
  } finally {
    activeRequests -= 1;
    entry.controller = undefined;
    pump();
  }
};

export const requestImage = (url: string, priority = 0): ImageRequest => {
  let entry = entries.get(url);

  if (!entry) {
    let resolve!: (objectUrl: string) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<string>((promiseResolve, promiseReject) => {
      resolve = promiseResolve;
      reject = promiseReject;
    });

    entry = {
      url,
      status: 'queued',
      priority,
      sequence: ++sequence,
      consumers: new Map(),
      resolve,
      reject,
      promise,
    };
    entries.set(url, entry);
  } else {
    entry.priority = Math.min(entry.priority, priority);
  }

  const consumer = Symbol(url);
  entry.consumers.set(consumer, priority);
  entry.priority = Math.min(...entry.consumers.values());
  pump();

  let cancelled = false;
  return {
    promise: entry.promise,
    setPriority: (nextPriority: number) => {
      if (cancelled || !entry?.consumers.has(consumer)) return;
      entry.consumers.set(consumer, nextPriority);
      entry.priority = Math.min(...entry.consumers.values());
      pump();
    },
    cancel: () => {
      if (cancelled) return;
      cancelled = true;
      entry?.consumers.delete(consumer);

      if (!entry || entry.consumers.size > 0) {
        if (entry) entry.priority = Math.min(...entry.consumers.values());
        return;
      }

      if (entry.status === 'queued') {
        entries.delete(entry.url);
        entry.reject(new DOMException('Image request cancelled', 'AbortError'));
      } else if (entry.status === 'loading') {
        // A new consumer may subscribe before the aborted fetch settles.
        if (entries.get(url) === entry) entries.delete(url);
        entry.controller?.abort();
        entry.reject(new DOMException('Image request cancelled', 'AbortError'));
      }
    },
  };
};

export const getCachedImageObjectUrl = (url: string): string | null => {
  const entry = entries.get(url);
  return entry?.status === 'loaded' ? entry.objectUrl ?? null : null;
};

export const getImageRequestStats = () => ({
  active: activeRequests,
  queued: Array.from(entries.values()).filter(entry => entry.status === 'queued').length,
  cached: Array.from(entries.values()).filter(entry => entry.status === 'loaded').length,
  maxConcurrent: MAX_CONCURRENT_IMAGE_REQUESTS,
});

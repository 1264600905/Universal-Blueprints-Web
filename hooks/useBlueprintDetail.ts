import { useEffect, useState } from 'react';
import { BlueprintListItem, BlueprintDetailData } from '../types';
import { buildXmlUrl } from '../utils/blueprintUtils';
import { parseXmlDetail } from '../utils/xmlDetailParser';
import { XML_FETCH_TIMEOUT_MS } from '../constants';

const cache = new Map<string, BlueprintDetailData>();

export function useBlueprintDetail(blueprint: BlueprintListItem | null, basePath: string) {
  const url = blueprint ? buildXmlUrl(blueprint, basePath) : '';
  const key = url + '#' + blueprint?.ut;
  const [state, setState] = useState<{key: string; data?: BlueprintDetailData; failed?: boolean}>();

  useEffect(() => {
    if (!url) return;
    const cached = cache.get(key);
    if (cached) {
      setState({ key, data: cached });
      return;
    }
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => controller.abort(), XML_FETCH_TIMEOUT_MS);
    setState({ key });
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: 'no-cache' });
        if (!response.ok) throw new Error(response.statusText);
        const xml = await response.text();
        if (!active) return;
        const data = parseXmlDetail(xml);
        if (cache.size >= 12) cache.delete(cache.keys().next().value!);
        cache.set(key, data);
        setState({ key, data });
      } catch {
        if (active) setState({ key, failed: true });
      } finally {
        window.clearTimeout(timer);
      }
    }
    void load();
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [url, key]);

  const current = state?.key === key ? state : undefined;
  return { data: current?.data, failed: !!current?.failed };
}

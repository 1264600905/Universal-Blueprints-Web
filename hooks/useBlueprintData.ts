import { normalizeTagNames } from '../utils/tags';
import { useState, useEffect } from 'react';
import { BlueprintListItem } from '../types';
import { parseBlueprintData } from '../utils/blueprintUtils';
import { fetchBlueprintIndex } from '../utils/mirrors';
import { REMOTE_BASE_URL } from '../constants';

interface UseBlueprintDataReturn {
  blueprints: BlueprintListItem[];
  basePath: string;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export const useBlueprintData = (): UseBlueprintDataReturn => {
  const [blueprints, setBlueprints] = useState<BlueprintListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchBlueprintIndex(controller.signal);
        if (controller.signal.aborted) return;
        const processed = data.blueprints.map(bp => parseBlueprintData(bp, REMOTE_BASE_URL) as BlueprintListItem);
        normalizeTagNames(processed);
        setBlueprints([...new Map(processed.map(item => [item.id, item])).values()]);

      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Data fetch error:", err);
        setError(err instanceof Error ? err.message : 'Unknown error occurred');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [trigger]);

  const refresh = () => setTrigger(prev => prev + 1);

  return { blueprints, basePath: REMOTE_BASE_URL, loading, error, refresh };
};

import { normalizeTagNames } from '../utils/tags';
import { useState, useEffect } from 'react';
import { BlueprintIndex, BlueprintListItem } from '../types';
import { parseBlueprintData } from '../utils/blueprintUtils';
import { DATA_PATH, REMOTE_BASE_URL } from '../constants';

interface UseBlueprintDataReturn {
  blueprints: BlueprintListItem[];
  basePath: string;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export const useBlueprintData = (): UseBlueprintDataReturn => {
  const [blueprints, setBlueprints] = useState<BlueprintListItem[]>([]);
  const [basePath, setBasePath] = useState<string>('./');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      let data: BlueprintIndex;
      let currentBasePath = './';

      try {
        // 1. Try fetching local index.json
        try {
            const response = await fetch(DATA_PATH, {
                 signal: controller.signal, cache: "no-store",
                 headers: { 'Accept': 'application/json' }
            });

            if (!response.ok) {
                // If 404 or other error, throw to catch block to trigger fallback
                throw new Error(response.statusText);
            }

            data = await response.json();

        } catch (localErr) {
            if (controller.signal.aborted) return;

            // 2. Fallback to Remote GitHub Raw URL
            const response = await fetch(`${REMOTE_BASE_URL}index.json`, {
                 signal: controller.signal, cache: "no-store"
            });

            if (!response.ok) {
                 throw new Error(`Remote fetch failed: ${response.statusText}`);
            }

            data = await response.json();
            currentBasePath = REMOTE_BASE_URL;
        }

        if (controller.signal.aborted) return;
        setBasePath(currentBasePath);
        // Parse and enhance data with the determined base path
        const processed = data.blueprints.map(bp => parseBlueprintData(bp, currentBasePath) as BlueprintListItem);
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

  return { blueprints, basePath, loading, error, refresh };
};

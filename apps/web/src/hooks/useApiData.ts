import { useCallback, useEffect, useState } from 'react';

/**
 * Loads data for a screen from the API. Failures surface as an error message;
 * no fabricated values are ever substituted — screens always show genuine
 * database rows.
 */
export function useApiData<T>(fetcher: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setData(await fetcher());
    } catch (err: any) {
      setData(null);
      setError(err?.response?.data?.message || 'Could not load this data. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
    // fetcher is intentionally excluded: callers pass inline closures, which
    // would re-trigger this effect on every render. `deps` is the explicit
    // re-fetch contract.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load, setData };
}

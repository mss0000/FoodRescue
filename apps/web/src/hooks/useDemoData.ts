import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../app/auth-context';

/**
 * Loads data for a screen from exactly one source:
 *
 *   • demoMode ON  → `demoValue()` is returned and NO network request is made,
 *                    so a demo run is fully self-contained and works even when
 *                    the backend is unreachable.
 *   • demoMode OFF → `fetcher()` hits the API and the real database rows are
 *                    rendered. Failures surface as an error message; demo
 *                    fixtures are never substituted.
 *
 * This is the single place that enforces "demo mode off means real data only",
 * so screens cannot accidentally leak made-up values into a live session.
 */
export function useDemoData<T>(
  demoValue: () => T,
  fetcher: () => Promise<T>,
  deps: any[] = [],
) {
  const { demoMode } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (demoMode) {
      setData(demoValue());
      setLoading(false);
      return;
    }

    try {
      setData(await fetcher());
    } catch (err: any) {
      setData(null);
      setError(err?.response?.data?.message || 'Could not load this data. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
    // demoValue/fetcher are intentionally excluded: callers pass inline
    // closures, which would re-trigger this effect on every render. `deps` is
    // the explicit re-fetch contract and `demoMode` forces a reload on toggle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode, ...deps]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load, setData };
}
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { ApiError } from '@/api';
import { useAuth } from '@/auth';

interface Options {
  // Refetch every N ms while the screen is focused (online sync, SRS 4.8).
  pollMs?: number;
}

interface State<T> {
  key: string | null; // deps the data belongs to
  data: T | null;
  error: ApiError | null;
  updatedAt: Date | null;
}

// Minimal fetch-state hook: loads when deps change and on refocus, optional
// polling while focused, signs out on 401. Responses for outdated deps are dropped.
export function useApiQuery<T>(fetcher: () => Promise<T>, deps: (string | undefined)[], { pollMs }: Options = {}) {
  const { handleUnauthorized } = useAuth();
  const key = JSON.stringify(deps);
  const [state, setState] = useState<State<T>>({ key: null, data: null, error: null, updatedAt: null });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const fetcherRef = useRef(fetcher);
  const latestKey = useRef(key);

  useLayoutEffect(() => {
    fetcherRef.current = fetcher;
    latestKey.current = key;
  });

  const load = useCallback(
    async (forKey: string) => {
      try {
        const data = await fetcherRef.current();
        if (forKey === latestKey.current) setState({ key: forKey, data, error: null, updatedAt: new Date() });
      } catch (e) {
        const error = e instanceof ApiError ? e : new ApiError('server', String(e));
        if (error.code === 'unauthorized') handleUnauthorized();
        if (forKey === latestKey.current) setState((s) => ({ ...s, key: forKey, error }));
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    load(key);
  }, [key, load]);

  // Refetch when the screen comes back into view: on the website every page
  // remounts on navigation, so data is never older than the last visit.
  const focusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (focusedBefore.current) load(latestKey.current);
      focusedBefore.current = true;
    }, [load]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!pollMs) return;
      const id = setInterval(() => load(latestKey.current), pollMs);
      return () => clearInterval(id);
    }, [load, pollMs]),
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await load(latestKey.current);
    setIsRefreshing(false);
  }, [load]);

  const setData = useCallback((data: T) => setState((s) => ({ ...s, data })), []);

  return {
    data: state.data,
    setData,
    error: state.error,
    isLoading: state.key !== key,
    isRefreshing,
    updatedAt: state.updatedAt,
    refresh,
  };
}

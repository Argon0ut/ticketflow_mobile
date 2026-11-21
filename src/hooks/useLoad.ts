import { useApiQuery } from './useApiQuery';

// The website's `useLoad(load, key, pollMs)` on top of the app's query hook:
// loads when `key` changes, drops responses for an outdated key, polls only
// while the screen is focused, and signs out when the session is rejected.
export function useLoad<T>(load: () => Promise<T>, key: string, pollMs?: number) {
  const q = useApiQuery(load, [key], { pollMs });
  return {
    data: q.data,
    error: q.error,
    isLoading: q.isLoading,
    isRefreshing: q.isRefreshing,
    reload: q.refresh,
    setData: q.setData,
  };
}

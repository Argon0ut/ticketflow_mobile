import { router, useNavigation } from 'expo-router';
import { useCallback, useState } from 'react';

/** The website's auth-page submit state: busy flag + last error. */
export function useSubmit() {
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return { error, busy, run };
}

/**
 * Closes the auth modal after sign-in. The root layout's `Stack.Protected`
 * guard may already have removed the screen once the user is set; going back
 * then would pop the screen underneath, so only close while still focused.
 */
export function useCloseModal() {
  const navigation = useNavigation();
  return useCallback(() => {
    if (navigation.isFocused() && router.canGoBack()) router.back();
  }, [navigation]);
}

import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, ApiError, type Tokens, type User } from '@/api';

const TOKENS_KEY = 'biletflow.tokens';

function saveTokens(tokens: Tokens) {
  SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens)).catch(() => {});
}

interface AuthValue {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  // Call when any request fails with 401 after the client's own refresh.
  handleUnauthorized: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    api.setTokens(null);
    setUser(null);
    SecureStore.deleteItemAsync(TOKENS_KEY).catch(() => {});
  }, []);

  // Restore the session from secure storage on launch.
  useEffect(() => {
    api.onTokensRefreshed(saveTokens);
    let cancelled = false;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(TOKENS_KEY);
        if (!stored) return;
        api.setTokens(JSON.parse(stored) as Tokens);
        const me = await api.me();
        if (!cancelled) setUser(me);
      } catch (e) {
        // Keep the tokens on network errors so staff are not logged out at a
        // venue with flaky Wi-Fi; drop them only when the server rejects them.
        if (!(e instanceof ApiError) || e.code === 'unauthorized' || e.code === 'forbidden') clearSession();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      isLoading,
      signIn: async (email, password) => {
        const session = await api.signIn(email, password);
        const tokens = { access_token: session.access_token, refresh_token: session.refresh_token };
        api.setTokens(tokens);
        // Login is shared with the website and accepts any account; the
        // staff role is enforced on /staff/*. Check it before entering.
        try {
          await api.listEvents();
        } catch (e) {
          if (e instanceof ApiError && e.code === 'forbidden_role') {
            await api.signOut().catch(() => {});
            api.setTokens(null);
          }
          throw e;
        }
        saveTokens(tokens);
        setUser(session.user);
      },
      signOut: async () => {
        await api.signOut().catch(() => {});
        clearSession();
      },
      handleUnauthorized: clearSession,
    }),
    [user, isLoading, clearSession],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { api, ApiError, type Tokens, type User } from '@/api';
import { platform, type PlatformLocale } from '@/api/platform';

const TOKENS_KEY = 'biletflow.tokens';

function saveTokens(tokens: Tokens) {
  SecureStore.setItemAsync(TOKENS_KEY, JSON.stringify(tokens)).catch(() => {});
}

export interface RegisterInput {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  locale: PlatformLocale;
}

// Same session model as the website's AuthProvider: browsing needs no account,
// every role can sign in, and each section checks the roles it needs.
interface AuthValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
  // Call when any request fails with 401 after the client's own refresh.
  handleUnauthorized: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function hasRole(user: User | null, role: User['roles'][number]) {
  return !!user?.roles.includes(role);
}

/** Organizers and assigned event admins can open the check-in scanner (backend `require_staff_role`). */
export function isStaff(user: User | null) {
  return hasRole(user, 'organizer') || hasRole(user, 'event_admin');
}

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
    api.onSessionExpired(clearSession);
    let cancelled = false;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(TOKENS_KEY);
        if (!stored) return;
        api.setTokens(JSON.parse(stored) as Tokens);
        const me = await api.me();
        if (!cancelled) setUser(me);
      } catch (e) {
        // Keep the tokens through network errors (flaky venue Wi-Fi); drop
        // them only when the server rejects them.
        if (!(e instanceof ApiError) || e.code === 'unauthorized') clearSession();
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Roles change on the server (a staff assignment adds `event_admin`, which
  // shows the Check-in tab): refresh the user when the app comes back.
  const signedIn = user !== null;
  useEffect(() => {
    if (!signedIn) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') api.me().then(setUser, () => {});
    });
    return () => sub.remove();
  }, [signedIn]);

  const value = useMemo<AuthValue>(() => {
    const login = async (email: string, password: string) => {
      const session = await api.signIn(email, password);
      const tokens = { access_token: session.access_token, refresh_token: session.refresh_token };
      api.setTokens(tokens);
      saveTokens(tokens);
      setUser(session.user);
    };
    return {
      user,
      isLoading,
      login,
      // Registration returns the user only; sign in right away so the attendee
      // can get tickets before confirming the email (as on the website).
      register: async (input) => {
        await platform.register({ ...input, phone: input.phone || null });
        await login(input.email, input.password);
      },
      logout: async () => {
        await api.signOut().catch(() => {});
        clearSession();
      },
      reloadUser: async () => {
        setUser(await api.me());
      },
      handleUnauthorized: clearSession,
    };
  }, [user, isLoading, clearSession]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

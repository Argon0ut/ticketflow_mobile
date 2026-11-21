import { createContext, use, type ReactNode } from 'react';

import { isLive, platform } from '@/api/platform';
import { useAuth } from '@/auth';
import { useLoad } from '@/hooks/useLoad';

// One unread-notifications counter for the tab badge and the More row (the
// website's header bell): polled every 30 s, refreshed after reading.
const POLL_MS = 30_000;

interface Unread {
  unread: number;
  refresh: () => void;
}

const Ctx = createContext<Unread>({ unread: 0, refresh: () => {} });

export function UnreadProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const enabled = !!user && isLive;
  const { data, reload } = useLoad(
    () => (enabled ? platform.notifications({ unread_only: true, limit: 1 }) : Promise.resolve(null)),
    `${user?.id ?? ''}:${enabled}`,
    POLL_MS,
  );
  return <Ctx value={{ unread: data?.unread ?? 0, refresh: reload }}>{children}</Ctx>;
}

export const useUnread = () => use(Ctx);

import { createContext, use, type ReactNode } from 'react';

import type { OrganizerEvent } from '@/api/platform';

// The website's EventManageLayout outlet context: every section screen of one
// organizer event shares the loaded event, so a change in one section (e.g. new
// ticket types) shows up in the others.
export interface ManagedEventContext {
  event: OrganizerEvent;
  setEvent: (e: OrganizerEvent) => void;
  reload: () => void;
}

const Ctx = createContext<ManagedEventContext | null>(null);

export function ManagedEventProvider({ value, children }: { value: ManagedEventContext; children: ReactNode }) {
  return <Ctx value={value}>{children}</Ctx>;
}

export function useManagedEvent() {
  const ctx = use(Ctx);
  if (!ctx) throw new Error('useManagedEvent outside organizer/[eventId]');
  return ctx;
}

/** Section routes under /organizer/[eventId], in the website's tab order. */
export const EVENT_SECTIONS = [
  'tickets',
  'attendees',
  'orders',
  'staff',
  'campaigns',
  'analytics',
  'history',
  'support',
] as const;
export type EventSection = (typeof EVENT_SECTIONS)[number];

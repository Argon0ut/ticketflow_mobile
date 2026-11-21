import type { Href } from 'expo-router';

const ORGANIZER_SECTIONS = [
  'tickets',
  'attendees',
  'orders',
  'staff',
  'campaigns',
  'analytics',
  'history',
  'support',
] as const;
type OrganizerSection = (typeof ORGANIZER_SECTIONS)[number];

const ADMIN_SECTIONS = ['users', 'events', 'reports', 'orders', 'campaigns'] as const;
type AdminSection = (typeof ADMIN_SECTIONS)[number];

const isOneOf = <T extends string>(list: readonly T[], v: string): v is T => (list as readonly string[]).includes(v);

/**
 * Backend links are absolute website URLs (WEB_BASE_URL + path, see the web
 * lib/links.ts). Map their path to the matching app route; null when the app
 * has no screen for it.
 */
export function appHref(link: string): Href | null {
  try {
    return parse(link);
  } catch {
    return null; // malformed percent-encoding
  }
}

function parse(link: string): Href | null {
  const m = /^(?:[a-z][a-z0-9+.-]*:\/\/[^/?#]*)?([^?#]*)(?:\?([^#]*))?/i.exec(link.trim());
  if (!m) return null;
  const parts = m[1].split('/').filter(Boolean).map(decodeURIComponent);
  // Hand-parsed: React Native's URLSearchParams is incomplete on some versions.
  const search = new Map<string, string>();
  for (const pair of (m[2] ?? '').split('&')) {
    if (!pair) continue;
    const [k, v = ''] = pair.split('=');
    const dec = (s: string) => decodeURIComponent(s.replace(/\+/g, ' '));
    if (!search.has(dec(k))) search.set(dec(k), dec(v));
  }
  const param = (k: string) => search.get(k);
  const [a, b, c, d] = parts;

  if (parts.length === 0) return '/events';
  switch (a) {
    case 'events':
      if (parts.length === 2) return { pathname: '/events/[eventId]', params: { eventId: b, c: param('c'), key: param('key') } };
      break;
    case 'orders':
      if (parts.length === 1) return '/tickets';
      if (parts.length === 2) return { pathname: '/tickets/[orderId]', params: { orderId: b } };
      break;
    case 'notifications':
      if (parts.length === 1) return '/more/notifications';
      break;
    case 'support':
      if (parts.length === 1) return '/more/support';
      if (parts.length === 2 && b === 'new')
        return {
          pathname: '/support/new',
          params: { event_id: param('event_id'), order_id: param('order_id'), ticket_id: param('ticket_id'), key: param('key') },
        };
      if (parts.length === 2) return { pathname: '/support/[caseId]', params: { caseId: b } };
      break;
    case 'organizer':
      if (parts.length === 1) return '/organizer';
      if (parts.length === 2 && b === 'profile') return '/organizer/profile';
      if (b !== 'events') break;
      if (parts.length === 3 && c === 'new') return '/organizer/new';
      if (parts.length === 3) return { pathname: '/organizer/[eventId]', params: { eventId: c } };
      if (parts.length === 4 && isOneOf<OrganizerSection>(ORGANIZER_SECTIONS, d))
        return { pathname: `/organizer/[eventId]/${d}`, params: { eventId: c } };
      break;
    case 'admin':
      if (parts.length === 1) return '/more/admin';
      if (parts.length === 2 && isOneOf<AdminSection>(ADMIN_SECTIONS, b)) return `/more/admin/${b}`;
      break;
    case 'login':
    case 'register':
    case 'forgot-password':
      if (parts.length === 1) return `/auth/${a}`;
      break;
    case 'verify-email':
    case 'reset-password':
      if (parts.length === 1) return { pathname: `/auth/${a}`, params: { token: param('token') } };
      break;
  }
  return null;
}

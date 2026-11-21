import { describe, expect, it } from '@jest/globals';

import { appHref } from '../links';

describe('appHref', () => {
  it('maps backend web links to app routes', () => {
    expect(appHref('https://biletflow.kz/orders/o1')).toEqual({ pathname: '/tickets/[orderId]', params: { orderId: 'o1' } });
    expect(appHref('https://biletflow.kz/events/e1?key=k%201')).toEqual({
      pathname: '/events/[eventId]',
      params: { eventId: 'e1', c: undefined, key: 'k 1' },
    });
    expect(appHref('https://biletflow.kz/support/c1')).toEqual({
      pathname: '/support/[caseId]',
      params: { caseId: 'c1' },
    });
    expect(appHref('https://biletflow.kz/organizer/events/e1')).toEqual({
      pathname: '/organizer/[eventId]',
      params: { eventId: 'e1' },
    });
    expect(appHref('https://biletflow.kz/organizer/events/e1/support')).toEqual({
      pathname: '/organizer/[eventId]/support',
      params: { eventId: 'e1' },
    });
    expect(appHref('/admin/reports')).toBe('/more/admin/reports');
    expect(appHref('https://biletflow.kz/verify-email?token=t')).toEqual({
      pathname: '/auth/verify-email',
      params: { token: 't' },
    });
  });

  it('returns null for unknown or malformed links', () => {
    expect(appHref('https://biletflow.kz/organizer/events/e1/unknown')).toBeNull();
    expect(appHref('https://biletflow.kz/nowhere')).toBeNull();
    expect(appHref('https://biletflow.kz/support/%E0%A4%A')).toBeNull();
  });
});

import { describe, expect, it } from '@jest/globals';

import { ApiError } from '../client';
import { MockApiClient } from '../mock/MockApiClient';
import { DEMO_PASSWORD } from '../mock/seed';
import { isCampaignLink, parseTicketPayload } from '../qr';

// The mock must follow the same rules as the backend (STAFF_API.md), so the
// app behaves identically in demo mode and against the real server.

async function signedIn(email = 'staff@biletflow.kz') {
  const api = new MockApiClient(false);
  api.setTokens(await api.signIn(email, DEMO_PASSWORD));
  return api;
}

function code(api: MockApiClient, eventId: string, labelStart: string) {
  const c = api.demoCodes(eventId).find((x) => x.label.startsWith(labelStart));
  if (!c) throw new Error(`no demo code "${labelStart}"`);
  return c.payload;
}

describe('auth', () => {
  it('rejects wrong passwords', async () => {
    await expect(new MockApiClient(false).signIn('staff@biletflow.kz', 'nope')).rejects.toMatchObject({
      code: 'invalid_credentials',
    });
  });

  it('lets any account sign in but rejects non-staff on /staff', async () => {
    const api = await signedIn('attendee@biletflow.kz');
    await expect(api.listEvents()).rejects.toMatchObject({ code: 'forbidden_role' });
  });

  it('requires a session', async () => {
    await expect(new MockApiClient(false).listEvents()).rejects.toBeInstanceOf(ApiError);
  });
});

describe('assigned events', () => {
  it('lists only events the staff member is assigned to, with undo permission', async () => {
    const api = await signedIn();
    const events = await api.listEvents();
    expect(events.map((e) => e.id)).toEqual(['evt_jazz', 'evt_tech']);
    expect(events.every((e) => !e.can_undo_check_in)).toBe(true);
    expect((await (await signedIn('organizer@biletflow.kz')).listEvents())[0].can_undo_check_in).toBe(true);
  });

  it('forbids unassigned events', async () => {
    const api = await signedIn();
    await expect(api.getStats('evt_film')).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('reports remaining and percentage', async () => {
    const stats = await (await signedIn()).getStats('evt_jazz');
    expect(stats.remaining).toBe(stats.registered - stats.checked_in);
    expect(stats.check_in_percentage).toBeCloseTo((stats.checked_in / stats.registered) * 100, 0);
  });
});

describe('scan', () => {
  it('admits a valid ticket once, then reports already used', async () => {
    const api = await signedIn();
    const payload = code(api, 'evt_jazz', 'Valid');
    const before = await api.getStats('evt_jazz');

    const first = await api.scan('evt_jazz', payload);
    expect(first.result).toBe('admitted');
    expect(first.ticket?.status).toBe('checked_in');
    expect(first.stats.checked_in).toBe(before.checked_in + 1);

    const second = await api.scan('evt_jazz', payload);
    expect(second.result).toBe('already_used');
    expect(second.previous_check_in?.staff_name).toBe('Daniyar Staff');
  });

  it('admits exactly one of two concurrent scans of the same ticket', async () => {
    const api = await signedIn();
    const payload = code(api, 'evt_jazz', 'Valid');
    const results = (await Promise.all([api.scan('evt_jazz', payload), api.scan('evt_jazz', payload)])).map(
      (r) => r.result,
    );
    expect(results.sort()).toEqual(['admitted', 'already_used']);
  });

  it.each([
    ['Cancelled', 'cancelled'],
    ['Refunded', 'refunded'],
    ['Ticket for another event', 'wrong_event'],
    ['Forged signature', 'invalid'],
    ['Campaign promo QR', 'campaign_qr'],
  ])('%s → %s, without admitting', async (label, result) => {
    const api = await signedIn();
    const before = await api.getStats('evt_jazz');
    const scan = await api.scan('evt_jazz', code(api, 'evt_jazz', label));
    expect(scan.result).toBe(result);
    expect(scan.stats.checked_in).toBe(before.checked_in);
  });

  it('returns no ticket data for another event', async () => {
    const api = await signedIn();
    expect((await api.scan('evt_jazz', code(api, 'evt_jazz', 'Ticket for another event'))).ticket).toBeNull();
  });

  it('rejects garbage', async () => {
    const api = await signedIn();
    expect((await api.scan('evt_jazz', 'hello')).result).toBe('invalid');
  });
});

describe('undo check-in', () => {
  it('re-validates the ticket for organizers', async () => {
    const api = await signedIn('organizer@biletflow.kz');
    const scanned = await api.scan('evt_jazz', code(api, 'evt_jazz', 'Valid'));
    const ticketId = scanned.ticket!.id;

    expect((await api.undoCheckIn('evt_jazz', ticketId)).status).toBe('valid');
    await expect(api.undoCheckIn('evt_jazz', ticketId)).rejects.toMatchObject({ code: 'not_checked_in' });
    expect((await api.checkIn('evt_jazz', ticketId)).result).toBe('admitted');
  });

  it('is forbidden for event admins', async () => {
    const api = await signedIn();
    const scanned = await api.scan('evt_tech', code(api, 'evt_tech', 'Valid'));
    await expect(api.undoCheckIn('evt_tech', scanned.ticket!.id)).rejects.toMatchObject({ code: 'forbidden' });
  });
});

describe('attendee search', () => {
  it('matches by name, email or ticket id prefix within the event', async () => {
    const api = await signedIn();
    const all = await api.searchAttendees('evt_tech', '');
    const target = all[3];
    for (const q of [target.attendee_name.split(' ')[0], target.attendee_email, target.id.slice(0, 10)]) {
      const found = await api.searchAttendees('evt_tech', q);
      expect(found.map((t) => t.id)).toContain(target.id);
      expect(found.every((t) => t.event_id === 'evt_tech')).toBe(true);
    }
  });
});

describe('qr helpers', () => {
  it('parses ticket payloads', () => {
    expect(parseTicketPayload('BFT1.TKT-1.ABC')).toEqual({ ticketId: 'TKT-1', signature: 'ABC' });
    expect(parseTicketPayload('BFT2.TKT-1.ABC')).toBeNull();
    expect(parseTicketPayload('BFT1.TKT-1')).toBeNull();
  });

  it('recognises campaign links like the backend (http or https with ?c=)', () => {
    expect(isCampaignLink('https://biletflow.kz/events/1?c=SPRING')).toBe(true);
    expect(isCampaignLink('http://localhost:3000/events/1?utm=x&c=SPRING')).toBe(true);
    expect(isCampaignLink('https://biletflow.kz/events/1')).toBe(false);
    expect(isCampaignLink('BFT1.TKT-1.SIG')).toBe(false);
  });
});

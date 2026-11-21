import { ApiError, type ApiClient } from '../client';
import { isCampaignLink, mockSign, parseTicketPayload, TICKET_QR_PREFIX } from '../qr';
import type {
  CheckInRecord,
  EventStats,
  ScanOutcome,
  ScanResult,
  Session,
  StaffEvent,
  Ticket,
  Tokens,
  User,
} from '../types';
import { ASSIGNMENTS, EVENTS, QR_SECRET, seedTickets, USERS, type SeedUser } from './seed';

const HOUR = 3_600_000;

// Responses are copies, like JSON over the wire.
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const MESSAGES: Record<ScanOutcome, string> = {
  admitted: 'Valid ticket. Admit the attendee.',
  already_used: 'This ticket has already been used.',
  cancelled: 'This ticket was cancelled. Do not admit.',
  refunded: 'This ticket was refunded. Do not admit.',
  invalid: 'This is not a valid BiletFlow ticket.',
  wrong_event: 'This ticket is for a different event.',
  campaign_qr: 'This is a promotional QR code, not a ticket. Do not admit.',
};

function toUser(u: SeedUser): User {
  return {
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    phone: null,
    locale: 'ru',
    roles: u.roles,
    email_verified: true,
    created_at: new Date(0).toISOString(),
  };
}

// In-process stand-in for the backend. It implements the same rules the
// server enforces: staff-role and assignment scoping, atomic single-use
// check-in, campaign-QR rejection and undo permission.
export class MockApiClient implements ApiClient {
  readonly mode = 'mock' as const;
  private token: string | null = null;
  private readonly sessions = new Map<string, string>(); // access token -> user id
  private readonly tickets = new Map<string, Ticket>();
  private readonly history = new Map<string, CheckInRecord[]>(); // ticket id -> newest first
  private readonly startedAt = Date.now();
  private seq = 0;

  // Simulated network latency; tests pass `false`.
  constructor(private readonly latency = true) {
    for (const t of seedTickets()) {
      this.tickets.set(t.id, {
        ...t,
        order_id: `ORD-${t.id.slice(4)}`,
        ticket_type_id: `${t.event_id}:${t.ticket_type_name}`,
        issued_at: new Date(this.startedAt - 48 * HOUR).toISOString(),
        checked_in_at: null,
        seat: null,
      });
    }
    // A few attendees are already inside the active event.
    const early = [...this.tickets.values()].filter((t) => t.event_id === 'evt_jazz' && t.status === 'valid');
    for (const t of early.slice(0, 9)) {
      this.applyCheckIn(t, 'u_org', 'Nurlan Organizer', this.startedAt - 40 * 60_000);
    }
  }

  setTokens(tokens: Tokens | null) {
    this.token = tokens?.access_token ?? null;
    // Tokens persisted from an earlier run are honoured for the demo users.
    if (this.token?.startsWith('mock.') && !this.sessions.has(this.token)) {
      this.sessions.set(this.token, this.token.slice(5));
    }
  }

  onTokensRefreshed() {
    // Mock tokens never expire.
  }

  onSessionExpired() {
    // Mock sessions never expire.
  }

  async signIn(email: string, password: string): Promise<Session> {
    await this.delay();
    const user = USERS.find((u) => u.email === email.trim().toLowerCase() && u.password === password);
    if (!user) throw new ApiError('invalid_credentials', 'Invalid email or password');
    const token = `mock.${user.id}`;
    this.sessions.set(token, user.id);
    return {
      access_token: token,
      refresh_token: `refresh.${user.id}`,
      token_type: 'bearer',
      expires_at: new Date(Date.now() + 12 * HOUR).toISOString(),
      user: toUser(user),
    };
  }

  async me(): Promise<User> {
    await this.delay();
    return this.currentUser();
  }

  async signOut(): Promise<void> {
    if (this.token) this.sessions.delete(this.token);
  }

  async listEvents(): Promise<StaffEvent[]> {
    await this.delay();
    const user = this.staffUser();
    return Object.keys(ASSIGNMENTS[user.id] ?? {})
      .map((id) => this.toStaffEvent(id, user.id))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }

  async getEvent(eventId: string): Promise<StaffEvent> {
    await this.delay();
    const user = this.staffUser();
    this.assignment(user.id, eventId);
    return this.toStaffEvent(eventId, user.id);
  }

  async getStats(eventId: string): Promise<EventStats> {
    await this.delay();
    this.assignment(this.staffUser().id, eventId);
    return this.stats(eventId);
  }

  async scan(eventId: string, payload: string): Promise<ScanResult> {
    const started = Date.now();
    await this.delay();
    const user = this.staffUser();
    this.assignment(user.id, eventId);
    const result = this.resultFactory(eventId, started);

    // Rule order matches the backend (STAFF_API.md "Scan rules").
    if (isCampaignLink(payload)) return result('campaign_qr');
    const parsed = parseTicketPayload(payload);
    const ticket = parsed && this.tickets.get(parsed.ticketId);
    if (!parsed || !ticket || mockSign(parsed.ticketId, QR_SECRET) !== parsed.signature) return result('invalid');
    // No ticket data for another event's ticket, like the backend.
    if (ticket.event_id !== eventId) return result('wrong_event');
    return this.admit(ticket, user, result);
  }

  async searchAttendees(eventId: string, query: string): Promise<Ticket[]> {
    await this.delay();
    this.assignment(this.staffUser().id, eventId);
    const q = query.trim().toLowerCase();
    return [...this.tickets.values()]
      .filter(
        (t) =>
          t.event_id === eventId &&
          (!q ||
            t.attendee_name.toLowerCase().includes(q) ||
            t.attendee_email.includes(q) ||
            t.id.toLowerCase().startsWith(q)),
      )
      .sort((a, b) => a.attendee_name.localeCompare(b.attendee_name))
      .slice(0, 50)
      .map((t) => clone(t));
  }

  async getTicket(eventId: string, ticketId: string): Promise<Ticket> {
    await this.delay();
    this.assignment(this.staffUser().id, eventId);
    return clone(this.eventTicket(eventId, ticketId));
  }

  async checkIn(eventId: string, ticketId: string): Promise<ScanResult> {
    const started = Date.now();
    await this.delay();
    const user = this.staffUser();
    this.assignment(user.id, eventId);
    return this.admit(this.eventTicket(eventId, ticketId), user, this.resultFactory(eventId, started));
  }

  async undoCheckIn(eventId: string, ticketId: string): Promise<Ticket> {
    await this.delay();
    const user = this.staffUser();
    if (!this.assignment(user.id, eventId).can_undo_check_in) {
      throw new ApiError('forbidden', 'You are not allowed to undo check-ins');
    }
    const ticket = this.eventTicket(eventId, ticketId);
    if (ticket.status !== 'checked_in') throw new ApiError('not_checked_in', 'Ticket is not checked in');
    ticket.status = 'valid';
    ticket.checked_in_at = null;
    this.records(ticket.id).unshift(this.record('undo', user, Date.now()));
    return clone(ticket);
  }

  /** Demo QR payloads for the scanner's developer panel. */
  demoCodes(eventId: string): { label: string; payload: string }[] {
    const own = [...this.tickets.values()].filter((t) => t.event_id === eventId);
    const sign = (t: Ticket) => `${TICKET_QR_PREFIX}.${t.id}.${mockSign(t.id, QR_SECRET)}`;
    const codes: { label: string; payload: string }[] = [];
    const valid = own.find((t) => t.status === 'valid');
    const used = own.find((t) => t.status === 'checked_in');
    const cancelled = own.find((t) => t.status === 'cancelled');
    const refunded = own.find((t) => t.status === 'refunded');
    const other = [...this.tickets.values()].find((t) => t.event_id !== eventId);
    if (valid) codes.push({ label: `Valid · ${valid.attendee_name}`, payload: sign(valid) });
    if (used) codes.push({ label: `Already used · ${used.attendee_name}`, payload: sign(used) });
    if (cancelled) codes.push({ label: 'Cancelled ticket', payload: sign(cancelled) });
    if (refunded) codes.push({ label: 'Refunded ticket', payload: sign(refunded) });
    if (other) codes.push({ label: 'Ticket for another event', payload: sign(other) });
    if (valid) codes.push({ label: 'Forged signature', payload: `${TICKET_QR_PREFIX}.${valid.id}.FORGED` });
    codes.push({ label: 'Campaign promo QR', payload: `https://biletflow.kz/events/${eventId}?c=SPRING25` });
    return codes;
  }

  private delay() {
    return this.latency ? new Promise((r) => setTimeout(r, 200 + Math.random() * 350)) : Promise.resolve();
  }

  private resultFactory(eventId: string, started: number) {
    return (result: ScanOutcome, ticket: Ticket | null = null, previous: CheckInRecord | null = null): ScanResult => ({
      result,
      message: MESSAGES[result],
      ticket: ticket && clone(ticket),
      previous_check_in: previous,
      stats: this.stats(eventId),
      meta: { duration_ms: Date.now() - started },
    });
  }

  // Single-use rule. The backend does this with one conditional UPDATE
  // (`... WHERE status = 'valid'`), which makes concurrent scans safe.
  private admit(ticket: Ticket, user: User, result: ReturnType<MockApiClient['resultFactory']>): ScanResult {
    switch (ticket.status) {
      case 'cancelled':
        return result('cancelled', ticket);
      case 'refunded':
        return result('refunded', ticket);
      case 'checked_in':
        return result('already_used', ticket, this.records(ticket.id).find((h) => h.action === 'check_in') ?? null);
      case 'valid':
        this.applyCheckIn(ticket, user.id, user.full_name, Date.now());
        return result('admitted', ticket);
    }
  }

  private applyCheckIn(ticket: Ticket, staffId: string, staffName: string, at: number) {
    ticket.status = 'checked_in';
    ticket.checked_in_at = new Date(at).toISOString();
    this.records(ticket.id).unshift(this.record('check_in', { id: staffId, full_name: staffName }, at));
  }

  private records(ticketId: string): CheckInRecord[] {
    let list = this.history.get(ticketId);
    if (!list) {
      list = [];
      this.history.set(ticketId, list);
    }
    return list;
  }

  private record(action: CheckInRecord['action'], staff: Pick<User, 'id' | 'full_name'>, at: number): CheckInRecord {
    return {
      id: `chk_${++this.seq}`,
      action,
      staff_user_id: staff.id,
      staff_name: staff.full_name,
      gate: null,
      created_at: new Date(at).toISOString(),
    };
  }

  private currentUser(): User {
    const id = this.token ? this.sessions.get(this.token) : undefined;
    const user = USERS.find((u) => u.id === id);
    if (!user) throw new ApiError('unauthorized', 'Session expired');
    return toUser(user);
  }

  // `/staff/*` requires an organizer or a user with a staff assignment.
  private staffUser(): User {
    const user = this.currentUser();
    if (!user.roles.includes('organizer') && !ASSIGNMENTS[user.id]) {
      throw new ApiError('forbidden_role', 'This account is not an event admin or organizer');
    }
    return user;
  }

  private assignment(userId: string, eventId: string) {
    const a = ASSIGNMENTS[userId]?.[eventId];
    if (!a) throw new ApiError('forbidden', 'Not assigned to this event');
    return a;
  }

  private eventTicket(eventId: string, ticketId: string): Ticket {
    const t = this.tickets.get(ticketId);
    if (!t || t.event_id !== eventId) throw new ApiError('not_found', 'Ticket not found');
    return t;
  }

  private stats(eventId: string): EventStats {
    let registered = 0;
    let checkedIn = 0;
    for (const t of this.tickets.values()) {
      if (t.event_id !== eventId || t.status === 'cancelled' || t.status === 'refunded') continue;
      registered++;
      if (t.status === 'checked_in') checkedIn++;
    }
    return {
      registered,
      checked_in: checkedIn,
      remaining: registered - checkedIn,
      check_in_percentage: registered ? Math.round((checkedIn / registered) * 1000) / 10 : 0,
    };
  }

  private toStaffEvent(eventId: string, userId: string): StaffEvent {
    const e = EVENTS.find((x) => x.id === eventId);
    if (!e) throw new ApiError('not_found', 'Event not found');
    const start = this.startedAt + e.startOffsetH * HOUR;
    const end = start + e.durationH * HOUR;
    const now = Date.now();
    return {
      id: e.id,
      title: e.title,
      starts_at: new Date(start).toISOString(),
      ends_at: new Date(end).toISOString(),
      timezone: e.timezone,
      venue_name: e.venue_name,
      venue_address: e.venue_address,
      venue_city: e.venue_city,
      cover_image_url: null,
      status: 'published',
      phase: now < start ? 'upcoming' : now < end ? 'active' : 'completed',
      can_undo_check_in: this.assignment(userId, eventId).can_undo_check_in,
    };
  }
}

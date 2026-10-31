// Domain models for the Event Admin app. They mirror the backend's staff
// contract (ticketflow_backend/docs/STAFF_API.md), so responses need no mapping.

export type Role = 'attendee' | 'organizer' | 'platform_admin' | 'event_admin';

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  locale: 'kk' | 'ru' | 'en';
  roles: Role[];
  email_verified: boolean;
  created_at: string;
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
}

export interface Session extends Tokens {
  token_type: 'bearer';
  expires_at: string;
  user: User;
}

export interface EventStats {
  registered: number;
  checked_in: number;
  remaining: number;
  check_in_percentage: number;
}

export type EventPhase = 'draft' | 'upcoming' | 'active' | 'completed' | 'cancelled';

export interface StaffEvent {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  venue_name: string;
  venue_address: string;
  venue_city: string;
  cover_image_url: string | null;
  status: 'draft' | 'published' | 'cancelled';
  phase: EventPhase;
  can_undo_check_in: boolean;
}

export type TicketStatus = 'valid' | 'checked_in' | 'cancelled' | 'refunded';

export interface Seat {
  section: string;
  row: string;
  number: string;
}

export interface Ticket {
  id: string;
  event_id: string;
  order_id: string;
  ticket_type_id: string;
  ticket_type_name: string;
  attendee_name: string;
  attendee_email: string;
  status: TicketStatus;
  issued_at: string;
  checked_in_at: string | null;
  // Assigned seating is not in the backend MVP; kept for when it lands.
  seat: Seat | null;
}

export interface CheckInRecord {
  id: string;
  action: 'check_in' | 'undo';
  staff_user_id: string;
  staff_name: string;
  gate: string | null;
  created_at: string;
}

// What a scan produced. `admitted` is the only result that lets someone in.
export type ScanOutcome =
  | 'admitted'
  | 'already_used'
  | 'cancelled'
  | 'refunded'
  | 'invalid'
  | 'wrong_event'
  | 'campaign_qr';

export interface ScanResult {
  result: ScanOutcome;
  message: string;
  ticket: Ticket | null;
  // For `already_used`: the check-in that consumed the ticket.
  previous_check_in: CheckInRecord | null;
  stats: EventStats;
  meta: { duration_ms: number };
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}

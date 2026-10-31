import type { EventStats, ScanResult, Session, StaffEvent, Ticket, Tokens, User } from './types';

// Error codes from the staff contract plus the client-side network ones.
export type ApiErrorCode =
  | 'invalid_credentials'
  | 'account_suspended'
  | 'too_many_requests'
  | 'forbidden_role'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'not_checked_in'
  | 'validation_error'
  | 'network'
  | 'timeout'
  | 'server';

export const API_ERROR_CODES: readonly ApiErrorCode[] = [
  'invalid_credentials',
  'account_suspended',
  'too_many_requests',
  'forbidden_role',
  'unauthorized',
  'forbidden',
  'not_found',
  'not_checked_in',
  'validation_error',
  'network',
  'timeout',
  'server',
];

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// One interface, two implementations: HttpApiClient (backend) and
// MockApiClient (in-process). Screens only ever see this.
export interface ApiClient {
  readonly mode: 'mock' | 'live';
  setTokens(tokens: Tokens | null): void;
  // Called when the client renews an expired access token, so it can be persisted.
  onTokensRefreshed(listener: (tokens: Tokens) => void): void;

  signIn(email: string, password: string): Promise<Session>;
  me(): Promise<User>;
  signOut(): Promise<void>;

  listEvents(): Promise<StaffEvent[]>;
  getEvent(eventId: string): Promise<StaffEvent>;
  getStats(eventId: string): Promise<EventStats>;

  // Validates and, when valid, checks in atomically on the server.
  scan(eventId: string, payload: string): Promise<ScanResult>;

  searchAttendees(eventId: string, query: string): Promise<Ticket[]>;
  getTicket(eventId: string, ticketId: string): Promise<Ticket>;
  checkIn(eventId: string, ticketId: string): Promise<ScanResult>;
  undoCheckIn(eventId: string, ticketId: string): Promise<Ticket>;
}

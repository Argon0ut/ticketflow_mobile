import { ApiError, type ApiClient, type ApiErrorCode } from './client';
import type { ApiErrorBody, EventStats, ScanResult, Session, StaffEvent, Ticket, Tokens, User } from './types';

// Check-in calls fail fast at the door (NFR: validation < 2 s); everything else
// waits like the website, which sets no timeout (uploads, orders on slow networks).
const STAFF_TIMEOUT_MS = 8000;

const STATUS_CODES: Record<number, ApiErrorCode> = {
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'not_checked_in',
  422: 'validation_error',
  429: 'too_many_requests',
};

// Client for the BiletFlow backend (ticketflow_backend, FastAPI).
// Contract: ticketflow_backend/docs/STAFF_API.md.
export class HttpApiClient implements ApiClient {
  readonly mode = 'live' as const;
  private tokens: Tokens | null = null;
  private refreshing: Promise<boolean> | null = null;
  private listener: ((tokens: Tokens) => void) | null = null;
  private expiredListener: (() => void) | null = null;

  constructor(private readonly baseUrl: string) {}

  setTokens(tokens: Tokens | null) {
    this.tokens = tokens;
  }

  onSessionExpired(listener: () => void) {
    this.expiredListener = listener;
  }

  onTokensRefreshed(listener: (tokens: Tokens) => void) {
    this.listener = listener;
  }

  private async send<T>(
    method: string,
    path: string,
    body: unknown,
    accessToken: string | null,
    as: 'json' | 'text' = 'json',
    timeoutMs: number | null = STAFF_TIMEOUT_MS,
  ): Promise<T> {
    const isForm = body instanceof FormData; // fetch sets the multipart boundary
    const controller = new AbortController();
    const timer = timeoutMs === null ? undefined : setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/api/v1${path}`, {
        method,
        signal: controller.signal,
        headers: {
          Accept: as === 'json' ? 'application/json' : '*/*',
          ...(body !== undefined && !isForm && { 'Content-Type': 'application/json' }),
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
        body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      });
    } catch (e) {
      const aborted = e instanceof Error && e.name === 'AbortError';
      throw new ApiError(aborted ? 'timeout' : 'network', String(e));
    } finally {
      clearTimeout(timer);
    }

    if (res.ok && res.status === 204) return undefined as T;
    if (res.ok && as === 'text') return (await res.text()) as T;
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      // Like the website: keep the server's own code so screens can explain it.
      const err = (json as ApiErrorBody | null)?.error;
      throw new ApiError(err?.code ?? STATUS_CODES[res.status] ?? 'server', err?.message ?? `HTTP ${res.status}`);
    }
    return json as T;
  }

  // Access tokens are short-lived; on 401 renew once with the refresh token
  // and retry, so staff are not signed out in the middle of an event.
  async request<T>(
    method: string,
    path: string,
    body?: unknown,
    as: 'json' | 'text' = 'json',
    timeoutMs: number | null = STAFF_TIMEOUT_MS,
  ): Promise<T> {
    try {
      return await this.send<T>(method, path, body, this.tokens?.access_token ?? null, as, timeoutMs);
    } catch (e) {
      if (!(e instanceof ApiError) || e.code !== 'unauthorized' || !this.tokens) throw e;
      if (!(await this.refresh())) throw e;
      return this.send<T>(method, path, body, this.tokens.access_token, as, timeoutMs);
    }
  }

  /** Absolute URL and auth header for native downloads (expo-file-system). */
  fileRequest(path: string) {
    return {
      url: `${this.baseUrl}/api/v1${path}`,
      headers: this.tokens ? { Authorization: `Bearer ${this.tokens.access_token}` } : ({} as Record<string, string>),
    };
  }

  hasTokens() {
    return this.tokens !== null;
  }

  refresh(): Promise<boolean> {
    // Concurrent 401s share one refresh: the old refresh token works only once.
    this.refreshing ??= (async () => {
      const refreshToken = this.tokens?.refresh_token;
      if (!refreshToken) return false;
      try {
        const session = await this.send<Session>('POST', '/auth/refresh', { refresh_token: refreshToken }, null);
        this.tokens = { access_token: session.access_token, refresh_token: session.refresh_token };
        this.listener?.(this.tokens);
        return true;
      } catch (e) {
        // Rejected by the server (not a network problem): the session is over,
        // sign out everywhere like the website does.
        if (e instanceof ApiError && !['network', 'timeout'].includes(e.code)) {
          this.tokens = null;
          this.expiredListener?.();
        }
        return false;
      } finally {
        this.refreshing = null;
      }
    })();
    return this.refreshing;
  }

  signIn(email: string, password: string) {
    return this.send<Session>('POST', '/auth/login', { email, password }, null);
  }

  me() {
    return this.request<User>('GET', '/auth/me');
  }

  signOut() {
    return this.request<void>('POST', '/auth/logout');
  }

  listEvents() {
    return this.request<StaffEvent[]>('GET', '/staff/events');
  }

  getEvent(eventId: string) {
    return this.request<StaffEvent>('GET', `/staff/events/${encodeURIComponent(eventId)}`);
  }

  getStats(eventId: string) {
    return this.request<EventStats>('GET', `/staff/events/${encodeURIComponent(eventId)}/stats`);
  }

  scan(eventId: string, payload: string) {
    return this.request<ScanResult>('POST', `/staff/events/${encodeURIComponent(eventId)}/scan`, {
      qr_payload: payload,
    });
  }

  searchAttendees(eventId: string, query: string) {
    const q = encodeURIComponent(query);
    return this.request<Ticket[]>('GET', `/staff/events/${encodeURIComponent(eventId)}/attendees?q=${q}`);
  }

  getTicket(eventId: string, ticketId: string) {
    return this.request<Ticket>(
      'GET',
      `/staff/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(ticketId)}`,
    );
  }

  checkIn(eventId: string, ticketId: string) {
    return this.request<ScanResult>(
      'POST',
      `/staff/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(ticketId)}/check-in`,
    );
  }

  undoCheckIn(eventId: string, ticketId: string) {
    return this.request<Ticket>(
      'POST',
      `/staff/events/${encodeURIComponent(eventId)}/tickets/${encodeURIComponent(ticketId)}/undo-check-in`,
    );
  }
}

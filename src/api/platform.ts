// The BiletFlow platform API: a 1:1 port of the website's `api` object
// (ticketflow_frontend/src/api/client.ts) on top of the app's HTTP client, so
// both apps send the same requests and share one session (tokens + refresh).
// Types come from the backend OpenAPI schema copied from the website.
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { ApiError } from './client';
import { HttpApiClient } from './http';
import { api as staffApi } from './index';
import type { components } from './schema';

type S = components['schemas'];
export type PlatformUser = S['UserOut'];
export type PlatformSession = S['SessionOut'];
export type EventSummary = S['EventSummaryOut'];
export type PublicEvent = S['PublicEventOut'];
export type PublicTicketType = S['PublicTicketTypeOut'];
export type EventCategory = S['EventCategory'];
export type Promo = S['PromoOut'];
export type OrderIn = S['OrderIn'];
export type OrderPreview = S['OrderPreviewOut'];
export type Order = S['OrderOut'];
export type AttendeeTicket = S['AttendeeTicketOut'];
export type Page<T> = { items: T[]; total: number; limit: number; offset: number };
export type PlatformEventPhase = S['EventPhase'];
export type Visibility = S['Visibility'];
export type OrganizerProfile = S['OrganizerProfileOut'];
export type OrganizerProfileIn = S['OrganizerProfileIn'];
export type OrganizerEvent = S['OrganizerEventOut'];
export type EventIn = S['EventIn'];
export type EventUpdate = S['EventUpdate'];
export type TicketType = S['TicketTypeOut'];
export type TicketTypeIn = S['TicketTypeIn'];
export type TicketTypeUpdate = S['TicketTypeUpdate'];
export type OrganizerTicket = S['TicketOut'];
export type StaffAssignment = S['StaffAssignmentOut'];
export type Campaign = S['CampaignOut'];
export type CampaignIn = S['CampaignIn'];
export type CampaignUpdate = S['CampaignUpdate'];
export type Analytics = S['EventAnalyticsOut'];
export type Dashboard = S['DashboardOut'];
export type HistoryEntry = S['HistoryEntryOut'];
export type CaseStatus = S['CaseStatus'];
export type CaseKind = S['CaseKind'];
export type CaseCategory = S['CaseCategory'];
export type SupportCase = S['CaseOut'];
export type SupportCaseDetail = S['CaseDetailOut'];
export type CaseIn = S['CaseIn'];
export type CaseUpdate = S['CaseUpdate'];
export type Notification = S['NotificationOut'];
export type NotificationPage = S['NotificationPage'];
export type AdminOverview = S['OverviewOut'];
export type AdminUser = S['AdminUserOut'];
export type AdminEvent = S['AdminEventOut'];
export type AdminReport = S['AdminReportOut'];
export type AdminCampaign = S['AdminCampaignOut'];
export type ReportStatus = S['ReportStatus'];
export type AssignableRole = S['RolesIn']['roles'][number];
export type PlatformLocale = S['Locale'];
export type RegisterIn = S['RegisterIn'];

/** True when the app talks to a real backend; the mock covers check-in only. */
export const isLive = staffApi instanceof HttpApiClient;

function http(): HttpApiClient {
  if (!(staffApi instanceof HttpApiClient)) throw new ApiError('backend_required', 'Needs EXPO_PUBLIC_API_URL');
  return staffApi;
}

// No timeout, like the website. `async` so a missing backend rejects instead of throwing.
const request = async <T>(method: string, path: string, body?: unknown) =>
  http().request<T>(method, path, body, 'json', null);
const text = async (path: string) => http().request<string>('GET', path, undefined, 'text', null);

const enc = encodeURIComponent;

function query(params: Record<string, string | number | boolean | undefined | null>) {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null && v !== '') parts.push(`${enc(k)}=${enc(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

/** A local picture or file for multipart upload (React Native FormData part). */
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

// The native downloader reports HTTP failures as "response has status 403".
function statusOf(e: unknown) {
  const m = /status:? (\d{3})/.exec(String(e)); // iOS "status 403", Android "status: 403"
  return m ? Number(m[1]) : null;
}

const DOWNLOAD_CODES: Record<number, string> = { 401: 'unauthorized', 403: 'forbidden', 404: 'not_found', 429: 'too_many_requests' };

function downloadError(e: unknown) {
  const status = statusOf(e);
  return new ApiError(status === null ? 'network' : (DOWNLOAD_CODES[status] ?? 'server'), String(e));
}

// Authenticated files (PDF, CSV, PNG) are downloaded natively with the bearer
// token, then handed to the share sheet: the mobile version of the website's
// `downloadBlob`. A 401 means the access token expired: refresh once, retry.
async function download(path: string, filename: string, mimeType: string) {
  const client = http();
  const dir = new Directory(Paths.cache, 'downloads');
  if (!dir.exists) dir.create({ idempotent: true });
  const target = new File(dir, filename);
  const attempt = () => {
    const { url, headers } = client.fileRequest(path);
    return File.downloadFileAsync(url, target, { headers, idempotent: true });
  };
  let file: File;
  try {
    file = await attempt();
  } catch (e) {
    if (statusOf(e) !== 401 || !(await client.refresh())) throw downloadError(e);
    file = await attempt().catch((err: unknown) => {
      throw downloadError(err);
    });
  }
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: filename });
  return file.uri;
}

export const platform = {
  // Auth
  register: (body: RegisterIn) => request<PlatformUser>('POST', '/auth/register', body),
  verifyEmail: (token: string) => request<PlatformUser>('POST', '/auth/verify-email', { token }),
  resendVerification: () => request<void>('POST', '/auth/resend-verification'),
  login: (email: string, password: string) => request<PlatformSession>('POST', '/auth/login', { email, password }),
  logout: () => request<void>('POST', '/auth/logout'),
  me: () => request<PlatformUser>('GET', '/auth/me'),
  requestPasswordReset: (email: string) => request<void>('POST', '/auth/password-reset/request', { email }),
  confirmPasswordReset: (token: string, newPassword: string) =>
    request<void>('POST', '/auth/password-reset/confirm', { token, new_password: newPassword }),

  // Public events
  events: (p: { q?: string; category?: string; city?: string; limit?: number; offset?: number }) =>
    request<Page<EventSummary>>('GET', `/events${query(p)}`),
  event: (id: string, key?: string | null) => request<PublicEvent>('GET', `/events/${enc(id)}${query({ key })}`),
  promo: (eventId: string, p: { code?: string; c?: string; key?: string | null }) =>
    request<Promo>('GET', `/events/${enc(eventId)}/promo${query(p)}`),

  // Registration
  previewOrder: (eventId: string, body: OrderIn) =>
    request<OrderPreview>('POST', `/events/${enc(eventId)}/orders/preview`, body),
  createOrder: (eventId: string, body: OrderIn) => request<Order>('POST', `/events/${enc(eventId)}/orders`, body),

  // My orders and tickets
  myOrders: (p: { limit?: number; offset?: number } = {}) => request<Page<Order>>('GET', `/me/orders${query(p)}`),
  myOrder: (id: string) => request<Order>('GET', `/me/orders/${enc(id)}`),
  cancelOrder: (id: string, reason?: string) =>
    request<Order>('POST', `/me/orders/${enc(id)}/cancel`, { reason: reason || null }),
  myTickets: (p: { upcoming?: boolean; limit?: number; offset?: number } = {}) =>
    request<Page<AttendeeTicket>>('GET', `/me/tickets${query(p)}`),

  reportEvent: (eventId: string, reason: string, key?: string | null) =>
    request<unknown>('POST', `/events/${enc(eventId)}/reports${query({ key })}`, { reason }),

  // Organizer
  organizerProfile: () => request<OrganizerProfile>('GET', '/me/organizer-profile'),
  saveOrganizerProfile: (body: OrganizerProfileIn) => request<OrganizerProfile>('PUT', '/me/organizer-profile', body),
  organizerDashboard: () => request<Dashboard>('GET', '/organizer/dashboard'),
  organizerEvents: (p: { phase?: PlatformEventPhase; past?: boolean; q?: string; limit?: number; offset?: number }) =>
    request<Page<EventSummary>>('GET', `/organizer/events${query(p)}`),
  organizerEvent: (id: string) => request<OrganizerEvent>('GET', `/organizer/events/${enc(id)}`),
  createEvent: (body: EventIn) => request<OrganizerEvent>('POST', '/organizer/events', body),
  updateEvent: (id: string, body: EventUpdate) => request<OrganizerEvent>('PATCH', `/organizer/events/${enc(id)}`, body),
  publishEvent: (id: string) => request<OrganizerEvent>('POST', `/organizer/events/${enc(id)}/publish`),
  unpublishEvent: (id: string) => request<OrganizerEvent>('POST', `/organizer/events/${enc(id)}/unpublish`),
  cancelEvent: (id: string, reason: string) =>
    request<OrganizerEvent>('POST', `/organizer/events/${enc(id)}/cancel`, { reason: reason || null }),
  duplicateEvent: (id: string) => request<OrganizerEvent>('POST', `/organizer/events/${enc(id)}/duplicate`),
  uploadCover: (id: string, file: UploadFile) => {
    const form = new FormData();
    // React Native's FormData takes { uri, name, type } for files.
    form.append('file', file as unknown as Blob);
    return request<OrganizerEvent>('POST', `/organizer/events/${enc(id)}/cover`, form);
  },
  createTicketType: (eventId: string, body: TicketTypeIn) =>
    request<TicketType>('POST', `/organizer/events/${enc(eventId)}/ticket-types`, body),
  updateTicketType: (eventId: string, typeId: string, body: TicketTypeUpdate) =>
    request<TicketType>('PATCH', `/organizer/events/${enc(eventId)}/ticket-types/${enc(typeId)}`, body),
  deleteTicketType: (eventId: string, typeId: string) =>
    request<void>('DELETE', `/organizer/events/${enc(eventId)}/ticket-types/${enc(typeId)}`),
  attendees: (
    eventId: string,
    p: { q?: string; ticket_status?: string; ticket_type_id?: string; limit?: number; offset?: number },
  ) => request<Page<OrganizerTicket>>('GET', `/organizer/events/${enc(eventId)}/attendees${query(p)}`),
  shareAttendeesCsv: (eventId: string) =>
    download(`/organizer/events/${enc(eventId)}/attendees.csv`, `attendees-${eventId.slice(0, 8)}.csv`, 'text/csv'),
  eventOrders: (eventId: string, p: { q?: string; order_status?: string; limit?: number; offset?: number }) =>
    request<Page<Order>>('GET', `/organizer/events/${enc(eventId)}/orders${query(p)}`),
  cancelEventOrder: (eventId: string, orderId: string, reason: string) =>
    request<Order>('POST', `/organizer/events/${enc(eventId)}/orders/${enc(orderId)}/cancel`, {
      reason: reason || null,
    }),
  staff: (eventId: string) => request<StaffAssignment[]>('GET', `/organizer/events/${enc(eventId)}/staff`),
  addStaff: (eventId: string, email: string, canUndo: boolean) =>
    request<StaffAssignment>('POST', `/organizer/events/${enc(eventId)}/staff`, { email, can_undo_check_in: canUndo }),
  updateStaff: (eventId: string, id: string, canUndo: boolean) =>
    request<StaffAssignment>('PATCH', `/organizer/events/${enc(eventId)}/staff/${enc(id)}`, {
      can_undo_check_in: canUndo,
    }),
  removeStaff: (eventId: string, id: string) =>
    request<void>('DELETE', `/organizer/events/${enc(eventId)}/staff/${enc(id)}`),
  campaigns: (eventId: string) => request<Campaign[]>('GET', `/organizer/events/${enc(eventId)}/campaigns`),
  createCampaign: (eventId: string, body: CampaignIn) =>
    request<Campaign>('POST', `/organizer/events/${enc(eventId)}/campaigns`, body),
  updateCampaign: (eventId: string, id: string, body: CampaignUpdate) =>
    request<Campaign>('PATCH', `/organizer/events/${enc(eventId)}/campaigns/${enc(id)}`, body),
  /** SVG markup, drawn with react-native-svg's SvgXml. */
  campaignQrSvg: (eventId: string, id: string) =>
    text(`/organizer/events/${enc(eventId)}/campaigns/${enc(id)}/qr.svg`),
  shareCampaignQrPng: (eventId: string, id: string, code: string) =>
    download(`/organizer/events/${enc(eventId)}/campaigns/${enc(id)}/qr.png`, `campaign-${code}.png`, 'image/png'),
  analytics: (eventId: string, p: { date_from?: string; date_to?: string; ticket_type_id?: string }) =>
    request<Analytics>('GET', `/organizer/events/${enc(eventId)}/analytics${query(p)}`),
  history: (
    eventId: string,
    p: { date_from?: string; date_to?: string; action?: string; limit?: number; offset?: number },
  ) => request<Page<HistoryEntry>>('GET', `/organizer/events/${enc(eventId)}/history${query(p)}`),

  // Support
  cases: (p: {
    scope?: 'all' | 'mine' | 'handling';
    case_status?: CaseStatus;
    kind?: CaseKind;
    event_id?: string;
    escalated?: boolean;
    limit?: number;
    offset?: number;
  }) => request<Page<SupportCase>>('GET', `/support/cases${query(p)}`),
  supportCase: (id: string) => request<SupportCaseDetail>('GET', `/support/cases/${enc(id)}`),
  openCase: (body: CaseIn) => request<SupportCaseDetail>('POST', '/support/cases', body),
  updateCase: (id: string, body: CaseUpdate) => request<SupportCaseDetail>('PATCH', `/support/cases/${enc(id)}`, body),
  sendMessage: (id: string, body: string) => request<unknown>('POST', `/support/cases/${enc(id)}/messages`, { body }),

  // Notifications
  notifications: (p: { unread_only?: boolean; limit?: number; offset?: number } = {}) =>
    request<NotificationPage>('GET', `/notifications${query(p)}`),
  markRead: (id: string) => request<void>('POST', `/notifications/${enc(id)}/read`),
  markAllRead: () => request<void>('POST', '/notifications/read-all'),

  // Platform admin
  adminOverview: () => request<AdminOverview>('GET', '/admin/overview'),
  adminUsers: (p: { q?: string; suspended?: boolean; limit?: number; offset?: number }) =>
    request<Page<AdminUser>>('GET', `/admin/users${query(p)}`),
  suspendUser: (id: string, reason: string) =>
    request<AdminUser>('POST', `/admin/users/${enc(id)}/suspend`, { reason }),
  unsuspendUser: (id: string) => request<AdminUser>('POST', `/admin/users/${enc(id)}/unsuspend`),
  setRoles: (id: string, roles: AssignableRole[]) =>
    request<AdminUser>('PUT', `/admin/users/${enc(id)}/roles`, { roles }),
  adminEvents: (p: { q?: string; suspended?: boolean; reported?: boolean; limit?: number; offset?: number }) =>
    request<Page<AdminEvent>>('GET', `/admin/events${query(p)}`),
  suspendEvent: (id: string, reason: string) =>
    request<AdminEvent>('POST', `/admin/events/${enc(id)}/suspend`, { reason }),
  unsuspendEvent: (id: string) => request<AdminEvent>('POST', `/admin/events/${enc(id)}/unsuspend`),
  adminReports: (p: { report_status?: ReportStatus; limit?: number; offset?: number }) =>
    request<Page<AdminReport>>('GET', `/admin/reports${query(p)}`),
  updateReport: (id: string, status: ReportStatus) =>
    request<AdminReport>('PATCH', `/admin/reports/${enc(id)}`, { status }),
  adminOrders: (p: { q?: string; order_status?: string; limit?: number; offset?: number }) =>
    request<Page<Order>>('GET', `/admin/orders${query(p)}`),
  adminCampaigns: (p: { q?: string; limit?: number; offset?: number }) =>
    request<Page<AdminCampaign>>('GET', `/admin/campaigns${query(p)}`),
  shareAdminExport: (kind: 'events' | 'orders') =>
    download(`/admin/exports/${kind}.csv`, `biletflow-${kind}.csv`, 'text/csv'),

  // Authenticated files
  /** SVG markup of the admission QR, drawn with react-native-svg's SvgXml. */
  ticketQrSvg: (ticketId: string) => text(`/me/tickets/${enc(ticketId)}/qr.svg`),
  shareOrderPdf: (orderId: string) =>
    download(`/me/orders/${enc(orderId)}/pdf`, `biletflow-${orderId.slice(0, 8)}.pdf`, 'application/pdf'),
  shareTicketPdf: (ticketId: string) =>
    download(`/me/tickets/${enc(ticketId)}/pdf`, `ticket-${ticketId.slice(0, 8)}.pdf`, 'application/pdf'),
};

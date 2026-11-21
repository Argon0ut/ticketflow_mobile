// Shared label lists, ported from the website
// (pages/organizer/eventLabels.ts and pages/support/supportLabels.ts).
import type { CaseCategory, CaseStatus, EventCategory, PlatformEventPhase } from '@/api/platform';
import type { Tone } from '@/components/kit';

export const PHASE_TONE: Record<PlatformEventPhase, Tone> = {
  draft: 'neutral',
  upcoming: 'info',
  active: 'success',
  completed: 'neutral',
  cancelled: 'danger',
};

export const PHASES: PlatformEventPhase[] = ['draft', 'upcoming', 'active', 'completed', 'cancelled'];

export const CATEGORIES: EventCategory[] = [
  'concert',
  'conference',
  'education',
  'sports',
  'theatre',
  'festival',
  'meetup',
  'exhibition',
  'other',
];

// Audit actions the backend records for an event (app/core/audit.py callers).
export const HISTORY_ACTIONS = [
  'event_created',
  'event_updated',
  'event_published',
  'event_unpublished',
  'event_cancelled',
  'event_duplicated',
  'event_suspended',
  'event_unsuspended',
  'ticket_type_created',
  'ticket_type_updated',
  'ticket_type_deleted',
  'order_cancelled',
  'promo_created',
  'promo_enabled',
  'promo_disabled',
  'staff_assigned',
  'staff_updated',
  'staff_removed',
  'check_in',
  'check_in_undone',
  'support_case_opened',
  'support_case_status_changed',
] as const;

export const CASE_STATUSES: CaseStatus[] = ['open', 'in_progress', 'waiting_for_customer', 'resolved'];

export const STATUS_TONE: Record<CaseStatus, Tone> = {
  open: 'info',
  in_progress: 'warning',
  waiting_for_customer: 'neutral',
  resolved: 'success',
};

// Attendees ask organizers about an event, order or ticket; organizers ask the
// platform about their account, activation, payments or technical issues (SRS 4.13).
export const ATTENDEE_CATEGORIES: CaseCategory[] = [
  'ticket_delivery',
  'payment',
  'refund',
  'seating',
  'event_information',
  'check_in',
  'account',
  'technical',
  'other',
];
export const ORGANIZER_CATEGORIES: CaseCategory[] = ['account', 'activation', 'payment', 'technical', 'other'];

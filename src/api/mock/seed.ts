import type { Role, TicketStatus } from '../types';

// Deterministic demo data for the mock backend. Accounts match the backend's
// `python -m app.cli seed`, so the same logins work in both modes. Times are
// relative to app start so the "active" event is always happening now.

export interface SeedUser {
  id: string;
  email: string;
  password: string;
  full_name: string;
  roles: Role[];
}

export interface SeedEvent {
  id: string;
  title: string;
  startOffsetH: number;
  durationH: number;
  timezone: string;
  venue_name: string;
  venue_address: string;
  venue_city: string;
  ticketTypes: string[];
  ticketCount: number;
}

export interface SeedTicket {
  id: string;
  event_id: string;
  ticket_type_name: string;
  attendee_name: string;
  attendee_email: string;
  status: TicketStatus;
}

export const QR_SECRET = 'mock-dev-secret';
export const DEMO_PASSWORD = 'password123';

export const USERS: SeedUser[] = [
  { id: 'u_staff', email: 'staff@biletflow.kz', password: DEMO_PASSWORD, full_name: 'Daniyar Staff', roles: ['attendee', 'event_admin'] },
  { id: 'u_org', email: 'organizer@biletflow.kz', password: DEMO_PASSWORD, full_name: 'Nurlan Organizer', roles: ['attendee', 'organizer'] },
  { id: 'u_attendee', email: 'attendee@biletflow.kz', password: DEMO_PASSWORD, full_name: 'Aruzhan Attendee', roles: ['attendee'] },
];

export const EVENTS: SeedEvent[] = [
  {
    id: 'evt_jazz',
    title: 'Almaty Jazz Night',
    startOffsetH: -1,
    durationH: 4,
    timezone: 'Asia/Almaty',
    venue_name: 'Kazakhconcert Hall',
    venue_address: 'Abay Ave 83',
    venue_city: 'Almaty',
    ticketTypes: ['Parter', 'Balcony', 'VIP'],
    ticketCount: 48,
  },
  {
    id: 'evt_tech',
    title: 'Astana Tech Meetup',
    startOffsetH: 26,
    durationH: 3,
    timezone: 'Asia/Almaty',
    venue_name: 'Astana Hub',
    venue_address: 'Mangilik El Ave 55/8',
    venue_city: 'Astana',
    ticketTypes: ['General admission', 'Student'],
    ticketCount: 30,
  },
  {
    id: 'evt_film',
    title: 'Shymkent Film Club',
    startOffsetH: 72,
    durationH: 2,
    timezone: 'Asia/Almaty',
    venue_name: 'Cinema City',
    venue_address: 'Tauke Khan Ave 12',
    venue_city: 'Shymkent',
    ticketTypes: ['Standard'],
    ticketCount: 12,
  },
];

// Staff assignments. Like the backend, organizers may undo check-ins and
// event admins may not. evt_film is unassigned: its tickets scan as "wrong event".
export const ASSIGNMENTS: Record<string, Record<string, { can_undo_check_in: boolean }>> = {
  u_staff: { evt_jazz: { can_undo_check_in: false }, evt_tech: { can_undo_check_in: false } },
  u_org: { evt_jazz: { can_undo_check_in: true }, evt_tech: { can_undo_check_in: true } },
};

const FIRST = ['Aigerim', 'Nurlan', 'Dana', 'Yerlan', 'Madina', 'Timur', 'Saule', 'Arman', 'Kamila', 'Askar', 'Zhanna', 'Ruslan'];
const LAST = ['Akhmetov', 'Bekova', 'Iskakov', 'Nurlanova', 'Seitkali', 'Zhaksybekov', 'Abenova', 'Kim', 'Petrova', 'Tulegenov'];

export function seedTickets(): SeedTicket[] {
  const tickets: SeedTicket[] = [];
  for (const [e, event] of EVENTS.entries()) {
    for (let i = 0; i < event.ticketCount; i++) {
      const first = FIRST[(i * 7 + e) % FIRST.length];
      const last = LAST[(i * 3 + e * 5) % LAST.length];
      // Every 11th ticket refunded, every 13th cancelled.
      const status: TicketStatus = i % 11 === 10 ? 'refunded' : i % 13 === 12 ? 'cancelled' : 'valid';
      tickets.push({
        id: `TKT-${event.id.slice(4, 8).toUpperCase()}-${String(1001 + i)}`,
        event_id: event.id,
        ticket_type_name: event.ticketTypes[i % event.ticketTypes.length],
        attendee_name: `${first} ${last}`,
        attendee_email: `${first}.${last}${i}@mail.kz`.toLowerCase(),
        status,
      });
    }
  }
  return tickets;
}

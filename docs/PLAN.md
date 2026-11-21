# BiletFlow Check-In — Plan

Source: *BiletFlow SRS v0.3 (Initial Draft)*. This repo is the **Event Admin check-in app**
(SRS §2.1, §4.8, UC4, UC7). The backend is
[ticketflow_backend](https://github.com/Argon0ut/ticketflow_backend) (FastAPI); the app follows
its contract `docs/STAFF_API.md`. With no `EXPO_PUBLIC_API_URL` the app falls back to an
in-process mock (`src/api/mock/`) with the same accounts and rules.


## Requirements covered by this app

| SRS ref | Requirement | Stage |
| --- | --- | --- |
| 4.8 | Sign in securely, see only assigned events | 1, 2 |
| 4.8 | Scan ticket QR codes with the camera | 3 |
| 4.8 | Validate authenticity and status in real time | 3 |
| 4.8 | Show valid / invalid / cancelled / refunded / already-used result | 3 |
| 4.8 | Record check-in, prevent double use | 3 |
| 4.8 | Search attendees manually | 4 |
| 4.8 | Undo accidental check-in where authorized | 4 |
| 4.8 | Show registered vs checked-in totals | 2 |
| 4.8 | Sync check-ins with central platform (online only) | 2, 5 |
| 4.14, NFR | Never accept a Campaign QR code as admission | 3 |
| 4.7, UC7 | Printed (grayscale) tickets scan the same as digital ones | 3 |
| 4.3.1 | Show section / row / seat on the result when assigned | 3 |
| NFR | QR validation normally < 2 s online | 3, 5 |
| NFR | Kazakh and Russian UI, English as an additional locale | 0 |
| 1.3 | Event Admin role is separate from Platform Admin | 1 |

**Out of scope (SRS §8):** offline scanner sync (bonus), store publication, attendee/organizer
native apps.

## Stages

Each stage is complete only when it is integrated, typechecks, lints and is documented (SRS §13.4).

### Stage 0 — Foundations ✅
- Expo Router with `src/app/`, `@/*` path alias, typed routes.
- Theme tokens (status colors that also carry text and icons, never color alone).
- i18n with `kk` / `ru` / `en` dictionaries; device locale picks the default, switchable in Settings.
- Typed domain models (`src/api/types.ts`) mirroring the backend's `STAFF_API.md` (snake_case).
- `ApiClient` interface with two implementations: `HttpApiClient` (backend) and `MockApiClient`.

### Stage 1 — Authentication ✅
- Sign-in screen (email + password), errors in the active language.
- Access and refresh tokens stored in `expo-secure-store`; session restored on launch.
- Expired access tokens (30 min on the backend) are renewed once with the refresh token and the
  request retried, so staff are not signed out mid-event.
- Protected routes through `Stack.Protected`; sign-out clears the token.
- Login accepts any account; right after it the app calls `/staff/events` and rejects accounts
  without staff rights (`forbidden_role`).

### Stage 2 — Assigned events & live dashboard ✅
- Event list shows **only events assigned to the signed-in user** (`GET /staff/events`).
- Event dashboard: registered, checked-in, remaining and % checked in.
- Stats refresh on focus and every 10 s while visible (sync with central platform, online only).
- Pull-to-refresh on every list.

### Stage 3 — Scan & verify ✅
- Camera scanner (`expo-camera` `CameraView`, QR only) with permission handling and torch toggle.
- One request per scan; duplicate frames of the same code are ignored for 3 s.
- The server validates and checks in **atomically** (`POST /staff/events/:id/scan`), so two
  scanners at two gates cannot admit the same ticket.
- Full-screen result: **Admitted**, **Already used** (with time and staff member), **Cancelled**,
  **Refunded**, **Invalid**, **Wrong event**, **Promo QR — not a ticket**. Each result has its own
  color, icon and text, plus haptic feedback.
- Manual code entry for damaged printouts.

### Stage 4 — Attendee search, manual check-in, undo ✅
- Search by name, email or ticket ID (`GET /staff/events/:id/attendees?q=`).
- Attendee detail: ticket type, status, issue and check-in times. (The backend does not expose
  per-ticket check-in history to staff.)
- Manual check-in.
- Undo check-in, visible only when the event has `can_undo_check_in` (organizers yes, event
  admins no by default), with a confirmation step.

### Stage 5 — Hardening & polish ✅
- Network error and timeout states (8 s timeout, retry button). The 2 s target is tracked in
  `meta.duration_ms`.
- A 401 that survives the token refresh signs the user out.
- Accessibility labels on all controls; results are announced by screen readers.
- Settings: language, signed-in user, API mode (mock or live), sign out.

### Stage 6 — Tests 🟡
- ✅ Unit tests for the check-in rules (`src/api/__tests__`): auth and role gate, assignment
  scoping, single-use and concurrent double-scan, cancelled, refunded, wrong event, forged code,
  campaign QR rejection, undo permission, search. 20 tests pass (`npx jest --no-watchman`).
- ⏳ Component tests for the result screen and scanner states
  (`npx expo install @testing-library/react-native`).
- ✅ Contract check: the app's `HttpApiClient` was run against the live backend (login, events,
  stats, scan, rescan, promo QR, search, undo permission, token refresh, attendee rejection).

### Stage 7 — Backend handoff 🟡
- ✅ App switched to the FastAPI backend via `EXPO_PUBLIC_API_URL`.
- Development build (`eas build --profile development`): the camera needs it on a device.
- Demo rehearsal: print a ticket in grayscale on A4, scan it, scan again (already used), scan a
  Campaign QR (rejected), undo, re-scan (SRS §11 success criteria).

### Bonus (only if the core flow is stable, SRS §13.4)
- Offline scanning with a local ticket cache and queued check-ins.
- Multi-gate stats breakdown.

## Project layout

```
src/
  app/                       routes only
    _layout.tsx              providers + protected stacks
    sign-in.tsx
    (app)/
      _layout.tsx
      index.tsx              assigned events
      settings.tsx
      events/[eventId]/
        index.tsx            event dashboard
        scan.tsx             camera scanner
        result.tsx           scan result (full-screen)
        attendees.tsx        search
        attendee/[ticketId].tsx
  api/
    types.ts                 domain models = backend STAFF_API.md
    client.ts                ApiClient interface + factory
    http.ts                  HttpApiClient (backend) with token refresh
    mock/                    MockApiClient + seed data
  auth/                      session context + secure storage
  i18n/                      dictionaries + provider
  components/                shared UI
  hooks/                     data hooks (polling, focus refresh)
  theme.ts
```

---

## Phase 2 — Web parity (2026-11-21)

The app grows from a check-in tool into the full BiletFlow app: everything the website
(`ticketflow_frontend`) does, with the existing staff scanner kept as its own tab. The web app is
the reference for every rule; screens call the same endpoints with the same parameters, and the
server stays the only place where prices, discounts, permissions and check-in rules are decided.

### Architecture
- **API.** `src/api/schema.d.ts` is copied from the web (generated from the backend OpenAPI).
  `src/api/platform.ts` is a 1:1 port of the web `api` object on top of the existing HTTP client
  (same token store and refresh). Authenticated files: ticket QR SVGs are fetched as text and drawn
  with `react-native-svg`; PDFs/CSVs/campaign QR PNGs are downloaded with `expo-file-system` and
  handed to the share sheet (`expo-sharing`). Cover upload uses `expo-image-picker`.
- **Mock mode.** The in-process mock still covers check-in only. Without `EXPO_PUBLIC_API_URL`
  every other screen shows "needs backend".
- **i18n.** The web dictionaries (`ru` key set, `kk`, `en`) are copied verbatim into
  `src/i18n/web/`. The check-in strings move under a `ci.` prefix so the two key sets never
  collide. `tError`, `money`, `dateTime`, `time` behave as on the web.
- **Auth.** Like the web: browsing events needs no account; sign-in accepts every role; register,
  verify email, forgot/reset password. The staff role check moves from sign-in to the Check-in tab.
- **Navigation (Expo Router).** Bottom tabs: **Events** · **My tickets** · **Organizer** ·
  **Check-in** (only for organizers and event admins) · **More** (notifications, support, admin
  for platform admins, settings). Tabs that need an account show a sign-in prompt, like the web
  `RequireAuth`. Organizer screens without the organizer role show "become an organizer", like
  `RequireOrganizer`. The camera scanner and scan result are root-level full-screen routes.

### Screens (web page → mobile route)
| Web | Mobile |
| --- | --- |
| `/` EventsPage (search, city, category, load more) | `(tabs)/events/index` |
| `/events/:id` EventPage (tickets, promo code, campaign `?c=`, preview, order, report, ask organizer) | `(tabs)/events/[eventId]` |
| `/login` `/register` `/verify-email` `/forgot-password` `/reset-password` | root `auth/*` modals |
| `/orders`, `/orders/:id` (ticket QR, PDF, cancel, 5 s polling) | `(tabs)/tickets/*` |
| `/notifications` + bell | `(tabs)/more/notifications` + unread badge on More |
| `/support` | `(tabs)/more/support` |
| `/support/new`, `/support/:id` | root `support/new`, `support/[caseId]` (open over any tab, Back returns there) |
| `/organizer` home, profile / become organizer, new event | `(tabs)/organizer/*` |
| `/organizer/events/:id/*` overview, tickets, attendees, orders, staff, campaigns, analytics, history, support | `(tabs)/organizer/[eventId]/*` with a section switcher |
| `/admin/*` overview, users, events, reports, orders, campaigns | `(tabs)/more/admin/*` |
| — (mobile only) staff check-in | `(tabs)/checkin/*`; full-screen flow `scan/[eventId]`, `…/result`, `…/attendees`, `…/attendee/[ticketId]` |

### Stages
1. Foundation: schema, platform client, i18n merge, auth rework, tab navigation, shared UI kit. 
2. Port screens in parallel: (A) auth + attendee, (B) organizer setup + event form + overview +
   ticket types, (C) organizer attendees/orders/staff/campaigns/analytics/history/support,
   (D) notifications, support, admin, More.
3. Move check-in under its tab; scanner full-screen at root.
4. Typecheck, lint, unit tests, contract run against the live backend, independent review. ✅
   Review fixes: QR SVGs scaled via viewBox (were cropped), cross-tab navigation anchored,
   support screens at the root, scanner keeps attendee screens inside its flow, no timeout on
   platform requests (8 s only for check-in), rejected refresh signs out everywhere, data
   refetched when a screen regains focus (web remounts pages), shared unread counter.

Known gaps: no device run yet (camera, share sheet, image picker need a development build);
email links open the website, not the app (no universal links yet); large camera photos may
exceed the 5 MB cover limit (no client-side resize).

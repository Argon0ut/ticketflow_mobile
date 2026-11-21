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
native screens. Attendees, organizers and platform admins use the website in the app's BiletFlow
tab instead (Stage 8).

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

### Stage 8 — Website in the app ✅
- Two tabs: **BiletFlow** (the website in a WebView, `EXPO_PUBLIC_WEB_URL`) and **Check-in**
  (Stages 0–7, now under `src/app/checkin/`).
- Links to other sites, `mailto:` and `tel:` open outside the app; the Android back button walks
  the website's history.
- The website talks to the app through `window.ReactNativeWebView` (ticketflow_frontend
  `src/lib/nativeApp.ts`), accepted only from `EXPO_PUBLIC_WEB_URL`: downloads (ticket PDF,
  attendee and payment CSVs, Campaign QR PNG) open the share sheet, or on Android are saved to a
  folder the user picks; "Copy" buttons use the phone's clipboard.
- Tested on an Android emulator as attendee, organizer and platform admin: every website page,
  checkout and cancel, all downloads, copy link, cover upload, `window.confirm`, language switch.

### Bonus (only if the core flow is stable, SRS §13.4)
- Offline scanning with a local ticket cache and queued check-ins.
- Multi-gate stats breakdown.

## Project layout

```
src/
  app/                       routes only
    _layout.tsx              providers + the two tabs
    index.tsx                BiletFlow tab: the website (WebView)
    checkin/                 Check-in tab
      _layout.tsx            protected stacks
      sign-in.tsx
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
  web/                       website bridge: downloads, clipboard
  auth/                      session context + secure storage
  i18n/                      dictionaries + provider
  components/                shared UI
  hooks/                     data hooks (polling, focus refresh)
  theme.ts
```

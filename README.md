# BiletFlow mobile

The iOS/Android app for BiletFlow. It does everything the website does, with the same rules, plus
the staff ticket scanner:

- **Events** — browse and search public events, pick tickets, apply a promo code or Campaign QR
  token, see the server-computed total, register.
- **My tickets** — orders with ticket QR codes (refreshing at the door), PDF download, cancellation.
- **Organizer** — organizer profile, dashboard, events (create, edit, publish, cancel, duplicate,
  cover image), ticket types, attendees (CSV), orders, staff, campaigns with QR codes, analytics,
  history, event support.
- **Check-in** — for organizers and event admins (SRS §4.8): scan ticket QR codes (digital or
  printed), search attendees, check in manually, undo where allowed, live totals.
- **More** — notifications, support cases, platform admin (users, events, reports, orders,
  campaigns, exports), language, sign-in / sign-out.

Part of BiletFlow:

| Repo | What |
| --- | --- |
| this repo | Mobile app (Expo SDK 58, Expo Router) |
| [ticketflow_backend](https://github.com/Argon0ut/ticketflow_backend) | FastAPI API. Staff contract: `docs/STAFF_API.md`; everything else: its OpenAPI schema |
| [ticketflow_frontend](https://github.com/Argon0ut/ticketflow_frontend) | Website. The reference for every screen's logic; `src/api/schema.d.ts` and `src/i18n/web/` are copied from it |

- Stage plan and status: [`docs/PLAN.md`](docs/PLAN.md)

## Run

```bash
npm install
npx expo start      # scan the terminal QR with the iPhone camera (Expo Go)
```

**Against the backend.** Start `ticketflow_backend` (see its README), then point the app at it.
The phone must reach the Mac on the same Wi-Fi, so use the Mac's LAN address:

```bash
echo "EXPO_PUBLIC_API_URL=http://$(ipconfig getifaddr en0):8010" > .env.local
npx expo start
```

Sign in with the backend's seed accounts (password `password123`): `attendee@biletflow.kz`,
`organizer@biletflow.kz` (organizer, can undo check-ins) or `staff@biletflow.kz` (event admin,
cannot undo). The Check-in tab appears only for organizers and event admins.

**Without a backend.** With no `EXPO_PUBLIC_API_URL` only the check-in flow works, on a built-in
mock with the same accounts and rules. The scanner then shows **demo codes** (valid, already used,
cancelled, refunded, other event, forged, promo QR), so it works in a simulator without a camera.
Every other section says it needs the server.

**Keeping in sync with the website.** After backend or website changes, copy
`ticketflow_frontend/src/api/schema.d.ts` to `src/api/schema.d.ts` and
`ticketflow_frontend/src/i18n/{dictionaries,workspace}.ts` to `src/i18n/web/`.

The camera needs a physical device. For a development build:
`npx eas-cli@latest build --profile development`.

## Checks

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npx jest --no-watchman
```

## Structure

```
src/app/            routes (Expo Router): (tabs)/events, tickets, organizer, checkin, more; auth/*; scan/*
src/api/            platform.ts (= website api), schema.d.ts (from the website), staff types, HTTP client with
                    token refresh, check-in mock, QR helpers
src/auth/           session + secure token storage
src/i18n/           web/ (website strings), checkin.ts (`ci.` keys), areas/ (mobile-only strings)
src/features/       screen parts shared inside one area (organizer, support, admin)
src/hooks/          useLoad (website hook), useApiQuery (focus polling), useDebounced
src/lib/            datetime + label lists (ported from the website)
src/components/     ui.tsx + kit.tsx (mobile versions of the website's building blocks)
```

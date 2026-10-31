# BiletFlow Check-In

The iOS/Android ticket-verification app for BiletFlow **Event Admins** (SRS v0.3 §4.8). Staff sign
in, pick an assigned event, scan ticket QR codes (digital or printed), and see live check-in totals.

Part of BiletFlow:

| Repo | What |
| --- | --- |
| this repo | Event Admin check-in app (Expo SDK 58, Expo Router) |
| [ticketflow_backend](https://github.com/Argon0ut/ticketflow_backend) | FastAPI API. The app's contract: `docs/STAFF_API.md` there |
| [ticketflow_frontend](https://github.com/Argon0ut/ticketflow_frontend) | Attendee and organizer website |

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

Sign in with the backend's seed accounts (password `password123`): `staff@biletflow.kz` (event
admin, cannot undo check-ins) or `organizer@biletflow.kz` (can undo). `attendee@biletflow.kz`
is rejected as not event staff.

**Without a backend.** With no `EXPO_PUBLIC_API_URL` the app uses a built-in mock with the same
accounts and rules. The scanner then shows **demo codes** (valid, already used, cancelled,
refunded, other event, forged, promo QR), so the whole flow works in a simulator without a camera.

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
src/app/        routes (Expo Router)
src/api/        types (= backend STAFF_API.md), HTTP client with token refresh, mock backend, QR helpers
src/auth/       session + secure token storage
src/i18n/       kk / ru / en strings
src/hooks/      data loading with focus polling
src/components/ shared UI
```

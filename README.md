# BiletFlow

The iOS/Android app for BiletFlow. It has two tabs:

- **BiletFlow**: the website ([ticketflow_frontend](https://github.com/Argon0ut/ticketflow_frontend))
  in a WebView, so attendees, organizers and platform admins have every website feature on the phone.
  Ticket PDFs, CSV exports and Campaign QR images open the share sheet (Android also offers "Save to
  phone", which asks for a folder), and "Copy" buttons use the phone's clipboard.
- **Check-in**: the native ticket-verification app for **Event Admins** (SRS v0.3 §4.8). Staff sign
  in, pick an assigned event, scan ticket QR codes (digital or printed), and see live check-in totals.

Part of BiletFlow:

| Repo | What |
| --- | --- |
| this repo | Phone app: the website plus the Event Admin check-in app (Expo SDK 58, Expo Router) |
| [ticketflow_backend](https://github.com/Argon0ut/ticketflow_backend) | FastAPI API. The app's contract: `docs/STAFF_API.md` there |
| [ticketflow_frontend](https://github.com/Argon0ut/ticketflow_frontend) | Attendee and organizer website |

- Stage plan and status: [`docs/PLAN.md`](docs/PLAN.md)

## Run

```bash
npm install
npx expo start      # scan the terminal QR with the iPhone camera (Expo Go)
```

**Against the backend.** Start `ticketflow_backend` and `ticketflow_frontend` (see their READMEs),
then point the app at them. The phone must reach the Mac on the same Wi-Fi, so use the Mac's LAN
address (the website's dev server already listens on the network and proxies `/api` to the backend):

```bash
IP=$(ipconfig getifaddr en0)
printf 'EXPO_PUBLIC_API_URL=http://%s:8010\nEXPO_PUBLIC_WEB_URL=http://%s:3000\n' $IP $IP > .env.local
npx expo start
```

With no `EXPO_PUBLIC_WEB_URL` the BiletFlow tab says the website is not configured; the Check-in
tab still works.

In the Check-in tab, sign in with the backend's seed accounts (password `password123`):
`staff@biletflow.kz` (event admin, cannot undo check-ins) or `organizer@biletflow.kz` (can undo).
`attendee@biletflow.kz` is rejected as not event staff; attendees use the BiletFlow tab.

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
src/app/        routes (Expo Router): index.tsx = website tab, checkin/ = check-in tab
src/web/        website bridge: downloads (share / save to a folder) and clipboard
src/api/        types (= backend STAFF_API.md), HTTP client with token refresh, mock backend, QR helpers
src/auth/       session + secure token storage
src/i18n/       kk / ru / en strings
src/hooks/      data loading with focus polling
src/components/ shared UI
```

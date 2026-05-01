# Deployment Readiness

This project can be moved from local development to a public staging environment, but it is not one-click deployable yet.

## What Is Ready

- Mobile app builds are structured for EAS `development`, `preview`, and `production`.
- The Expo config can now accept `EXPO_PUBLIC_EAS_PROJECT_ID` and publish to EAS Update channels.
- The API can now be containerized with the root-level `Dockerfile.api`.
- The database schema, uploads, Strava integration, chat, realtime, NIL, and admin flows all run against a normal Postgres-backed API.

## Current Blockers

### 1. Expo account and project connection

The local machine is not logged into EAS right now.

You still need:

- `eas login`
- `eas init` or an existing Expo project
- `EXPO_PUBLIC_EAS_PROJECT_ID`

Without that, you cannot publish OTA updates or create cloud builds tied to the right project.

### 2. Public API hosting

The mobile app still points to a local API base URL during development.

For staging or production, you need a public API host that supports:

- Node.js
- WebSockets
- environment variables
- outbound HTTPS
- persistent Postgres connectivity

Recommended fits:

- Railway
- Render
- Fly.io

This API is not a good Vercel target because it uses a long-running Fastify server and realtime sockets.

### 3. Managed Postgres

The current database is local Docker Postgres.

For staging/production, move to a managed Postgres instance and update:

- `DATABASE_URL`

### 4. Public callback URLs

Strava must point to the public API callback, not localhost.

You will need to update:

- `STRAVA_REDIRECT_URI`

Example staging shape:

- `https://api-staging.your-domain.com/auth/strava/callback`

### 5. Mobile environment separation

You need separate values for at least:

- `EXPO_PUBLIC_API_BASE_URL`
- `EXPO_PUBLIC_EAS_PROJECT_ID`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY` or `SUPABASE_ANON_KEY`

### 6. Release assets and compliance

Before store release, you still need:

- app icon and splash assets
- privacy policy
- terms of service
- recruiting/NIL disclosures
- support contact

## Suggested Staging Rollout

1. Provision managed Postgres.
2. Provision a public API host.
3. Set production-like environment variables on the API host.
4. Deploy the API container from `Dockerfile.api`.
5. Point `EXPO_PUBLIC_API_BASE_URL` at the public API.
6. Log into EAS.
7. Create or connect the Expo project and set `EXPO_PUBLIC_EAS_PROJECT_ID`.
8. Build an internal preview app:
   - `eas build --profile preview --platform ios`
   - `eas build --profile preview --platform android`
9. Update Strava callback settings to the public API URL.
10. Run live QA against the hosted API:
   - auth
   - Strava connect/sync
   - assignment upload
   - chat
   - push notifications
   - admin/review flows

## Dev Build Path

This is the clean installed-app path once you want something more stable than Expo Go.

1. Run `eas login`.
2. Create or connect the Expo project with `eas init` if needed.
3. Set `EXPO_PUBLIC_EAS_PROJECT_ID`.
4. Keep `APP_VARIANT` and `EXPO_PUBLIC_APP_VARIANT` aligned with the build profile.
5. For a local preview-style dev client, use:
   - `APP_VARIANT=preview`
   - `EXPO_PUBLIC_APP_VARIANT=preview`
6. Build the installable app:
   - `eas build --profile development --platform ios`
   - `eas build --profile development --platform android`
7. Open Metro for the dev client with:
   - `npm run dev:mobile:client`
8. Install the dev build on the device and connect it to the running Metro session.

Use the `preview` EAS profile when you want a shareable internal build that behaves closer to staging.

## What To Verify After Staging Is Live

- `/setup/readiness` should be green against the hosted API.
- Strava OAuth should complete with the hosted callback.
- Supabase uploads should mint and resolve signed URLs.
- Chat websocket connections should work from mobile networks, not just local LAN.
- Push tokens should register in a dev build with the real EAS project ID.

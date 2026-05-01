# Local Development

## Prerequisites

- Docker Desktop running on Windows
- Node.js and npm installed

## 1. Create local env

Copy `.env.example` to `.env` and fill in the Strava values when ready.
Also copy `apps/mobile/.env.example` to `apps/mobile/.env` for Expo auth.

Minimum local database value:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/runclub?schema=public"
```

## 2. Start Postgres

```bash
docker compose up -d
```

This uses Postgres with the PostGIS extension image so geo queries can be added later without changing the database base image.

## 3. Generate Prisma client and migrate

```bash
npm run db:generate
npm run db:migrate -- --name init
```

## 4. Seed starter data

```bash
npm run build
npm run db:seed
```

## 5. Run the API

```bash
npm --workspace apps/api run start
```

You can now check readiness from the running API at:

```bash
http://127.0.0.1:4000/setup/readiness
```

The mobile Settings panel also shows both API and mobile readiness checks so you can see which env values are still missing.

## 6. Configure Supabase auth

- Create a Supabase project
- Enable Email auth
- Put `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the root `.env`
- Put `APP_MOBILE_REDIRECT_URI` in the root `.env` if you want a different app deep link target than `runclub://strava/callback`
- Put `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `apps/mobile/.env`
- For easier local testing with email/password, disable `Confirm email` in the Supabase Email provider settings

The backend uses the bearer token from the mobile app and calls Supabase `auth.getUser()` to verify the session token.
The Strava OAuth callback lands on the backend at `STRAVA_REDIRECT_URI`, then the backend redirects back into the app using `APP_MOBILE_REDIRECT_URI`.

## 7. Configure the mobile API URL

Put your backend URL in `apps/mobile/.env`:

```bash
EXPO_PUBLIC_API_BASE_URL="http://192.168.1.100:4000"
```

For a physical device, this must be your Windows machine's LAN IP, not `127.0.0.1`.

## 8. Run the mobile app

Expo Go still works for basic UI viewing, but the current OAuth/deep-link flow is better suited to a development build.

```bash
npm --workspace apps/mobile run dev
npm --workspace apps/mobile run dev:client
```

## 9. Build a development client with EAS

Development builds require an Expo account and EAS login.

```bash
npx eas login
npx eas build --profile development --platform android
npx eas build --profile development --platform ios
```

After installing the resulting build on your device or simulator, start Metro with:

```bash
npm run dev:mobile:client
```

For development-build push notifications, also set:

```bash
EXPO_PUBLIC_EAS_PROJECT_ID="your-eas-project-id"
```

## Useful commands

```bash
docker compose down
docker compose logs -f postgres
```

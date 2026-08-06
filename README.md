# Victory Lap // INCOMPLETE- 05/2026 Graduation marked the end of this project

Monorepo for a cross-platform track and cross country platform focused on athlete progression from high school to college and college to pro.

## Workspaces

- `apps/mobile`: Expo React Native client
- `apps/api`: TypeScript API service
- `packages/domain`: shared types and product models
- `packages/providers`: provider adapter layer

## Core product areas

- External vitals ingestion and read-only athlete telemetry
- Coach assignments and athlete upload workflows
- Team hub, meets, and roster management
- Social posting for athletes and coaches
- Recruiting discovery with verified standards for college and pro programs
- Verified coach workflow and verified personal bests
- Team and recruiting chat

## Local development

1. Copy `.env.example` to `.env`
2. Start Postgres: `npm run db:up`
   Docker Desktop must already be running, or you need another local Postgres instance listening on `localhost:5432`.
   The checked-in local defaults use a `victorylap` database name.
3. Generate Prisma client: `npm run db:generate`
4. Run migrations: `npm run db:migrate -- --name init`
5. Build and seed: `npm run build` and `npm run db:seed`

Supabase email/password auth still requires a valid project URL and publishable key in `.env`.
Private assignment uploads now also require `SUPABASE_SERVICE_ROLE_KEY` plus `SUPABASE_ASSIGNMENT_UPLOADS_BUCKET` so the API can mint signed upload/download URLs.
The API now returns explicit `401`, `403`, `404`, `429`, and `503` responses for auth, permission, rate-limit, and storage failures instead of collapsing those cases into generic server errors.

## Mobile run modes

- Expo Go: `npm run dev:mobile:go`
- Dev build client: `npm run dev:mobile:client`
- Preview in Expo Go: `npm run dev:mobile:preview`
- Showcase in Expo Go: `npm run dev:mobile:showcase`
- API: `npm run dev:api`

The chat, recruiting, and profile workflows added recently use existing Expo-safe APIs only, so they work in both Expo Go and dev builds.
The dedicated preview/showcase Expo Go commands set the app variant and point the mobile client at the local API on `http://192.168.1.71:4000`, so they are the easiest way to demo those shells on a phone over local Wi-Fi.

Expo Go remains the easiest live test surface: scan a QR or use a tunnel and load the current project directly. It is separate from installed app variants.

Installed build variants are now split so they can coexist:

- `development` profile -> `Victory Lap Dev`
- `preview` profile -> `Victory Lap Preview`
- `showcase` profile -> `Victory Lap Showcase`
- `production` profile -> `Victory Lap`

That gives you one lane for local Expo Go testing, one installed preview app for staging/internal review, one installed showcase app for public demos/screen recordings, and one production app for release.

For a more stable installed demo or test app, use the EAS build profiles instead of Expo Go.

## Assignment flow validation

- API/unit coverage: `npm run test:api`
- Live cross-session assignment validation: `npm run test:live:assignments`

The live assignment validator runs a real end-to-end check against the running API and realtime socket layer. It creates a temporary coach user and athlete user, creates a club, assigns work, submits from the athlete side, reviews from the coach side, asserts realtime invalidation in both directions, and then cleans up the temporary records.

## Program catalog

The `Programs` database now supports source-aware catalog imports instead of relying only on static seed data.

- Canonical dedupe uses school name, level, division, and state
- Imported records store source metadata and last import timestamps
- Search/filter requests now run through the API instead of filtering the full catalog only on-device

To import a catalog file or remote JSON feed:

- Local file: `npm run db:import:programs -- ./apps/api/src/data/program-catalog.sample.json`
- Remote JSON URL: `npm run db:import:programs -- https://example.com/program-catalog.json`

For official public athletics pages:

- Pepperdine preset: `npm run db:import:public-program -- pepperdine-track-xc`
- Gonzaga preset: `npm run db:import:public-program -- gonzaga-track-xc`
- USF preset: `npm run db:import:public-program -- usf-track-xc`
- LMU preset: `npm run db:import:public-program -- lmu-track-xc`
- Saint Mary's preset: `npm run db:import:public-program -- smc-track-xc`
- Portland preset: `npm run db:import:public-program -- portland-track-xc`
- USD preset: `npm run db:import:public-program -- usd-track-xc`
- Pacific preset: `npm run db:import:public-program -- pacific-track-xc`
- Generic Sidearm XC/track config: `npm run db:import:public-program -- ./apps/api/src/data/sidearm-track-xc.sample.json`
- Pepperdine public results preset: `npm run db:import:public-results -- pepperdine-tfrrs`
- Gonzaga public results preset: `npm run db:import:public-results -- gonzaga-tfrrs`
- USF public results preset: `npm run db:import:public-results -- usf-tfrrs`
- LMU public results preset: `npm run db:import:public-results -- lmu-tfrrs`
- Saint Mary's public results preset: `npm run db:import:public-results -- smc-tfrrs`
- Portland public results preset: `npm run db:import:public-results -- portland-tfrrs`
- USD public results preset: `npm run db:import:public-results -- usd-tfrrs`
- Seattle public results preset: `npm run db:import:public-results -- seattle-tfrrs`
- Santa Clara public results preset: `npm run db:import:public-results -- santa-clara-tfrrs`
- Generic TFRRS config: `npm run db:import:public-results -- ./apps/api/src/data/tfrrs-results.sample.json`
- Manual member merge: `npm run db:merge:program-members -- <targetMemberId> <sourceMemberId>`
- Upload storage cleanup dry-run: `npm run storage:cleanup:uploads`
- Upload storage cleanup apply: `npm run storage:cleanup:uploads -- --apply`

The sample import payload is in `apps/api/src/data/program-catalog.sample.json`.
The generic Sidearm config sample is in `apps/api/src/data/sidearm-track-xc.sample.json`.
The generic TFRRS config sample is in `apps/api/src/data/tfrrs-results.sample.json`.
The first-pass WCC registries are in `apps/api/src/data/public-program-registry.wcc-first-pass.json` and `apps/api/src/data/public-program-registry.wcc-expanded.json`.
The importer merges on external source ID first, then on canonical key, so a public roster import and a later verified coach-managed page can converge on the same program record.
Public-results imports attach provenance to each roster mark, prefer official results over older imported marks in the app, and refresh estimated roster bands from current public performances.
Program members now keep aliases and external source identities so roster imports, results imports, and manual merges can reconcile into one canonical athlete profile per program.

For the first-pass national school directory, you can generate NCAA division-based track/XC catalog files from the official NCAA sports sponsorship workbook:

- Build directory files: `npm run db:build:ncaa-directory`
- Enrich school identity fields from College Scorecard: `npm run db:enrich:ncaa-directory`
- Build conference-based contact/entry-band batch files: `npm run db:build:program-enrichment-batches`
- Build priority-ranked enrichment files from the live NCAA catalog: `npm run db:build:program-enrichment-priority`
- Import all NCAA directory records: `npm run db:import:programs -- ./apps/api/src/data/program-directory/ncaa-track-xc-all.json`
- Import the identity-enriched NCAA directory: `npm run db:import:programs -- ./apps/api/src/data/program-directory/ncaa-track-xc-all.enriched.json`
- Import a single division:
  - `npm run db:import:programs -- ./apps/api/src/data/program-directory/ncaa-d1-track-xc.json`
  - `npm run db:import:programs -- ./apps/api/src/data/program-directory/ncaa-d2-track-xc.json`
  - `npm run db:import:programs -- ./apps/api/src/data/program-directory/ncaa-d3-track-xc.json`

These generated files are backend catalog inputs, not bundled mobile data. They currently establish school identity, division, conference, and sponsorship coverage. Contact points and entry bands are tracked as a later enrichment pass, with a generated queue in `apps/api/src/data/program-directory/ncaa-track-xc-enrichment-queue.csv`.
The College Scorecard enrichment step produces:

- `ncaa-track-xc-all.enriched.json`
- division-specific `*.enriched.json` files
- `ncaa-track-xc-scorecard-summary.json`
- `ncaa-track-xc-contact-entry-band-queue.csv`

That second queue is the working list for admissions/coach contacts and entry-band completion before deeper roster/result enrichment.
You can then layer manual contact and entry-band patches onto existing database records with:

- `npm run db:apply:program-enrichment -- ./apps/api/src/data/program-enrichment.sample.json`
- `npm run db:apply:program-enrichment -- ./apps/api/src/data/program-enrichment-batches/ncaa_d1/atlantic-coast-conference.csv`

That patch flow is designed for staged enrichment batches after the NCAA identity import, without rebuilding the full catalog each time.
The batch builder generates one CSV per division/conference under `apps/api/src/data/program-enrichment-batches/`, plus `conference-summary.json` so you can work through NCAA coverage conference by conference.
The priority report generates one CSV per division/conference under `apps/api/src/data/program-enrichment-priority/`, plus `conference-priority-summary.json`, sorted by missing direct contacts, missing entry bands, and overall program completeness.
The importer now processes catalog entries one program at a time and prints the exact failing school/source identifier if any record collides or fails validation, which is useful when importing large national datasets.
In the app, `Programs` now distinguishes between `Verified by program`, `Estimated from official results`, `Directory + school profile`, and `NCAA directory only`, and each card now exposes a completeness score plus missing-data signals so athletes can see how complete each record is before diving into details.

## Deployment

- Mobile cloud builds are configured through `eas.json` profiles: `development`, `preview`, `showcase`, and `production`
- The mobile Expo config now reads `EXPO_PUBLIC_EAS_PROJECT_ID` for EAS Update/project wiring
- The API can be containerized with `Dockerfile.api`
- See `docs/deployment-readiness.md` for the full staging and release checklist
- See `docs/release-coding-checklist.md` for the coding-only release checklist and current status
- Run `npm run check:release:coding` to validate the current code-owned release checks in one pass

## Review and admin keys

- `ATHLETE_SYNC_API_KEY`: protects external vitals ingestion
- `ADMIN_REVIEW_API_KEY`: fallback secret for support/admin review sessions
- `EXPO_PUBLIC_EAS_PROJECT_ID`: required for Expo push token registration in development builds

Admin access can now come from either:
- a logged-in user account with `isAdmin = true`
- `ADMIN_REVIEW_API_KEY` for support/backoffice sessions

No seeded user is marked admin by default. The first admin still needs to be set directly in Postgres. After that, admins can promote or demote other accounts from the in-app Admin workspace.

Admin actions now write to an audit feed in the Admin workspace, including role changes, coach/NIL verification review, verified NIL publishing, and moderation decisions. The feed supports filter-driven review plus CSV export of the current slice.

## Notification behavior

- Development build: registers Expo push tokens and can receive remote push notifications
- Expo Go: falls back to local notification previews and in-app unread state, because remote Expo push registration is not available there

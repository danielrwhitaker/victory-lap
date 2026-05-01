# Release Coding Checklist

This checklist is intentionally scoped to repo work only.

- `[done]` means the code path exists and is currently wired.
- `[partial]` means the code path exists but still needs hardening, persistence, or broader coverage.
- `[todo]` means it is still missing in the codebase.
- `[ops]` means the next blocker is external to the repo and should not block coding work right now.

## Core App Shell

- `[done]` variant-aware app shell for `preview`, `showcase`, `sample`, and `production`
- `[done]` athlete and coach bottom-nav layouts
- `[done]` top-left extras menu and runtime Dev Options in non-production modes
- `[partial]` role-switch persistence and cross-mode sanity testing
- `[todo]` final production copy sweep across all primary screens

## Authentication And Accounts

- `[done]` Supabase email/password auth wiring
- `[done]` account loading and profile editing
- `[partial]` production-grade session rules and abuse/rate-limit hardening
- `[todo]` forgotten-password and account-recovery UX verification pass

## Team Hub And Coach Workspace

- `[done]` API-backed clubs, events, RSVPs, members, and coach workspace persistence
- `[done]` preview-local coach claim/publish flows for recruiting programs
- `[done]` recruiting-program-to-club bridge for claimed teams and roster members
- `[partial]` broader end-to-end verification of coach groups, invites, subgroup membership, and mass assignments
- `[done]` automated tests around coach assignment targeting and multi-group membership

## Assignments

- `[done]` athlete assignment feed, upload flow, and Strava-linked training assignment model
- `[done]` coach assignment creation with team/group/athlete targeting
- `[partial]` coach completion views and edge-case QA for mixed training vs upload assignments
- `[todo]` assignment API tests for completion, file/media uploads, and training-activity linkage

## Chat And Social

- `[done]` conversation list, dedicated thread screen, attachments, and recruiting/team conversation entrypoints
- `[done]` social posting, likes, comments, saves, reposts, and owned-post removal
- `[partial]` moderation, deletion/report edge cases, and attachment QA coverage
- `[partial]` automated tests for chat attachments, post deletion, and unread/read state flows

## Programs / Next Level

- `[done]` API-backed program catalog, compare metrics, watchlist filters, and detail pages
- `[done]` NCAA directory generation, Scorecard enrichment, and conference enrichment workflow
- `[done]` public roster/results import foundation plus reconciliation tools
- `[partial]` national coverage depth, especially beyond current WCC/ACC progress and selected public-source imports
- `[todo]` compare-mode polish and deeper athlete fit logic

## Strava And External Providers

- `[done]` Strava OAuth, token refresh, callback handling, and activity sync
- `[partial]` broader live QA across reconnect, denied scopes, expired refreshes, and assignment-training edge cases
- `[partial]` automated tests around Strava callback/sync service behavior
  Token refresh, delete-webhook handling, callback denied-access, and denied-scope cases are covered; reconnect/live refresh edge cases still need coverage.

## Storage / Uploads

- `[done]` signed-upload flow for assignments and chat attachments
- `[done]` file, image, and video picking in mobile
- `[done]` automated coverage for signed-upload preparation and storage-reference verification paths
- `[done]` automated coverage for persisted upload-state transitions after assignment submission and chat message creation
- `[partial]` storage validation and retention rules
- `[done]` unreferenced upload cleanup job for Supabase storage

## NIL

- `[done]` preview/sample NIL workflow and deal lifecycle surfaces
- `[done]` release/showcase gating so NIL is hidden from release presentation
- `[partial]` compliance engine and institution/state policy layer
- `[todo]` production-ready NIL compliance rules

## Admin / Moderation

- `[done]` admin workspace, verification review, moderation review, audit feed, and program-member reconciliation
- `[partial]` moderation depth, escalation tooling, and audit export QA
  Duplicate open reports and self-reporting are blocked; broader action tooling is still missing.
- `[todo]` more automated tests around admin review actions and reconciliation merges

## Mobile Release Hardening

- `[done]` Expo config variants and EAS profile split
- `[done]` local helper scripts for `preview`, `showcase`, and `sample`
- `[done]` Expo/React Native patch-version alignment for the current SDK baseline
- `[done]` code-side release-check command covering build, API tests, and Expo config validation
- `[partial]` installed-build verification and device-specific release QA
- `[todo]` crash-reporting and analytics hooks
- `[todo]` final push notification registration testing in installed builds

## API / Backend Hardening

- `[done]` Fastify API, realtime service, Prisma schema, seed, and import scripts
- `[done]` explicit HTTP error handling for common auth/storage/rate-limit paths
- `[done]` core rate-limit service coverage and content-report abuse guards
- `[partial]` test coverage breadth and service-level validation around newer product areas
- `[done]` production-only audit is clean (`npm audit --omit=dev`)
- `[todo]` request throttling and more explicit abuse protections on user-generated content surfaces

## Data Catalog Expansion

- `[done]` NCAA D1/D2/D3 directory generation and Postgres import path
- `[done]` enrichment batch generation and priority reporting
- `[partial]` contact and entry-band enrichment conference by conference
- `[partial]` roster/results imports for a limited set of schools and conferences
- `[todo]` broader NCAA coverage, then NAIA/NJCAA coverage, and more source adapters

## Store / Distribution Code Work

- `[done]` build variants and store-capable Expo config structure
- `[done]` stable release-check automation inside the repo
- `[ops]` Apple Developer / TestFlight enrollment and App Store Connect setup
- `[ops]` stable public API hosting for non-local device builds

## Current Best Next Coding Moves

1. Add the next layer of API coverage:
2. Keep expanding the programs database:
   - finish ACC contact completion
   - continue ACC roster/results imports
   - move to the next priority conference after ACC
3. Add backend hardening for public-facing release:
   - request throttling
   - moderation-abuse safeguards
   - clearer service-level failure coverage

## How To Re-Check Coding Readiness

Run:

```powershell
cd "C:\Users\drobe\OneDrive\Documents\New project\track-xc-platform"
npm run check:release:coding
```

That command should stay focused on code-owned validation only:
- workspace builds
- API tests
- Expo config generation for preview/showcase/production
- production dependency audit cleanliness

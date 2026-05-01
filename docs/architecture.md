# Architecture Notes

## System design

The codebase is structured as a product platform instead of a single client application:

- mobile app for runner and club workflows
- API for auth, sync orchestration, club/event management, and discovery
- shared domain package for canonical types
- provider package for external fitness integrations

## Why provider adapters exist

Strava, Garmin, and COROS do not expose equivalent integration models. Keeping each provider behind a stable adapter interface avoids pushing provider-specific behavior into club or activity features.

## Canonical ingestion flow

1. User links a provider account.
2. OAuth tokens are stored securely.
3. Activity sync jobs pull provider records.
4. Raw payloads are normalized into canonical activity objects.
5. Club discovery and profile logic read canonical data only.

## Required production additions

- Postgres + PostGIS
- encrypted token storage
- queue worker for sync jobs and retries
- webhook handlers for providers that support push updates
- auth provider integration
- object storage for raw files and payload archives

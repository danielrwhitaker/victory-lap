# Schema Outline

## Core tables

### users

- `id`
- `email`
- `display_name`
- `home_city`
- `home_latitude`
- `home_longitude`
- `experience_level`

### connected_accounts

- `id`
- `user_id`
- `provider`
- `provider_athlete_id`
- `access_token_encrypted`
- `refresh_token_encrypted`
- `expires_at`
- `sync_status`
- `last_synced_at`

### activities

- `id`
- `user_id`
- `provider`
- `provider_activity_id`
- `title`
- `started_at`
- `distance_meters`
- `moving_time_seconds`
- `elapsed_time_seconds`
- `elevation_gain_meters`
- `average_heart_rate`
- `average_pace_seconds_per_km`
- `sport_type`
- `visibility`
- `source_payload_json`

### clubs

- `id`
- `name`
- `description`
- `city`
- `location_geography`
- `skill_band`
- `pace_min`
- `pace_max`
- `weekly_mileage_min`
- `weekly_mileage_max`
- `visibility`

### events

- `id`
- `club_id`
- `title`
- `scheduled_at`
- `distance_km`
- `surface`
- `capacity`

## Important indexes

- unique index on `activities(provider, provider_activity_id, user_id)`
- geospatial index on `clubs.location_geography`
- index on `connected_accounts(user_id, provider)`

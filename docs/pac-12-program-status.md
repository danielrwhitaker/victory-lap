# Pac-12 Program Status

Status date: 2026-04-21

This pass adds the two current Pac-12 carryover schools, Oregon State and Washington State, to the backend-backed official roster/results pipeline. As of April 21, 2026, the Pac-12 still exists under its current two-school operating window, with the rebuilt conference officially launching on July 1, 2026. These two schools also carry sport-specific affiliate arrangements in the current cycle, especially around cross country and other Olympic sports, so the current single `conference` field should be read as the combined program umbrella label rather than a sport-by-sport affiliation map.

## Current imported Pac-12 programs

| School | Source | Roster Size | Current Count | Results-Only Tail | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Oregon State University | `official_sidearm` + TFRRS | 30 | 30 | 0 | Clean in the current women-only public-source scope. Cross country has recent WCC affiliate competition, while track/field competition still sits under the current Pac-12 umbrella and related affiliate structure. |
| Washington State University | `official_sidearm` + TFRRS | 76 | 76 | 0 | Clean. Cross country has recent WCC affiliate competition, while track/field still operates under the current Pac-12 umbrella for the 2025-26 cycle. |

## Current conference read

- Imported Pac-12 schools in the official roster/results path: `2`
- Imported Pac-12 schools with zero current results-only tail: `2`
- Remaining directory-only Pac-12 records: `0`

## Remaining Pac-12 work

The real current Pac-12 school set is complete for this pass.

The remaining work is model polish, not source coverage:

- if we want exact sport-by-sport conference display, add separate affiliation fields for cross country, indoor track, and outdoor track
- otherwise keep using the current single `conference` field as the combined program umbrella

## Best next moves

1. Move to the next untouched conference instead of spending more time on Pac-12.
2. If conference fidelity matters at the sport level, extend the schema instead of overloading one `conference` string.
3. Keep the same importer pattern: official roster pages first, then TFRRS, then direct coach/admissions coverage.

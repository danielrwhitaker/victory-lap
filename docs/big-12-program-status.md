# Big 12 Program Status

Status date: 2026-04-13

This pass completed the real Big 12 conference set in the backend-backed official roster/results path. The main parser blocker was TCU: its roster pages are client-driven, so the Sidearm importer now falls back to the live `/api/v2/sports` and `/api/v2/rosters/:id` endpoints when server-rendered roster members are absent. Cincinnati and West Virginia were then added through the same official roster/results pipeline, and every imported Big 12 school now lands with zero current results-only tail.

## Current imported Big 12 programs

| School | Source | Roster Size | Current Count | Results-Only Tail | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Arizona State University | `official_sidearm` + TFRRS | 25 | 25 | 0 | Clean. Coach and admissions contacts are both present. |
| Baylor University | `official_sidearm` + TFRRS | 31 | 31 | 0 | Clean. Direct coach email is present. Admissions URL is stored, but no public admissions email is currently captured. |
| Brigham Young University | `official_sidearm` + TFRRS | 35 | 35 | 0 | Clean. Direct coach email is present. Admissions URL is stored, but no public admissions email is currently captured. |
| Iowa State University | `official_sidearm` + TFRRS | 47 | 47 | 0 | Clean. Coach and admissions contacts are both present. |
| Kansas State University | `official_sidearm` + TFRRS | 105 | 105 | 0 | Clean. Coach and admissions contacts are both present. |
| Oklahoma State University | `official_sidearm` + TFRRS | 68 | 68 | 0 | Clean after switching to the real women's roster route. Direct coach email is present. Admissions URL is stored, but no public admissions email is currently captured. |
| Texas Christian University | `official_sidearm` + TFRRS | 31 | 31 | 0 | Clean. Client-driven roster pages now import through Sidearm's live roster API fallback. Coach and admissions contacts are both present. |
| Texas Tech University | `official_sidearm` + TFRRS | 37 | 37 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Arizona | `official_sidearm` + TFRRS | 20 | 20 | 0 | Clean. Direct coach email is present. Admissions URL is stored, but no public admissions email is currently captured. |
| University of Central Florida | `official_sidearm` + TFRRS | 17 | 17 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Cincinnati | `official_sidearm` + TFRRS | 32 | 32 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Colorado Boulder | `official_sidearm` + TFRRS | 52 | 52 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Houston | `official_sidearm` + TFRRS | 39 | 39 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Kansas | `official_sidearm` + TFRRS | 95 | 95 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Utah | `official_sidearm` + TFRRS | 20 | 20 | 0 | Clean. Coach and admissions contacts are both present. |
| West Virginia University | `official_sidearm` + TFRRS | 21 | 21 | 0 | Clean. Coach and admissions contacts are both present. |

## Current conference read

- Imported Big 12 schools in the official roster/results path: `16`
- Imported Big 12 schools with zero current results-only tail: `16`
- Remaining directory-only Big 12 records: `2`

## Remaining Big 12 work

The only remaining directory rows are weaker NCAA directory duplicates for schools that already have stronger official records:

- Arizona State University (`Unknown` state NCAA directory row)
- Oklahoma State University (`Unknown` state NCAA directory row)

## Best next moves

1. Remove or suppress the stale NCAA duplicate rows if they start surfacing in athlete-facing discovery.
2. Keep the client-driven Sidearm API fallback in place for future schools that render empty roster shells server-side.
3. Move to the next conference instead of spending more time on Big 12 cleanup.

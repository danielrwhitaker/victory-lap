# Big East Program Status

Status date: 2026-04-14

This pass completes the real Big East school set in the backend-backed official roster/results pipeline. Butler, Creighton, DePaul, Georgetown, Marquette, Providence, Seton Hall, St. John's, UConn, Villanova, and Xavier are now imported through the same Sidearm + TFRRS flow used for the ACC, Big Ten, Big 12, and SEC, and all eleven currently land at zero current results-only tail.

## Current imported Big East programs

| School | Source | Roster Size | Current Count | Results-Only Tail | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Butler University | `official_sidearm` + TFRRS | 61 | 61 | 0 | Clean. Coach and admissions contacts are both present. |
| Creighton University | `official_sidearm` + TFRRS | 53 | 53 | 0 | Clean. Coach and admissions contacts are both present. |
| DePaul University | `official_sidearm` + TFRRS | 45 | 45 | 0 | Clean. Coach and admissions contacts are both present. |
| Georgetown University | `official_sidearm` + TFRRS | 70 | 70 | 0 | Clean. Coach and admissions contacts are both present. |
| Marquette University | `official_sidearm` + TFRRS | 43 | 43 | 0 | Clean. Coach and admissions contacts are both present. |
| Providence College | `official_sidearm` + TFRRS | 56 | 56 | 0 | Clean. Coach and admissions contacts are both present. |
| Seton Hall University | `official_sidearm` + TFRRS | 31 | 31 | 0 | Clean. Direct coach contact is present. Admissions URL is stored, but no public admissions email was captured from the page. |
| St. John's University (New York) | `official_sidearm` + TFRRS | 14 | 14 | 0 | Clean in the current women-only public-source scope. Coach and admissions contacts are both present. |
| University of Connecticut | `official_sidearm` + TFRRS | 85 | 85 | 0 | Clean. Coach and admissions contacts are both present. |
| Villanova University | `official_sidearm` + TFRRS | 60 | 60 | 0 | Clean. Coach and admissions contacts are both present. |
| Xavier University | `official_sidearm` + TFRRS | 69 | 69 | 0 | Clean. Coach and admissions contacts are both present. |

## Current conference read

- Imported Big East schools in the official roster/results path: `11`
- Imported Big East schools with zero current results-only tail: `11`
- Remaining directory-only Big East records: `0`

## Remaining Big East work

All real Big East schools are now in the stronger official roster/results path for this pass.

## Best next moves

1. Leave Big East coverage here and move to the next untouched conference.
2. If metadata polish matters, tighten Seton Hall admissions contact data beyond the current admissions URL.
3. Keep using the same pattern: official roster pages first, then TFRRS, then direct coach/admissions coverage.

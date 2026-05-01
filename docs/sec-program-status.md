# SEC Program Status

Status date: 2026-04-14

This pass completes the real SEC school set in the backend-backed roster/results pipeline. Missouri, Oklahoma, and Vanderbilt are now imported alongside the earlier SEC schools, and the live conference state is fully zero-tail for the current official-sidearm programs. The remaining SEC cleanup is now duplicate NCAA directory rows, not missing real schools.

## Current imported SEC programs

| School | Source | Roster Size | Current Count | Results-Only Tail | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Auburn University | `official_sidearm` + TFRRS | 33 | 33 | 0 | Clean. Combined roster page now filters to running-only members. Coach and admissions emails are both present. |
| Louisiana State University | `official_sidearm` + TFRRS | 23 | 23 | 0 | Clean. Uses the generic roster-table parser for LSU's WMT roster pages. Coach and admissions emails are both present. |
| Mississippi State University | `official_sidearm` + TFRRS | 16 | 16 | 0 | Clean. Mississippi State-specific TFRRS identifiers are corrected, and roster section headers are filtered out. Coach and admissions emails are both present. |
| Texas A&M University | `official_sidearm` + TFRRS | 46 | 46 | 0 | Clean. Direct coach email is present. Admissions URL is stored, but no public admissions email is currently captured. |
| The University of Alabama | `official_sidearm` + TFRRS | 6 | 6 | 0 | Clean to the current public-source ceiling. Direct coach contact is present. Admissions URL is stored. |
| The University of Texas at Austin | `official_sidearm` + TFRRS | 23 | 23 | 0 | Clean. Coach and admissions emails are both present. |
| University of Arkansas | `official_sidearm` + TFRRS | 84 | 84 | 0 | Clean. Coach and admissions emails are both present. |
| University of Florida | `official_sidearm` + TFRRS | 33 | 33 | 0 | Clean. Direct coach email is present. Admissions URL is stored, but no public admissions email is currently captured. |
| University of Georgia | `official_sidearm` + TFRRS | 30 | 30 | 0 | Clean. Coach and admissions emails are both present. |
| University of Kentucky | `official_sidearm` + TFRRS | 26 | 26 | 0 | Clean. Coach and admissions emails are both present. |
| University of Mississippi | `official_sidearm` + TFRRS | 60 | 60 | 0 | Clean. Coach and admissions emails are both present. |
| University of Missouri | `official_sidearm` + TFRRS | 57 | 57 | 0 | Clean. Coach and admissions emails are both present. |
| University of Oklahoma | `official_sidearm` + TFRRS | 51 | 51 | 0 | Clean. Coach and admissions emails are both present. |
| University of South Carolina | `official_sidearm` + TFRRS | 27 | 27 | 0 | Clean. Coach and admissions emails are both present. |
| University of Tennessee, Knoxville | `official_sidearm` + TFRRS | 22 | 22 | 0 | Clean. Direct coach contact is present. Admissions URL is stored. |
| Vanderbilt University | `official_sidearm` + TFRRS | 23 | 23 | 0 | Clean. Coach and admissions emails are both present. The legacy row id still contains `unknown`, but the live state and canonical key are now `TN`. |

## Current conference read

- Imported SEC schools in the official roster/results path: `16`
- Imported SEC schools with zero current results-only tail: `16`
- Remaining directory-only SEC rows: `8`

## Remaining SEC work

All real SEC schools are now in the stronger official roster/results path for this pass.

The remaining SEC cleanup is duplicate NCAA directory rows for already-imported schools:

- Louisiana State University (`Unknown` state NCAA row)
- Texas A&M University, College Station
- University of Alabama
- University of Arkansas, Fayetteville
- University of Missouri, Columbia
- University of Oklahoma
- University of South Carolina, Columbia
- University of Texas at Austin

## Best next moves

1. Suppress or remove the stale NCAA duplicate rows if they begin surfacing in athlete-facing discovery.
2. Continue the same official roster/results expansion in the next conference.
3. Keep the Sidearm API fallback, roster-table header filtering, and TFRRS team-page skip logic in place for future importer work.

# Big Ten Program Status

Status date: 2026-04-13

This pass completes the current Big Ten conference coverage in the backend-backed official roster/results path used for the ACC and WCC. The conference now includes the earlier West Coast additions plus Illinois, Minnesota, Indiana, Michigan State, Nebraska, Northwestern, Purdue, Rutgers, Iowa, Maryland, and Penn State.

## Current imported Big Ten programs

| School | Source | Roster Size | Current Count | Results-Only Tail | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Indiana University, Bloomington | `official_sidearm` + TFRRS | 41 | 41 | 0 | Clean. Coach and admissions contacts are both present. Current public TFRRS coverage is track-driven, but it reconciles cleanly. |
| Michigan State University | `official_sidearm` + TFRRS | 61 | 61 | 0 | Clean. Coach and admissions contacts are both present. |
| Northwestern University | `official_sidearm` + TFRRS | 29 | 29 | 0 | Clean. Current public source footprint is women-only, and the import is scoped accordingly. Coach and admissions contacts are both present. |
| Pennsylvania State University | `official_sidearm` + TFRRS | 54 | 54 | 0 | Clean. Coach and admissions contacts are both present from official sources. |
| Purdue University | `official_sidearm` + TFRRS | 33 | 33 | 0 | Clean. Coach and admissions contacts are both present. |
| Rutgers, The State University of New Jersey, New Brunswick | `official_sidearm` + TFRRS | 49 | 49 | 0 | Clean. Coach contact is direct; admissions URL is correct, but the current admissions email was captured from Rutgers’ broader admissions page and can be tightened later. |
| The Ohio State University | `official_sidearm` + TFRRS | 30 | 30 | 0 | Clean. Coach and admissions contacts are both present. |
| University of California, Los Angeles | `official_sidearm` + TFRRS | 37 | 37 | 0 | Clean after alias reconciliation. Coach and admissions contacts are both present. |
| University of Illinois Urbana-Champaign | `official_sidearm` + TFRRS | 19 | 19 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Iowa | `official_sidearm` + TFRRS | 27 | 27 | 0 | Clean. Uses the official track roster plus the official track and field contact directory for coach metadata. |
| University of Maryland, College Park | `official_sidearm` + TFRRS | 26 | 26 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Michigan | `official_sidearm` + TFRRS | 50 | 50 | 0 | Clean. Admissions URL is stored, but no public admissions email was captured from the page. |
| University of Minnesota, Twin Cities | `official_sidearm` + TFRRS | 52 | 52 | 0 | Clean. Admissions URL is stored, but no public admissions email was captured from the page. |
| University of Nebraska-Lincoln | `official_sidearm` + TFRRS | 31 | 31 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Oregon | `official_sidearm` + TFRRS | 63 | 63 | 0 | Clean. Coach and admissions coverage are both present. |
| University of Southern California | `official_sidearm` + TFRRS | 24 | 24 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Washington | `official_sidearm` + TFRRS | 38 | 38 | 0 | Clean. Direct coach email is present. Admissions URL is stored, but no public admissions email was captured from the page. |
| University of Wisconsin-Madison | `official_sidearm` + TFRRS | 42 | 42 | 0 | Clean. Admissions email is present. Coach email still comes from the broader public staff parser and can be tightened later. |

## Current conference read

- Imported Big Ten schools in the official roster/results path: `18`
- Imported Big Ten schools with zero current results-only tail: `18`
- Remaining imported-school cleanup target count: `0`

## Remaining Big Ten work

There are no remaining Big Ten directory-only schools in this pass. The remaining work is metadata polish, not roster/results coverage:

- tighten Wisconsin coach metadata so the distance/XC contact is narrower than the current broad athletics staff email
- tighten Rutgers admissions email so it reflects the New Brunswick undergraduate contact instead of the broader Rutgers admissions page
- add direct admissions emails for Michigan, Minnesota, and Washington if official public pages expose them later

## Best next moves

1. Leave Big Ten coverage here and move to the next conference.
2. If metadata polish matters more than conference breadth, tighten Wisconsin and Rutgers first.
3. Keep using the same pattern for future conferences: official roster pages first, then TFRRS, then direct coach/admissions coverage.

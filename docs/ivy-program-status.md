# Ivy Program Status

Status date: 2026-04-14

This pass completes the real Ivy League school set in the backend-backed official roster/results pipeline. Brown, Columbia, Cornell, Dartmouth, Harvard, Penn, Princeton, and Yale are now imported through the same Sidearm + TFRRS flow used for the ACC, Big Ten, Big 12, SEC, Big East, Atlantic 10, and American passes, and all eight currently land at zero current results-only tail.

## Current imported Ivy programs

| School | Source | Roster Size | Current Count | Results-Only Tail | Notes |
| --- | --- | ---: | ---: | ---: | --- |
| Brown University | `official_sidearm` + TFRRS | 66 | 66 | 0 | Clean. Coach and admissions contacts are both present. |
| Columbia University | `official_sidearm` + TFRRS | 68 | 68 | 0 | Clean. Coach and admissions contacts are both present. |
| Cornell University | `official_sidearm` + TFRRS | 118 | 118 | 0 | Clean. Coach and admissions contacts are both present. |
| Dartmouth College | `official_sidearm` + TFRRS | 55 | 55 | 0 | Clean. Coach and admissions contacts are both present. |
| Harvard University | `official_sidearm` + TFRRS | 38 | 38 | 0 | Clean. Admissions URL and direct coach contact are present. |
| Princeton University | `official_sidearm` + TFRRS | 84 | 84 | 0 | Clean. Coach and admissions contacts are both present. |
| University of Pennsylvania | `official_sidearm` + TFRRS | 44 | 44 | 0 | Clean. Coach and admissions contacts are both present. |
| Yale University | `official_sidearm` + TFRRS | 106 | 106 | 0 | Clean. Coach and admissions contacts are both present. |

## Current conference read

- Imported Ivy schools in the official roster/results path: `8`
- Imported Ivy schools with zero current results-only tail: `8`
- Remaining directory-only Ivy records: `0`

## Remaining Ivy work

All real Ivy League schools are now in the stronger official roster/results path for this pass.

## Best next moves

1. Leave Ivy coverage here and move to the next untouched conference.
2. If metadata polish matters, add a direct Harvard admissions email if a durable public source appears.
3. Keep the same order of operations: official roster pages first, then TFRRS, then direct coach/admissions coverage.

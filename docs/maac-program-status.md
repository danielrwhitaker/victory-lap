# MAAC Program Status

Updated: 2026-04-21

Official roster/results coverage in this pass:

- Fairfield University: `31/31`, tail `0`
- Iona University: `61/61`, tail `8`
- Manhattan University: `22/22`, tail `3`
- Marist College: `57/57`, tail `2`
- Quinnipiac University: `39/39`, tail `1`
- Rider University: `42/42`, tail `0`
- Sacred Heart University: `98/98`, tail `2`

Conference summary:

- Imported MAAC schools: `7`
- Zero-tail imported schools: `2`
- Remaining directory-only real schools:
  - Canisius University
  - Merrimack College
  - Mount St. Mary's University
  - Niagara University
  - Saint Peter's University
  - Siena University

Notes:

- This is no longer just the first MAAC batch. The conference now has `7` real schools in the official Sidearm + TFRRS path.
- Rider and Fairfield are fully clean in the current official path.
- Quinnipiac needed one more alias pass during this run to collapse ordinary roster/result duplicates; the remaining tail is now down to `1`.
- Marist initially missed the target-program lookup on the first results run, but the rerun attached cleanly and left a small tail instead of a broken program row.
- Iona is sourced from stable official track roster pages because the public cross-country roster pages were flaky from the terminal in this pass.
- Canisius is still deferred because its official athletics pages were not stable enough from this shell to wire confidently without risking a weak import.

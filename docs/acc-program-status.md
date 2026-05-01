# ACC Program Status

Status as of 2026-04-13 after the ACC roster/results cleanup and deeper-source pass.

## Conference baseline

- `18/18` ACC programs are in the backend catalog.
- `18/18` ACC programs have coach and admissions contact coverage.
- `18/18` ACC programs are in the `official_sidearm` + official results path.

## Current results-only tail by school

These are athletes still present only through official public results and not yet reconciled into the current roster-backed member set.

- Boston College: `2`
- Clemson University: `0`
- Duke University: `2`
- Florida State University: `1`
- Georgia Institute of Technology: `1`
- North Carolina State University: `2`
- Southern Methodist University: `0`
- Stanford University: `5`
- Syracuse University: `2`
- University of California, Berkeley: `2`
- University of Louisville: `2`
- University of Miami (Florida): `4`
- University of North Carolina, Chapel Hill: `10`
- University of Notre Dame: `1`
- University of Pittsburgh: `0`
- University of Virginia: `4`
- Virginia Polytechnic Institute and State University: `0`
- Wake Forest University: `9`

## Highest-confidence source gaps still remaining

These schools appear limited by current public roster completeness rather than by importer configuration defects:

- University of North Carolina, Chapel Hill
- Wake Forest University
- Stanford University
- University of Miami (Florida)
- University of Virginia

Notes:

- Duke was a real importer defect and is now fixed through combined cross country + track roster ingestion.
- Wake and UNC expose sport pages, but their current Nuxt sport metadata resolves to no active roster dataset for the missing athletes, so the remaining tails are not coming from the existing HTML parser path.
- Stanford, Miami, and Virginia still show official-results athletes that are not exposed on the currently parseable public roster pages we have available.

## Major fixes completed in this pass

- Duke now imports both cross country and track roster pages instead of cross country only.
- Wake now imports both cross country and track roster pages instead of cross country only.
- Shared nickname reconciliation now includes `Bella/Isabella`.
- Georgia Tech, Notre Dame, Virginia Tech, and Syracuse were rerun against the updated reconciliation logic.
- Deeper source inspection was completed for UNC, Wake, Stanford, Miami, and Virginia to separate parser misses from true public-source gaps.

## Practical read

ACC is complete to the current public-source ceiling for this pass.

The remaining tails are small for most schools and large only where the upstream public roster sources do not cleanly expose the current distance/mid-distance roster.

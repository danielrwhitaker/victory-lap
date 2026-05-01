# Mountain West Program Status

Current Mountain West backend state from Postgres after the Utah State parser fix and full conference import pass:

- Imported official schools in public program/results path: `11`
- Zero-tail imported schools: `0`
- Roster-backed imported schools: `11`
- Results-backed imported schools with source-gap roster parsing: `0`

Imported schools:

- Boise State University: `47/47`, tail `4`
- California State University, Fresno: `37/37`, tail `2`
- Colorado State University: `60/60`, tail `3`
- San Diego State University: `21/21`, tail `1`
- San Jose State University: `26/26`, tail `3`
- United States Air Force Academy: `57/57`, tail `2`
- University of Nevada, Las Vegas: `17/17`, tail `1`
- University of Nevada, Reno: `38/38`, tail `1`
- University of New Mexico: `55/55`, tail `8`
- University of Wyoming: `36/36`, tail `3`
- Utah State University: `48/48`, tail `2`

Remaining real Mountain West schools not yet in the official roster/results path:

- None

Follow-up cleanup still worth doing:

- New Mexico has the heaviest remaining tail at `8`
- Boise State has a remaining tail of `4`
- San Jose State and Wyoming each still have small unresolved results-only tails

Conference data note:

- The database still contains a few legacy NCAA directory rows under `Mountain West Conference`, including stale duplicate identity rows for Colorado State, New Mexico, and Air Force, plus one stray Grand Canyon row that does not reflect the current real-conference roster/results import state.

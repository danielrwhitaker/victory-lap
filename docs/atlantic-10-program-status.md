# Atlantic 10 Program Status

Current Atlantic 10 backend state from Postgres after the final conference pass:

- Imported official schools in public program/results path: `15`
- Zero-tail imported schools: `15`
- Roster-backed imported schools: `14`
- Results-backed imported schools with zero tail: `1`

Imported schools:

- La Salle University: `62/62`, tail `0`
- University of Richmond: `56/56`, tail `0`
- University of Massachusetts Amherst: `46/46`, tail `0`
- Duquesne University: `39/39`, tail `0`
- Davidson College: `46/46`, tail `0`
- Fordham University: `52/52`, tail `0`
- George Mason University: `44/44`, tail `0`, roster source gap
- George Washington University: `58/58`, tail `0`
- Loyola University Chicago: `45/45`, tail `0`
- Saint Joseph's University: `71/71`, tail `0`
- Saint Louis University: `32/32`, tail `0`
- University of Rhode Island: `124/124`, tail `0`
- University of Dayton: `30/30`, tail `0`
- Virginia Commonwealth University: `20/20`, tail `0`
- St. Bonaventure University: `79/79`, tail `0`

Conference note:

- Atlantic 10 is complete for this pass.
- George Mason remains the only imported A-10 school with a roster source gap. It is still athlete-facing clean at `44/44`, tail `0`, but the current public roster source did not produce a parsed roster import.
- One weak NCAA directory duplicate still exists for Saint Joseph's University, but the official-sidearm record is the canonical live program.

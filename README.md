# Attendance Marker — Phase 1.1

A responsive frontend prototype for a small tuition-class attendance register, branded with the supplied ERQ logo.

## Run locally
1. Extract the ZIP.
2. Open `index.html` in a modern browser.
3. Add sample students and start marking attendance.

No installation or server is required for this prototype.

## Project files
- `index.html` — page structure
- `style.css` — responsive design and styling
- `script.js` — student, attendance, search, filter and export logic
- `assets/erq-logo.png` — supplied ERQ logo

## Features
- Dashboard counters for total students, present/absent today and pending fees.
- Add, edit and delete student records.
- Parent phone, class, monthly fee and fee status fields.
- Month navigation and attendance date selection.
- Full monthly attendance grid.
- Individual attendance marking: P (Present), A (Absent), L (Leave), H (Holiday).
- Bulk marking for Present, Absent and Leave.
- Search students by name or parent phone.
- Filter by attendance status, unmarked students and fee pending.
- Daily summary for the selected date.
- Export the complete selected month as CSV (opens in spreadsheet apps).
- Automatic browser localStorage saving.

## Data and privacy
This is still a frontend-only demonstration. Records are stored in localStorage in this browser profile and do not sync to another device. Browser data can be cleared or lost, so export backups regularly. Do not use real student/parent details until server-side authentication, secure database storage, backups and access controls are implemented.

## Next phase
Phase 2 will add a server API, teacher login and a persistent database. We should confirm the hosting/database choice and configure credentials securely before using real student information.

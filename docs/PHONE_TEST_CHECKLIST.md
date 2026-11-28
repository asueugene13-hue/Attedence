# Phone test checklist

**For:** the product owner, with an Android phone (and an iPhone if one is available).
**Purpose:** check on a real phone what the automated tests cannot: the camera, Bluetooth, location, notifications and how the screens look. Everything here uses the obviously fake demo data (demo accounts, `99xxxxxx` student numbers, demo rooms), never real people.
**Status (2026-11-14):** Phase 4 was tried on a Samsung Galaxy A56 (sign-in, phone registration, Bluetooth off, no beacon). The camera (Phase 5), the Phase 6 screens and the 8.4 change (resend after a gateway error) have not been seen on a phone yet.

Write the result next to each line: ✅ works, ❌ problem (with a screenshot and what you expected), or — skipped.

## 0. Before you start

1. **Install the test app.** Ask Claude for a `preview` build (`eas build --platform android --profile preview`). It installs as "AttendSure (test)", next to the development app, and opens without the development server. Each change to the screens needs a new build; the development app (with Metro) shows changes at once.
2. **Connect it to this PC:** phone on USB, with the API running on this PC. Ports 3000 and 1025/8025 may be taken by other projects; then run `PORT=3010 SMTP_PORT=1026 npm run dev -w @attendsure/api` (with a mailbox on 1026/8026) and `adb reverse tcp:3000 tcp:3010`. Otherwise `adb reverse tcp:3000 tcp:3000`. A phone over HTTPS needs hosting (D-16).
3. Note the phone: make, model, Android version, app version (Profile screen).

## 1. Signing in and the phone

| # | Do this | Expect |
| --- | --- | --- |
| 1.1 | Sign in as a demo student | Home screen; the phone registers and becomes the trusted attendance phone |
| 1.2 | Sign in as the same student on a **second** phone | That phone is "waiting for approval" and cannot check in |
| 1.3 | Approve it on the web dashboard (Phones), then check in from it | Works; the first phone no longer counts |
| 1.4 | Turn the phone's clock 10 minutes wrong, try to check in | "Your phone's clock is wrong…"; set it back afterwards |
| 1.5 | Sign out and in again | Works; nothing from the previous person is shown |

## 2. Checking in (needs a class with attendance open)

Open attendance on the web dashboard as the demo lecturer (or on the lecturer's phone), with the QR on screen.

| # | Do this | Expect |
| --- | --- | --- |
| 2.1 | Scan the QR with the app's camera, in the room with the beacon | Checked in: **Present** (or **Late** after the late time) |
| 2.2 | Scan it again | Same answer; not counted twice |
| 2.3 | Screenshot the QR, wait 40 s, scan the screenshot | Refused or sent to review: the code has expired |
| 2.4 | Bluetooth off, scan | "Bluetooth is needed to check in…" |
| 2.5 | Location off, scan in the room | Still accepted on the beacon alone: a missing location is never held against a student (PRESENCE_VERIFICATION.md) |
| 2.6 | Aeroplane mode on just after scanning, then off within 2 minutes | The app says it is waiting, then sends it; counted once |
| 2.7 | Lecturer's live roster (web) while students check in | Each check-in appears within a few seconds, without reloading |
| 2.8 | After step 8.4's build: stop one API server during a check-in (only in a rehearsal set up for phones) | The app keeps waiting, then succeeds; never an error that needs a second press |

**Bluetooth and rooms (Phase 4 field test, still open):** with real beacons in two real classrooms: right room, the room next door, the corridor, outside the building, Bluetooth off, beacon removed. Write down the signal strengths the survey screen shows in each place. This sets the thresholds and closes Phase 4 (IMPLEMENTATION_PROGRESS, Phase 4 step 6).

## 3. A student's records and requests

| # | Do this | Expect |
| --- | --- | --- |
| 3.1 | My attendance → a course | Percentage, classes held, and why any class does not count |
| 3.2 | "Dispute this record" on an absence; add a reason and a photo | Sent; shows in My requests as waiting |
| 3.3 | Lecturer approves it on the web | The student gets a notification; the record changes, with the reason |
| 3.4 | Excuse request for two dates (picked from the calendar), untick one class, attach a PDF | The calendar opens under each date; days before "From" or over 31 days after it cannot be picked. Sent; after approval only the ticked classes are excused |
| 3.5 | Student ID card | Name, number, programme, photo, and a code that changes every 30 s |
| 3.6 | Announcements | The lecturer's and the course rep's messages, labelled; unread count goes down when opened |

## 4. Lecturer and staff on the phone

| # | Do this | Expect |
| --- | --- | --- |
| 4.1 | Lecturer: Today → open attendance, show the QR; leave the phone untouched for longer than its screen timeout | QR changes every 15 s; roster counts update; the screen stays on while the QR shows, and turns off normally after leaving that page |
| 4.2 | Lecturer: class page → "Check a student in by hand" → pick a student, a reason chip and write why | Refused without a chip or a reason; then the student shows as assisted on the roster |
| 4.2a | Lecturer: a waiting check-in → Reject | Asks why; refused under 5 characters; then the student shows as rejected |
| 4.3 | Staff: Check ID → scan a student's ID card code | "Genuine", with the student's photo and status; an old screenshot says "expired" |
| 4.4 | Course rep: send an update | Sent and labelled as from the course rep; a second one the same day is limited |
| 4.5 | Lecturer: class alerts (late start, review) | The notification opens the right class |
| 4.6 | Anyone: Alerts → Email settings | Lists only messages for your role; "Class cancelled" is locked on; a switch you change stays changed after leaving and coming back |

## 5. Look and feel

| # | Check | Expect |
| --- | --- | --- |
| 5.1 | App icon and the sign-in screen | Icon: white shield with a navy check and a gold dot, on navy. Sign-in: the Knutsford crest, and the wordmark separate from it |
| 5.2 | Large text (Android display settings, biggest font) | Nothing cut off or overlapping |
| 5.3 | Dark mode | Readable everywhere |
| 5.4 | A small or old phone, if available | Usable; note anything slow |

When done, send the results (and screenshots of any ❌) to Claude. Problems become fixes before UAT.

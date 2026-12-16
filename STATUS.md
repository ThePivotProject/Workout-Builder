# Development status

**Fictional-data evaluation build** · [Live demo](https://thepivotproject.github.io/Workout-Builder/) served from gh-pages. The published JavaScript matches the tested build from 5714307. The demo stores data locally. Private pilot routes use a dedicated database.

## Implemented

- Six primary destinations and responsive coach and athlete workflows. Original local save reader retained separately.
- 180 unique drills with individual instructions and three variations. Counts are PRIME 25, STABILIZE 20, BUILD 35, EXPLODE 25, MOVE 30, ANTICIPATE 30 and RESET 15. Position, muscle, transfer and safety metadata partly derive from shared movement families.
- Deterministic scoring after eligibility checks, phase ordering, time estimates and reduced workloads. No automatic weekly load increases. The schedule avoids entered practice and game days and reduces demand near games and after training.
- Manual sessions, workout editing, revision by duplication, program extension, week objectives, independent session editing, local saves, print/PDF, JSON export, assignment snapshots and responses. Shorter home sessions require coach opt-in and eligible approved items.
- Optional Supabase password client, member-based access policies and an embedded PostgreSQL test harness. No changes to existing Supabase projects.

## Verification

- Eight Node tests passed including a multi-sport generation matrix, timing and restrictions, reduced demand, exercise catalog and search, independent weeks, restricted home sessions and cross-roster PostgreSQL attempts with simulated auth.uid().
- The compiled subpath build passed Playwright tests using Linux Chromium. Checked home at widths 390, 820 and 1440 and setup, session overview, library and exercise detail at 375, 768 and 1366. Screenshots checked against the supplied image. No physical device or Safari validation.
- Tested add, remove, reorder, swap, scale back, note persistence after reload and extension, weekly navigation, eight-session JSON export and PDF output, assignment, completion, decline, modification feedback and pain hold. Tested pending-image fallback. Approved photography and runtime failure of an approved image still need validation.
- Vite builds successfully with nonfatal warnings about ignored lucide-react client directives.

## Before production

- Batch 01 packages 50 Strength & Gym-Based Training pairs (100 individual WebP photographs) for independent review. The other 136 catalog exercises have no instructional pair. Zero instructional pairs are approved. See asset-manifest.json. Editorial photos are for navigation only.
- Have a qualified youth coach review drill mechanics, metadata, equipment, doses, schedule rules and contraindications. Some movements share setup or safety guidance. Schedule suggestions do not measure outside workloads. The client readiness workflow is not medical clearance.
- Verify real authentication, access revocation and session expiry. Add server-side plan and report validation, enforce holds beyond the UI, harden draft recovery and concurrent edits, and define consent, retention, deletion and audit procedures for minors. Local demo data is neither private nor synchronized.
- Assignments share the entire plan including notes. No private note partition, public sharing link, JSON import, cloud migration of legacy saves or automatic publishing. Export PDF for offline sharing. Approval creates a new snapshot and does not recall older assignments.

## Compact navigation update

The builders use guided steps. Training shows one phase group or one exercise at a time. Session notes, scheduling, sharing and reporting have separate tabs. Library results, details, saved plans and assignment records use short pages. Full plans remain available in print.

The touch test checks nine screen states at each of 375 × 667, 390 × 844 and 430 × 932 in mobile Chromium. It sends a swipe over a form control, checks for vertical overflow and opens a six-week, four-day program. Physical iPhone Safari, dynamic browser bars, enlarged text and arbitrary user-entered content can affect available space. Scrolling remains enabled to keep all controls reachable.

## Athlete experience

The athlete demo adds local profiles, a schedule, full-session progress, family schedule view and 11 interactive movement lessons. tests/athlete.mjs covers a simulated 375 × 667 phone, profile persistence, weekly navigation and all 11 lesson images. No private roster, cross-device profile sync or separate family authorization is exposed.


## Private pilot update

Separate ?coach and ?family routes use the standalone Supabase project. The default demo remains disconnected. Private migrations were applied, anonymous roster and measurement access checked, and simulated pairing, revocation, scope and PIN lock tested. Owner activation and real-device family delivery remain unverified. No invitations were sent. Coach and athlete menus now include manually measured performance history. No automated sensor collection, multi-device pairing or independent parent and child credentials are provided.

### Athlete View release

Verified coaches can open a scoped snapshot without pairing a device. The family profile is stored separately from coach plans. Approval now includes a date, and the athlete schedule prioritizes sessions due today. Guided mode supports explicit confirmation, work and rest timers, movement responses and a report summary. The server receives the check-in only after submission. Timer state is transient. Athlete preview cannot submit.

Database tests use PGlite. Browser tests use fictional data and simulated authentication. Live family pairing and guardian consent remain unverified. The 50 Batch 01 candidate pairs await technique review. Guided mode uses the same approved-only photo gate as exercise details.

### GRIT Live pilot

Includes a phone remote, TV pairing, exercise and set controls, work/rest timers, stopwatch, an explicitly armed 3–10 second randomized buzzer, manual run finish and independent ratings. The TV receives only display fields. Stale frames expire from reads after 12 seconds. The last frame can remain in the private table until another broadcast. Never enter real names in the nickname field. Scoring is linked to athlete and session timestamp. Ratings are locked and comparison requires both submissions. A saved plan selected directly is not automatically assigned.

Tested in Chromium with a fictional coach and athlete and a separate display tab. PostgreSQL tests cover frame access, hidden ratings, validation and locked submissions. Physical TV, iOS sound, actual network delay, real guardian pairing and full production flow remain unverified. No speech cue, permanent run history, course calibration, or automated training completion.

GRIT Run now uses a synthesized two-tone gym horn with a separate sound check. The browser test checks that preview and run each start one 1.6-second buffer. No physical speaker volume or device latency has been measured.

Six coach-led speed templates are available. Each uses the existing movement library and assignment rules. Tests cover age and experience limits, environment, time, jumps, holds and opening a saved copy in GRIT Live. Estimates have not been timed with athletes. Coaches should review readiness and individual restrictions before use.

### Coaching workflow pilot

Added a database-separated coach notes table, reviewed family publication, homework responses, a dated assignment overview and weekly paired averages. Local demo checks cover note creation, family display, a modification request and return to coach review. Database tests cover family isolation, preview privacy and invalid credentials. Device keyboard dictation depends on the phone settings. No automated voice parsing, note editing after publication, calendar synchronization or outgoing messaging is included. Review privacy and retention practices before entering personal information.

### Performance Circuit
Four stations and a coached GET GRITTY challenge share a 60-minute timer with a presentation view. The scorecard records five mechanics ratings through the existing coach metrics RPC. Athlete history uses the existing family access path. The two owner-supplied gym photographs ship as local WebP assets.

The Softball & Baseball collection contains 31 curated drills in five training categories. Coaches can edit distance and location and assign sessions to individual athletes or existing GRIT challenge teams. Athlete checkoffs use the private session report path. Exercise photography follows the existing media review manifest. Run tests/diamond.mjs against a served build with BASE_URL set to the app root.

The 186-entry catalog now includes strength and mechanical training pillars, coach-prescribed load and tempo, and sessions spanning the gym and field or cage. The mobile assignment regression is tests/pillars.mjs.

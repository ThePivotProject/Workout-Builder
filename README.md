# The GRIT Workout Builder

Standalone coaching application for individual sessions and 2–6 week plans. Configured builds open with coach and athlete sign-in choices. The optional local demo (`?demo`) stores fictional plans, assignments and responses in this browser; anyone using the same browser profile can see or change them.

![Workout Builder home](docs/home.webp)

## Try it

Use Node 24 and npm. Run `npm ci`, then `npm run dev -- --port 3000`. Open the address Vite prints. The application does not require a database to run locally.

1. Open Workout Builder. Choose an athlete profile, goals, available equipment and exclusions. Choose Partner for cue-based drills. Generate or start with a blank session.
2. Inspect any exercise name. Use Edit exercises to change order, swap, remove, change doses or add coaching notes. Save explicitly before replacing the draft or refreshing.
3. Extend to program keeps session one. Choose free training days indirectly through frequency and practice and competition schedules. Open a week and day to edit that session independently. Check all warnings before approval.
4. Print / PDF covers every session. Export downloads a JSON snapshot including notes. Treat exported files as private. Approval shares the current snapshot with a roster member. Future edits need a new assignment.
5. From the Coach menu switch to the athlete demo to view training and submit readiness, completion, declined movements or requests. Return to Coach → Assignments to review responses. A pain report pauses that assignment in the client. A coach must review before creating another assignment. No medical clearance is provided.

The original prototype remains at `prototype.html` for inspecting existing `grit-builder-v1` saves on the same origin. Its records are separate and are not automatically converted.

## Phone navigation

Swipe up inside a step or card to advance and down to return. Use Next and Prev for the same actions. Tap the page counter with a chevron to jump directly. The Training tab contains exercise editing. Use Session for notes and readiness, Schedule for week and day selection, Actions for printing and assignment, and Report for athlete feedback.

## Development

- `src/drills.js` contains the authored movement rows. `library.js` and `coaching.js` build records and transfer guidance. IDs derive from fixed names. Maintain IDs when renaming to preserve saved plans.
- `rules.js`, `workout.js` and `program.js` handle eligibility, prescriptions, scoring and scheduling. Time is a ceiling. Each exercise includes 40 seconds for setup, five seconds per rep or an explicit timed interval, and rest between sets.
- `main.jsx`, `components.jsx`, `editor.jsx`, `photos.jsx` and `style.css` provide the interface. Authentication and storage adapters live in `auth.js` and `storage.js`.
- Run `npm run check` for the image manifest, Node tests, embedded PostgreSQL policy tests and production build. Run `npm run browser` with the server on port 3000 and Chromium installed. Override `CHROME` and `BASE_URL` as necessary. Browser tests use an isolated context and write screenshots and PDF to /tmp.
- Publish only the contents of `dist/`. Relative asset paths support a GitHub Pages subdirectory or Vercel. The gh-pages branch is a manual build snapshot. Rebuild after changes. Never deploy the repository root as the web root.

## Private pilot

Configured builds open at a sign-in chooser. Use [?coach](https://thepivotproject.github.io/Workout-Builder/?coach) for private coach sign-in and `?family` for paired athlete access. The old `?athlete` shortcut opens family sign-in in configured builds. Use `?demo` or `?demo&athlete` only for fictional demos. First visit requires creating an account with the designated address, confirming the email, then signing in. The server checks the confirmed email and binds the first matching user UUID. The coach selects Family links from their profile menu and verifies the guardian independently before texting a link. Anyone with an unused link can claim it. Keep it out of email lists, analytics and public channels.

Invitations expire after 48 hours. Reissuing replaces the pending link. Successful pairing replaces the previous device. Revoke cancels both pending and paired access. Each browser profile stores one device credential. Return via [?family](https://thepivotproject.github.io/Workout-Builder/?family) in that browser with the six-digit PIN. Installing a separate web app, changing browser or clearing storage may require re-pairing. Five unsuccessful PIN attempts trigger a 15 minute wait. Sign out on shared devices. Assignments contain all notes. Existing records remain when device access is revoked.

On iPhone, an installed home-screen app may have storage separate from Safari. To pair it, open the home-screen app, choose athlete sign-in, tap “Pair this device with an invitation,” and paste the unused private invitation link. Set the PIN there. Opening or claiming the link in Safari first uses it there; ask the coach for a replacement if it was already claimed.

The profile menu opens Performance metrics. Coaches enter external readings manually. Results are compared by test and matching method label. Record consistent equipment, timing protocol and load. There is no automatic sensor measurement.

Private deployments use the dedicated roster_private schema with calendar_candidates, supabase/private.sql, then supabase/metrics.sql, supabase/preview.sql and an administrator-configured owner row. Never commit roster data or the owner address. The older schema.sql is only a legacy policy test fixture. Supply VITE_SUPABASE_URL and VITE_SUPABASE_KEY (publishable key only) at build time. Set the Auth site URL and allowlisted redirect in the Supabase dashboard and verify transactional email delivery. Run tests/pairing.mjs against a configured build with simulated auth and API calls. Use a dedicated origin and complete live owner confirmation, guardian verification, privacy and retention review before real family rollout.

## Instructional assets

[Manifest](asset-manifest.json) records editorial sources and each movement's two image slots. Generated candidates live in review/ outside the build. A qualified reviewer should verify identity of the drill, start and end alignment, limb anatomy, equipment, camera angle and youth suitability. Reject inaccurate pairs. Verify publication rights, optimize accepted pairs as WebP under public/ and add the ID to approved in src/assets.js with start and finish paths relative to public/, source, rights, reviewer and date. Run `node manifest.js` and inspect the mobile detail screen. Missing or broken imagery requires a coach demonstration.

## BUILD · TRAIN · LEARN

[Open the athlete demo](https://thepivotproject.github.io/Workout-Builder/?demo&athlete) or use the Coach menu in demo mode to switch. Use fictional data only in the demo.

BUILD stores a demo profile, selected portrait and benchmark entries on this browser. TRAIN displays a labeled sample if no plans are assigned. Save and assign a program from the coach demo in the same browser to replace the sample. A full session counts as complete when every movement was reported completed. Dated assignments prioritize today’s unfinished session. Programs start on the first planned weekday on or after the selected date. Family view is a read-only schedule in the current session. It provides no separate family credentials.

LEARN adapts anatomy.js, sports-anatomy.js and 11 movement images from ThePivotProject/GRIT revision 960dccf8a5ee6f421e65ac5bfe769903420ee8d1. Points show approximate regions. Use the muscle menu for deep or overlapping structures. The original project remains separate.

### Coach preview and guided sessions

From home or the Coach menu, choose Work with athlete, select a roster entry, and open their profile or home. Exit preview restores the coach draft. This is a read-only snapshot. Reopen to see newer check-ins. No PIN, link or family session is issued. On a shared screen, exit before switching athletes.

The coach home shows today's imported appointments (Eastern time) and dated assignments (device local date). Choose **Work with athlete** to see the athlete's shared focus and open their profile, workout, program, or Build by block. Block building is also available on the first workout setup screen; review age, experience, equipment, environment and readiness before choosing movements. Assignment remains a separate approval step.

On the private family route, Build saves profile fields and an optional guardian-approved photo to the athlete record. The browser crops the image to a square and sends a 320 px JPEG. Remove photo and save to clear it. A replacement pairing retains this profile. In Train, select Ready in Session to open the guided workout. Swipe up or down to move between exercises. Moving away resets the active timer. Confirm each movement, review the summary and send the report. A pain stop ends the guide. Sending the concern places that assignment on hold.

Athletes can optionally share a walk-up song, something they are proud of, and an interest beyond sport in Build. Their coach and paired family can see these answers. Existing private deployments must apply `supabase/profile-identity.sql` before saving the new fields. For a direct coach shortcut, open `?coach&athleteView`, sign in, and choose an athlete. The preview is a read-only snapshot; reopen it to refresh.

### GRIT Live

Apply `supabase/live.sql` after `preview.sql`, then apply `supabase/bonus.sql`. Connect the signed-in coach phone to the TV by HDMI, open The GRIT Live, and choose an athlete and saved or assigned workout. The same phone shows the live display and controls; no code is needed. Rotate the phone for a wider view. HDMI mirrors the phone screen, including the athlete's name, scores and coach controls. A separate wireless TV remains available under the optional connection panel and uses a public nickname and code.

Keep the phone powered, awake and unlocked with volume up. Test the horn through the connected speakers before using the course. The on-screen Eastern time adjusts for daylight saving. Encouragement appears visually about every two minutes. The app attempts to keep the screen awake when the device supports it, but cannot guarantee this. Pause or reset the workout timer before selecting GRIT Run. Check readiness, supervision and clearance for the full route. Arm only during a safe break. Disarm immediately if conditions change. Finish run shows manually timed results until you return to the workout. Times are transient and unsuitable for official testing.

Score together lets the coach and athlete each choose their four ratings on the same phone, review, and save both once. It cannot overwrite either previously submitted rating; individual scoring remains available. End & score opens the existing individual reflection flow and does not mark an assigned workout complete. Each set of four ratings is out of 100. The coach can add 1–100 bonus points for an above-and-beyond action with a reason, and undo the most recent bonus. Bonuses belong to that session, can bring a displayed total above 100, and do not change the locked base ratings. Weekly averages show base ratings only. Reopen prior reflections through Scores. Session controls are transient and navigation away stops broadcasting.

For fictional practice, use `?demo`. Demo storage is inspectable and offers no security. Run `node tests/hdmi.mjs` and `node tests/live.mjs` against a local server with `BASE_URL` set.

Use **Test gym horn** on the paused GRIT Live remote before athletes enter the lane. Begin at low media volume and check the connected speaker. The 1.6-second synthetic horn is exclusive to the run cue and its test. Ordinary countdowns retain the brief beep. The timer will cancel a pending run if the browser audio context is unavailable at the cue. The browser cannot detect muted speakers or Bluetooth latency. A listening sample is available in public/grit-horn.wav.

### Speed & plyos

Open Build a workout → Speed & plyos, or find the collection under Saved Workouts or Coach. Choose the age and experience level and confirm readiness before opening a fresh editable draft. Review the session and notes, then use Actions → Save to make it available in GRIT Live. Saving and assigning are separate. These are standalone alternatives for coach-led intermediate and advanced athletes ages 12–18. Keep jumps at least 48 hours apart. Review limitations and allow extra room to decelerate. The estimates include setup and between-set rest. Stop early when quality falls off.

| Workout | Location and clear lane | Estimated minutes |
|---|---|---:|
| First three steps | Field 25 m | 48 |
| Lateral launch | Gym 10 m | 46 |
| Elastic speed | Field 25 m | 55 |
| Brake and burst | Gym 10 m | 51 |
| Turn and chase | Field 25 m | 55 |
| Fast feet to flight | Gym 10 m | 46 |

### Availability checks

Run `npm run build` and publish the full dist directory. The generated grit.html provides a second entry point with bundled styles and scripts on the same origin. Keep query strings and invitation fragments intact. Run `BASE_URL=https://thepivotproject.github.io/Workout-Builder/ node tests/availability.mjs` after deployment to check that coach, family, demo and athlete screens actually render. A successful HTTP status alone can hide an empty response.

If a screen fails during rendering, the app shows a recovery screen with a retry and a backup entry point. Retrying can lose unsaved in-memory edits. `BASE_URL=http://localhost:3001 node tests/recovery.mjs` verifies this behavior against a configured development server; set `TEST_WEBKIT=1` to use Playwright's WebKit browser.

### Command Center, Coach’s Corner and weekly scores

Apply supabase/corner.sql after live.sql. Open Coach → Command Center. Today shows dated assignments and homework due on the device’s local date. All includes undated assignments. Review surfaces holds, low readiness, declines and change requests. Check-ins shows the latest response per session. The schedule comes from the app, without a live Google Calendar feed.

Pick an athlete and select New note. Use the keyboard microphone for device dictation or type the note. Private is the default. Review the athlete and audience before publishing a Progress note, Goal or dated Homework. These three appear in the paired family account and in the coach’s read-only Athlete View. Private observations never belong in workout notes because the entire workout is shared. No external notification is sent. Homework responses are independent of scores. Demo data is local and inspectable.

Athletes can open Coach’s Corner under their name or from their profile menu. Select Scores → Weekly in the Command Center, or Athlete → GRIT Score → Weekly. Sessions count only after both sides lock their ratings. Each displayed week starts Monday in local time. A week without paired ratings has no score.

### Athlete check-in and calendar

Athletes open My check-in & progress to share optional feedback with the coach and paired family. Coach → Command Center → Check-ins supports direct replies. A pain check-in pauses existing assignments for review. Review a workout copy, adjust and approve a new assignment as needed. Build by block is available on the final Workout Builder setup step and uses the selected athlete settings and time budget.

### Weekly team challenge

Apply `supabase/challenge.sql` after `assessment.sql` on private deployments. The initial migration randomly splits the existing roster into two balanced teams once; it does not change existing profiles or assignments. Coach → Team challenge shows the team roster and lets the verified coach add any new athletes without reshuffling existing teams. Enter a title, instructions explaining how points are earned, and each team's manually recorded total. Both teams see the challenge and totals, while each athlete sees only their own team membership. The week starts Monday in Eastern time. A new week starts without a challenge until the coach creates one. Challenge scores are separate from the athlete's private coach-and-athlete GRIT reflections.

Command Center → Today shows imported GRIT appointments in Eastern time. Pick a date or open a matched athlete. The athlete home screen shows the next linked visit. Calendar entries are a private snapshot. Later Google Calendar edits require another import. Unmatched titles stay coach-only. Apply supabase/assessment.sql after corner.sql.

Open **GRIT Performance Circuit** from the coach menu. Use Timer for the seven phases, Stations for exercise prescriptions, Gym setup for the annotated photos, and Challenge to save five ratings to an athlete’s performance history. Gym presentation enlarges the timer on the current display. Apply `supabase/circuit.sql` after `camera-metrics.sql` when setting up a database. Run `BASE_URL=http://localhost:3073/ node tests/circuit.mjs` against a served production build to exercise the coach and athlete demo paths.

### Goal-driven programs and family accounts

The coach's **Build a Program** workspace includes sport rosters, verified-email invitations, program editing, and Publish & Assign. The account route is `?account`. Each child needs a coach-authorized team code matching the account's confirmed email. Existing private links and PINs continue through `?family`. Program dates use the facility's America/Detroit calendar.

For rollout, apply `supabase/focus-programs.sql` after `supabase/grit-run-leaderboard.sql`. Enable the Supabase email provider and confirmation emails, configure an authenticated delivery service, and allow the deployed app's exact `?account` callback under Auth URL Configuration. Confirm a real email link on the device that requested it before releasing the frontend. No service-role key belongs in the build.

Run `node --test tests/focus-program.test.js` for the program and database checks, and run `node tests/focus-browser.mjs` with `BASE_URL` pointing at the app for the coach and athlete flows.

## Strength, Speed & Curated Athlete Program Builder

Open **Coach Today → Build Curated Plan**. In `?demo` use fictional information only. The portfolio demo is rebuilt with `node portfolio.mjs` when The-GRIT-Athlete-Training-Program is checked out alongside this repository. Both demos use browser storage. For live use, apply `supabase/curated.sql` after the existing focus migrations and deploy the configured Workout-Builder. Use HTTPS, allow microphone access, or type into the transcript. Browser speech services may process dictation remotely. Avoid names and sensitive details.

Single sessions start today. Programs start on the upcoming Monday (including today) with Monday/Thursday or Monday/Wednesday/Friday sessions. Review readiness, supervision, space, equipment and competing commitments before approval. Time blocks include coaching, setup and recovery. The speed sheet is for supervised intermediate and advanced athletes aged 12–18. Stop for pain or loss of form.

Only **Approve & Save Plan** publishes. A linked athlete or guardian opens **Curated schedule & today’s plan** in Today. The latest approved plan has its own calendar alongside existing assignments. No email or SMS is sent. Athlete swaps and time changes are session-local. Checkoffs persist by day and block. Note-only edits keep progress. Replacing a schedule starts new progress. Exercise reference images are credited in public/curated/sources.txt.

Run `npm test` for the generator and PostgreSQL authorization tests. With Vite on port 5173 run `node tests/curated.mjs` for mobile Chromium tests with simulated recognition (set CHROME to your executable).

Coach and account sign-in offer **Forgot password?**. Enter the account email, then open the reset email in the same browser and device and choose a new password (at least 12 characters). The recovery callback uses the existing `?account` redirect URL; the deployed URL must be allowed in Supabase Auth URL Configuration and recovery email delivery must be configured. A successful reset signs the device out locally. The six-digit paired-family PIN still uses a replacement invitation.

## Assessments, GRIT Builder and progress

Coach **Builder** contains Blueprint dictation, single workouts (including Turf) and multi-week programs. **Turf & Assessments** contains both assessment protocols, Quick Add, and links to GRIT Metrics. Athlete PIN and linked-account views can open the same hub. Turf workout playback shows one drill at a time; assigned workout completion is recorded in Today.

For an existing private deployment, apply `assessment-hub.sql`, `grit-progress.sql`, `quick-athlete.sql`, `progress-workouts.sql`, `turf-completions.sql`, `assessment-videos.sql`, `rating-deltas.sql`, `attribute-standards.sql`, `assessment-pr.sql`, and `secure-hip-metrics.sql` in that order, after `focus-programs.sql` and `grit-blueprint.sql`. These migrations add private records, RPCs and triggers; hip-thruster metrics remain available to the verified coach. Do not apply them to an unrelated Supabase project.

Assessment age is recorded with the test. The coach-supplied 12U, 14U and 16U/18U anchors interpolate and clamp to 50–99. Matching components within an assessment are averaged; shuttle and bound use the weaker side. Rating updates require actual compatible measurements; attributes without an input remain unscored. Pitching requires MPH and kinetic efficiency, and named-only or publicly writable metrics are not automatically linked to an athlete. The standards are coaching benchmarks, not clinical norms. The coach can enter other benchmark measures in Builder and inspect the exact anchors in the progress guide.

Assessment video is optional, private, and limited to 30 seconds and 10 MiB per test. It is stored in the private database until deleted from assessment history. Record only with permission, monitor database capacity, and use the delete control when footage is no longer needed. Demo clips remain in the current browser's IndexedDB. XP awards are recorded only for new completions and comparable new PRs; existing historical records are not backfilled.

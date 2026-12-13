# GRIT Workout Builder

Standalone coaching application for individual sessions and 2–6 week plans. **Use fictional data only.** The default build stores plans, assignments and responses in this browser. Anyone using the same browser profile can see or change them. The role switch is a demo control.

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

## Dedicated Supabase staging setup

Use an isolated project. No existing GRIT project is needed. Apply [schema.sql](supabase/schema.sql) once using a database administrator. Create test users via Supabase Auth, then insert their Auth UUIDs in members with kind coach first and athlete second. Set the athlete's coach column to the corresponding coach UUID. Only a trusted admin can provision rosters. Disable public signups. Configure VITE_SUPABASE_URL and VITE_SUPABASE_KEY with the project URL and **publishable** key in an ignored .env.local or deployment environment and rebuild. Never supply a secret or service-role key.

With both variables absent the client runs locally. Configured builds require password sign-in, hold the session in memory and use RLS. Each plan stores nested sessions, prescriptions, objectives and notes as JSON. Assignments are separate snapshots and reports are append-only. Verify login, logout, role isolation, roster transfers and recovery in staging before any live use. See [development status](STATUS.md) for release gaps.

## Instructional assets

[Manifest](asset-manifest.json) records editorial sources and each movement's two image slots. Generated candidates live in review/ outside the build. A qualified reviewer should verify identity of the drill, start and end alignment, limb anatomy, equipment, camera angle and youth suitability. Reject inaccurate pairs. Verify publication rights, optimize accepted pairs as WebP under public/ and add the ID to approved in src/assets.js with start and finish paths relative to public/, source, rights, reviewer and date. Run `node manifest.js` and inspect the mobile detail screen. Missing or broken imagery requires a coach demonstration.

## BUILD · TRAIN · LEARN

[Open the athlete demo](https://thepivotproject.github.io/Workout-Builder/?athlete) or use the Coach menu to switch. The default URL retains the coach tools. Use fictional data only.

BUILD stores a demo profile, selected portrait and benchmark entries on this browser. TRAIN displays a labeled sample if no plans are assigned. Save and assign a program from the coach demo in the same browser to replace the sample. A full session counts as complete when every movement was reported completed. The next session is based on program order, with no assumption that today is a training day. Family view is a read-only schedule in the current session. It provides no separate family credentials.

LEARN adapts anatomy.js, sports-anatomy.js and 11 movement images from ThePivotProject/GRIT revision 960dccf8a5ee6f421e65ac5bfe769903420ee8d1. Points show approximate regions. Use the muscle menu for deep or overlapping structures. The original project remains separate.

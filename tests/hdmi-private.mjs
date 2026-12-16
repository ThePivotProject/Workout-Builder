import { chromium } from "playwright";
import assert from "node:assert/strict";
import { build } from "../src/program.js";
import { initial } from "../src/workout.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const plan = build({ ...initial, name: "Session" });
  let reflection = null;
  await page.route("**/auth/v1/**", (r) =>
    r.fulfill({
      json: {
        access_token: "test",
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "mock",
        user: { id: "coach" },
      },
    }),
  );
  await page.route("**/rest/v1/rpc/**", (r) => {
    const payload = r.request().postDataJSON(),
      url = r.request().url();
    let json = true;
    if(r.request().url().endsWith("grit_household"))json=[];
    if(r.request().url().endsWith("grit_focus_today"))json={day:"2026-12-16",rows:[],hold:false,profile:{}};
    if (url.endsWith("grit_coach"))
      json = {
        people: [{ id: "athlete", name: "Example" }],
        plans: [{ id: plan.id, body: plan }],
        assignments: [],
        reports: [],
        metrics: [],
        notes: [],
        appointments: [],
      };
    if (url.endsWith("grit_live")) {
      assert.equal(payload.op, "open");
      assert.equal(payload.payload.athlete, "athlete");
      reflection ||= {
        id: payload.payload.id,
        created: new Date().toISOString(),
        bonus: 0,
        bonusLast: null,
        submitted: false,
        coach: null,
        athlete: null,
      };
    }
    if (url.endsWith("grit_scores")) json = reflection ? [reflection] : [];
    if (url.endsWith("grit_bonus")) {
      assert.equal(payload.target, "athlete");
      assert.equal(payload.entry, reflection.id);
      assert.equal(payload.points, 5);
      reflection.bonus += payload.points;
      reflection.bonusLast = {
        id: payload.event,
        points: payload.points,
        reason: payload.reason,
      };
    }
    if (url.endsWith("grit_joint_scores")) {
      assert.equal(payload.target, "athlete");
      assert.equal(payload.entry, reflection.id);
      assert.deepEqual(payload.coach_ratings, [4, 4, 4, 4]);
      assert.deepEqual(payload.athlete_ratings, [5, 5, 5, 5]);
      reflection.coach = payload.coach_ratings;
      reflection.athlete = payload.athlete_ratings;
      reflection.submitted = true;
    }
    return r.fulfill({ json });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(
    new URL("/?coach", process.env.BASE_URL || "http://127.0.0.1:3001").href,
  );
  await page.getByLabel("Coach email").fill("coach@example.org");
  await page.getByLabel("Password").fill("fictional-demo-pass");
  await click("Sign in");
  await click("Launch Live Gym");
  await click("Assigned workouts & coaching tools");
  await page.locator(".remote select").first().selectOption("athlete");
  await page.locator(".remote select").nth(1).selectOption(plan.id);
  await click("Start session");
  await click("Add bonus points");
  await page.getByLabel("Bonus points").fill("5");
  await page.getByLabel("What earned the bonus?").fill("Great teamwork");
  await click("Award bonus");
  await page.locator(".gym-bonus").getByText(/\+5/).waitFor();
  await click("Back to session");
  await click("Score together");
  for (const pillar of ["Growth", "Resilience", "Intent", "Teamwork"])
    await click("Coach " + pillar + " 4");
  await click("Athlete ratings");
  for (const pillar of ["Growth", "Resilience", "Intent", "Teamwork"])
    await click("Athlete " + pillar + " 5");
  await page.getByRole("checkbox").check();
  await click("Save both ratings");
  await page
    .locator(".gym-score")
    .getByText(/Athlete 100 \/ Coach 80.*Bonus \+5/)
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Private HDMI bonus and joint scoring RPCs passed with simulated API",
  );
} finally {
  await browser.close();
}

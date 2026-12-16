import test from "node:test";
import assert from "node:assert/strict";
import {
  describePlan,
  overviewText,
  overviewHTML,
} from "../src/plan-overview.js";
import { makeProgram } from "../src/focus-program.js";
import { build } from "../src/program.js";
import { initial } from "../src/workout.js";

test("overview and standalone sheet cover every program session, prescription, cues and escaped names", () => {
  const plan = makeProgram({
    sport: "Basketball",
    primaryGoal: "Quicker",
    ageDivision: "12 & Under",
    weeks: 3,
    days: 2,
    minutes: 30,
    startDate: "2026-12-16",
  });
  plan.name = "<script>unsafe</script>";
  const overview = describePlan(plan),
    text = overviewText(plan),
    html = overviewHTML(plan, "data:image/png;base64,AA==");
  assert.equal(overview.weeks.length, 3);
  assert.equal(overview.sessions.length, 6);
  assert.ok(
    overview.sessions.every(
      (session) =>
        session.items.length && session.items.every((item) => item.cues.length),
    ),
  );
  assert.match(text, /WEEKLY PROGRESSION/);
  assert.match(text, /Equipment:/);
  assert.match(text, /How to:/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  const single = build({ ...initial });
  assert.equal(describePlan(single).sessions.length, 1);
  assert.match(overviewText(single), /13 & Over/);
});

import test from "node:test";
import assert from "node:assert/strict";
import { sessionDate } from "../src/dates.js";
test("Assignments keep their weekdays across a year boundary", () => {
  const plan = {
    startDate: "2026-12-29",
    program: true,
    sessions: [{ day: "Mon", week: 0 }],
  };
  assert.equal(sessionDate(plan, plan.sessions[0]), "2027-01-04");
  assert.equal(sessionDate(plan, { day: "Thu", week: 1 }), "2027-01-14");
  assert.equal(sessionDate({ ...plan, program: false }, {}), plan.startDate);
  assert.equal(sessionDate({}, {}), "");
});

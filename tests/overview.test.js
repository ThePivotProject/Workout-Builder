import { weeks, schedule } from "../src/overview.js";
import test from "node:test";
import assert from "node:assert/strict";
test("Weekly results count only paired scores and roll over on Mondays", () => {
  const row = {
    created: "2026-12-13T12:00:00",
    coach: [4, 4, 4, 4],
    athlete: [5, 5, 5, 5],
  };
  assert.deepEqual(
    weeks([
      row,
      { ...row, coach: null },
      { ...row, created: "2026-12-14T12:00:00" },
      { ...row, coach: [2, 2, 2, 2] },
    ]),
    [
      { start: "2026-12-14", count: 1, coach: 80, athlete: 100 },
      { start: "2026-12-07", count: 2, coach: 60, athlete: 100 },
    ],
  );
});
test("Pain flags override completion and shortened sessions are partial", () => {
  const data = {
    assignments: [
      { id: "a", athlete: "demo", body: { sessions: [{ items: [{}] }] } },
    ],
    reports: [],
  };
  const status = () => schedule(data)[0].status;
  assert.equal(status(), "Assigned");
  const body = {
    ready: "Ready",
    short: true,
    index: 0,
    done: { 0: "Completed" },
  };
  data.reports.push({ assignment: "a", body });
  assert.equal(status(), "Partial");
  body.short = false;
  assert.equal(status(), "Complete");
  body.ready = "Pain or injury";
  assert.equal(status(), "Paused for pain review");
});

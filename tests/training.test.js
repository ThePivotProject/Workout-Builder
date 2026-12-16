import test from "node:test";
import assert from "node:assert/strict";
import { adultSession, facilityDate } from "../src/adult-program.js";
import { byId } from "../src/library.js";
import { intervals } from "../src/intervals.js";
import { initial, workout } from "../src/workout.js";
import { issue } from "../src/rules.js";
test("adult facility day, catalog membership and ordered circuit timing", () => {
  assert.equal(facilityDate(new Date("2026-01-02T04:59Z")), "2026-01-01");
  const { items } = adultSession("2026-02-01");
  assert.deepEqual(items, adultSession("2026-02-01").items);
  assert.notDeepEqual(items, adultSession("2026-02-02").items);
  assert.deepEqual(items.slice(2, 6), items.slice(6, 10));
  assert.ok(items.every((x) => byId[x.id].audience_types.includes("adult")));
  const steps = intervals(items);
  assert.equal(steps.at(-1).end, 640);
  assert.equal(steps.at(-1).phase, "Work");
  assert.deepEqual(
    intervals([{ id: "dead-bug", sets: 2, reps: 4, rest: 10 }], 30).map(
      (s) => s.end,
    ),
    [30, 40, 70],
  );
});
test("court workouts include tagged sport priorities and honor youth restrictions", () => {
  for (const sport of ["Basketball", "Volleyball"]) {
    for (const age of [12, 18]) {
      const p = {
        ...initial,
        age,
        sport,
        role: sport === "Basketball" ? "Guard" : "Setter",
      };
      for (let offset = 0; offset < 4; offset++) {
        const items = workout(p, offset);
        assert.equal(issue(items, p), "");
        const tags = items.flatMap((x) => byId[x.id].focus_tags);
        for (const tag of [
          "vertical_jump",
          "lateral_agility",
          "deceleration",
          "shoulder_durability",
          "core_stability",
        ])
          assert.ok(tags.includes(tag), tag);
      }
    }
    assert.throws(() => workout({ ...initial, sport, age: 11 }));
  }
});

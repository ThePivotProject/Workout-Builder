import test from "node:test";
import assert from "node:assert/strict";
import { initial, workout } from "../src/workout.js";
import { build } from "../src/program.js";
import {
  library,
  roles,
  byId,
  places,
  matches,
  levels,
} from "../src/library.js";
import { eligible, issue, total } from "../src/rules.js";
test("catalog integrity and filters", () => {
  assert.equal(Object.keys(byId).length, 186);
  assert.deepEqual(
    Object.values(Object.groupBy(library, (e) => e.category)).map(
      (a) => a.length,
    ),
    [28, 20, 36, 25, 32, 30, 15],
  );
  for (const e of library)
    for (const key of [
      "cue",
      "easy",
      "hard",
      "action",
      "gear",
      "primary",
      "secondary",
      "safety",
      "benefit",
    ])
      assert.ok(e[key], key);
  assert.deepEqual(
    library
      .filter((e) =>
        matches(e, {
          query: "hitter",
          sports: "Baseball",
          roles: "Hitter",
          category: "ANTICIPATE",
        }),
      )
      .map((e) => e.name),
    ["Hitter take decision"],
  );
});
test("age, level, role, location, restricted equipment and time matrix", () => {
  for (const [sport, list] of Object.entries(roles))
    for (const role of list.split(" "))
      for (const place of places)
        for (const [i, age] of [9, 12, 18].entries())
          for (const minutes of [10, 30, 60]) {
            const p = {
              ...initial,
              sport,
              role,
              age,
              experience: levels[i],
              place,
              minutes,
              gear: [],
              exclude: ["hip"],
            };
            if (["Basketball", "Volleyball"].includes(sport) && age < 12) {
              assert.throws(() => workout(p));
              continue;
            }
            const a = workout(p);
            assert.equal(issue(a, p), "");
            assert.ok(total(a) <= minutes * 60);
            for (const x of a) {
              const e = byId[x.id];
              assert.ok(
                e.age <= age &&
                  e.places.includes(place) &&
                  e.gear === "Bodyweight" &&
                  e.pattern !== "hip",
              );
            }
          }
});
test("pain stops generation and low energy reduces demand", () => {
  assert.throws(() => workout({ ...initial, ready: "Pain or injury" }));
  for (const x of workout({ ...initial, ready: "Low energy" })) {
    assert.equal(x.sets, 1);
    assert.equal(x.variation, 0);
    assert.ok(!byId[x.id].loaded);
  }
  assert.ok(!eligible(byId["bounce-read"], { ...initial, gear: ["Ball"] }));
  const a = workout(initial);
  a[0].variation = 2;
  assert.match(issue(a, initial), /approval/);
});
test("weeks, recovery, variation and independent edits", () => {
  for (const weeks of [2, 3, 4, 5, 6]) {
    const p = { ...initial, weeks, games: ["Fri"], practice: ["Tue"] };
    const seed = build(initial).sessions[0];
    seed.items[0].note = "slow";
    seed.note = "repeat";
    const a = build(p, true, seed);
    assert.equal(a.sessions.length, 2 * weeks);
    assert.deepEqual(a.sessions[0].items, seed.items);
    assert.equal(a.sessions[1].p.recovery, "Light");
    assert.notDeepEqual(a.sessions[0].items, a.sessions[2].items);
    a.sessions[0].items[0].note = "";
    assert.equal(seed.items[0].note, "slow");
  }
});
import { homeOption } from "../src/rules.js";
test("short home sessions require opt-in and keep approved prescriptions", () => {
  const p = { ...initial, place: "Home", gear: [] };
  const items = workout(p);
  assert.deepEqual(homeOption(items, p), []);
  const subset = homeOption(items, { ...p, shortHome: true });
  assert.ok(
    subset.length >= 3 &&
      total(subset) <= 600 &&
      subset.every((x) => items.includes(x)),
  );
  assert.deepEqual(
    homeOption(items, { ...p, shortHome: true, ready: "Pain or injury" }),
    [],
  );
});
test("recovery intent overrides power and lower priority strength goals", () => {
  const p = { ...initial, goal: "Recovery", focus: "EXPLODE" };
  assert.ok(
    workout(p).every(
      (x) => !byId[x.id].loaded && byId[x.id].intensity !== "Brisk",
    ),
  );
});

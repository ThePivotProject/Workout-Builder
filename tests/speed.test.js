import test from "node:test";
import assert from "node:assert/strict";
import { speed, speedPlan } from "../src/speed.js";
import { byId } from "../src/library.js";
import { issue, total } from "../src/rules.js";
test("six independent speed sessions fit 45–60 minutes and youth rules", () => {
  assert.equal(speed.length, 6);
  for (const row of speed)
    for (const age of [12, 14, 18])
      for (const level of ["Intermediate", "Advanced"]) {
        const plan = speedPlan(row, age, level);
        const { items, p } = plan.sessions[0];
        assert.equal(issue(items, p), "");
        assert.ok(total(items) >= 2700 && total(items) <= 3600);
        assert.equal(
          items.filter((x) => byId[x.id].category === "EXPLODE").length,
          2,
        );
        assert.ok(
          items.some((x) =>
            [
              "forearm-plank",
              "side-plank",
              "bear-hover",
              "airplane-hold",
              "knee-drive-freeze",
            ].includes(x.id),
          ),
        );
        assert.ok(
          items.every((x) => byId[x.id].space <= (p.place === "Gym" ? 10 : 25)),
        );
        assert.throws(() => speedPlan(row, 11));
        assert.throws(() => speedPlan(row, 15, "Beginner"));
      }
});

import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { generate, sports, dose } from "../src/curated.js";
import { byId } from "../src/library.js";
test("curated calendar, home eligibility, media and time budgets", () => {
  for (const sport of sports)
    for (const days of [2, 3])
      for (const weeks of [0, 2, 4, 6])
        for (const input of [
          "",
          "strong quads and weak hip mobility",
          "softball pitcher, stability and vertical jump",
          "baseball infielder, slow first step",
          "dumbbells and bands",
        ]) {
          const plan = generate({
            sport,
            days,
            weeks,
            input,
            minutes: 45,
            start: "2026-12-21",
          });
          assert.equal(Object.keys(plan.grid).length, weeks * days || 1);
          for (const rows of Object.values(plan.grid)) {
            assert.equal(rows.length, 5);
            if (input.includes("strong quads"))
              assert.equal(rows[2].home, "single-leg-bridge");
            for (const row of rows) {
              assert.ok(byId[row.home].places.includes("Home"), row.home);
              for (const id of [row.home, row.out])
                for (const i of [0, 1])
                  assert.ok(
                    existsSync("public/curated/" + id + "-" + i + ".jpg"),
                    id,
                  );
            }
            for (const min of [30, 45, 60])
              assert.equal(
                rows.reduce((n, r, i) => n + dose(r.home, i, min, 0).block, 0),
                min,
              );
          }
        }
});
test('gym and hybrid schedules select gym strength and retain home alternatives', () => {
  for (const environment of ['Gym', 'Hybrid']) {
    const p = generate({ sport:'Softball', days:3, weeks:2, input:'pitcher with strong quads', minutes:45, start:'2026-12-21', environment });
    assert.equal(p.grid[0][2].out, 'barbell-romanian-deadlift');
    assert.equal(p.grid[0][2].outside, true);
    assert.equal(p.grid[0][2].home, 'single-leg-bridge');
    assert.ok(p.lesson.load);
    if (environment === 'Hybrid') assert.equal(p.grid[2][0].setting, 'At Home / Outside');
  }
});

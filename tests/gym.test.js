import test from "node:test";
import assert from "node:assert/strict";
import {
  generateSession,
  gymSports,
  budgets,
  position,
  triggerTime,
} from "../src/gym-engine.js";
import { byId } from "../src/library.js";
test("every sport and duration fills each block exactly, including transitions", () => {
  for (const sport of gymSports)
    for (const [minutes, blocks] of Object.entries(budgets)) {
      const plan = generateSession(sport, minutes);
      let elapsed = 0;
      const totals = [0, 0, 0, 0];
      for (const slot of plan.slots) {
        assert.equal(slot.start, elapsed);
        assert.equal(position(plan, elapsed).slot, slot);
        assert.ok(byId[slot.id]?.action);
        elapsed += slot.duration;
        totals[slot.block] += slot.duration / 60000;
      }
      assert.equal(plan.total, elapsed);
      totals.forEach((v, i) => assert.ok(Math.abs(v - blocks[i]) < 1e-6));
      assert.equal(position(plan, elapsed).slot, undefined);
      assert.equal(
        Math.round(triggerTime(elapsed, () => 0)),
        Math.round(elapsed * 0.55),
      );
      assert.equal(
        Math.round(triggerTime(elapsed, () => 1)),
        Math.round(elapsed * 0.85),
      );
    }
});

export const divisions = ["12 & Under", "13 & Over"];
// Each row cycles through strength, power and agility in that order.
const flows = {
  Softball: [
    "split-squat glute-bridge",
    "side-toss scoop-toss",
    "drop-step ground-ball-funnel",
  ],
  Baseball: [
    "single-leg-rdl split-squat",
    "scoop-toss pivot-punch",
    "crossover-launch ground-ball-funnel",
  ],
  Basketball: [
    "side-lunge bodyweight-squat",
    "chest-pass squat-jump",
    "shuffle-stop backpedal-transition",
  ],
  Volleyball: [
    "split-squat calf-raise",
    "approach-jump snap-down",
    "lateral-shuffle shuffle-stop",
  ],
  "Adult Fitness": [
    "bodyweight-squat glute-bridge",
    "wall-push-off chest-pass",
    "lateral-shuffle step-jack",
  ],
};
export const gymSports = Object.keys(flows);
const warm = ["gate-opener", "knee-hug-walk", "hamstring-sweep", "a-march"];
const core = ["bird-dog", "dead-bug", "side-plank", "pallof-press"];
const cool = [
  "recovery-walk",
  "rib-breathing",
  "cross-body-stretch",
  "calf-stretch",
];
export const budgets = {
  30: [4, 20, 4, 2],
  45: [6, 30, 6, 3],
  60: [8, 40, 8, 4],
};
export const blockNames = [
  "Dynamic warm-up",
  "Strength, power & agility",
  "Core / finisher",
  "Cooldown",
];

export function generateSession(sport, minutes, random = Math.random) {
  const main = flows[sport].map((pair) => pair.split(" "));
  const pools = [warm, main, core, cool];
  const offsets = pools.map((pool) => Math.floor(random() * pool.length));
  const slots = [];
  let elapsed = 0;
  budgets[minutes].forEach((count, block) => {
    // Main movements repeat for two sets before changing equipment.
    for (let i = 0; i < count; i++) {
      const movement = Math.floor(i / 2);
      const lane = main[movement % main.length];
      const pool = pools[block];
      const id =
        block === 1
          ? lane[(Math.floor(movement / 3) + offsets[1]) % lane.length]
          : pool[(i + offsets[block]) % pool.length];
      const work = [45, 35, 40, 50][block];
      for (const recovery of [false, true]) {
        const duration = (recovery ? 60 - work : work) * 1000;
        slots.push({
          id,
          block,
          recovery,
          set: block === 1 ? (i % 2) + 1 : 0,
          duration,
          start: elapsed,
        });
        elapsed += duration;
      }
    }
  });
  return { slots, total: elapsed };
}
export function position(plan, ms) {
  const index = plan.slots.findIndex((s) => ms < s.start + s.duration);
  const slot = plan.slots[index];
  if (!slot) return {};
  const next = plan.slots
    .slice(index + 1)
    .find((s) => !s.recovery && s.id !== slot.id);
  return { slot, next };
}
export const triggerTime = (total, random = Math.random) =>
  total * (0.55 + 0.3 * random());
export const runTime = (cs) => (cs / 100).toFixed(2).padStart(5, "0") + "s";
export const minutesText = (ms) => {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

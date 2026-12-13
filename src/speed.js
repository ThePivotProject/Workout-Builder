import { byId } from "./library.js";
import { initial } from "./workout.js";
import { build } from "./program.js";
import { issue, prescription, total } from "./rules.js";
export const speed = [
  [
    "First three steps",
    "Field",
    "Push back from a still start. Let the torso rise gradually.",
    "glute-bridge heel-flick",
    "a-march kneeling-arm-drive a-skip",
    "knee-drive-freeze",
    "silent-start rhythm-break",
    "pogo-hops broad-jump",
    "two-point-start falling-start run-to-stick build-up",
    "forearm-plank",
    90,
  ],
  [
    "Lateral launch",
    "Gym",
    "Load the outside hip. Own the stop before crossing over.",
    "lateral-shift gate-opener",
    "a-march lateral-shuffle lateral-skip",
    "side-plank",
    "opposite-point mirror-shuffle",
    "skater-bound lateral-line-rebound",
    "crossover-launch shuffle-stop hip-flip v-cut",
    "airplane-hold",
    90,
  ],
  [
    "Elastic speed",
    "Field",
    "Stay tall at speed. Keep the jaw loose and feet quick.",
    "heel-flick hamstring-sweep",
    "ankling straight-leg-dribble a-skip",
    "bear-hover",
    "rhythm-break silent-start",
    "pogo-hops power-skip",
    "falling-start build-up float-zones curve-run",
    "side-plank",
    120,
  ],
  [
    "Brake and burst",
    "Gym",
    "Shorten the last steps. Restart only after a balanced stop.",
    "glute-bridge lateral-shift",
    "wall-drive a-march lateral-shuffle",
    "knee-drive-freeze",
    "traffic-lights number-compass",
    "squat-jump single-hop-stick",
    "run-to-stick shuffle-stop single-leg-brake shuttle-turn",
    "bear-hover",
    120,
  ],
  [
    "Turn and chase",
    "Field",
    "Read the cue before opening the hip. Accelerate along the new line.",
    "gate-opener lateral-shift",
    "a-march carioca lateral-skip",
    "airplane-hold",
    "delayed-echo opposite-point",
    "quarter-turn-jump diagonal-bound",
    "side-start drop-step curve-run build-up",
    "forearm-plank",
    120,
  ],
  [
    "Fast feet to flight",
    "Gym",
    "Change rhythm on cue. Drive a sharp first step without reaching.",
    "heel-flick glute-bridge",
    "wall-drive ankling a-skip",
    "bear-hover",
    "three-step-forecast rhythm-break",
    "split-catch power-skip",
    "crossover-launch hip-flip square-cut figure-eight",
    "side-plank",
    90,
  ],
];
export function speedPlan(row, age = 14, experience = "Intermediate") {
  const [name, place, cue, prep, tech, hold, reads, jumps, runs, finish, rest] =
    row;
  const p = {
    ...initial,
    name,
    age,
    experience,
    place,
    sport: "Speed and acceleration",
    role: "Sprinter",
    gear: ["Partner"],
    goal: "Acceleration",
    secondary: "Agility",
    focus: "MOVE",
    minutes: 60,
  };
  const plan = build(p, false, null, true),
    s = plan.sessions[0];
  const add = (ids, patch) => {
    for (const id of ids.split(" "))
      s.items.push({ ...prescription(byId[id], p), ...patch });
  };
  add(
    "step-jack ankle-rocks knee-hug-walk reverse-reach-lunge squat-to-reach shin-box-switches " +
      prep,
    {},
  );
  add(tech, {
    rest: rest === 120 ? 90 : 60,
    note: "Stay smooth for eight seconds. Build gradually.",
  });
  const iso = (id) =>
    add(id, {
      seconds: 20,
      rest: 60,
      note: "Hold steady and breathe. For one-sided holds switch sides on set two.",
    });
  iso(hold);
  add(reads, {
    rest: 60,
    note: "Coach varies the cue. Reset between decisions. Accuracy first.",
  });
  add(jumps, {
    rest,
    note: "Three total per set. Mirror the lead on set two. Land softly and stop if control slips.",
  });
  for (const id of runs.split(" ")) {
    const distance = ["curve-run", "float-zones", "build-up"].includes(id)
      ? "15 m at controlled speed, then coast for 10 m."
      : byId[id].space >= 25
        ? "Accelerate for up to 5 m. Ease down in the clear run-out."
        : "One short pattern, then walk back. Mirror on set two.";
    add(id, {
      rest: place === "Field" ? (rest === 120 ? 180 : 150) : 120,
      note:
        "One effort within eight seconds. " +
        distance +
        " Recover fully before repeating.",
    });
  }
  iso(finish);
  if (rest === 120)
    add("dead-bug", {
      seconds: 25,
      rest: 60,
      note: "Keep breathing as opposite limbs extend.",
    });
  add("recovery-walk hip-flexor-release rib-breathing", {});
  s.note =
    cue +
    " Use a clear " +
    Math.max(...s.items.map((x) => byId[x.id].space)) +
    " m lane with room to stop. Stop for pain or loss of speed or control.";
  const warning = issue(s.items, p);
  if (warning)
    throw Error(
      warning + s.items.filter((x) => issue([x], p)).map((x) => x.id),
    );
  return plan;
}
export const minutes = (plan) => Math.ceil(total(plan.sessions[0].items) / 60);

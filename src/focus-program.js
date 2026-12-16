import { byId } from "./library.js";
import { initial } from "./workout.js";
import { eligible, prescription, cost } from "./rules.js";
import { today } from "./dates.js";
import { goalCards } from "./focus-goals.js";
export { goalCards };
export const sportDrills = {
  Baseball:
    "standing-pivots stride-line-shadow-throw cross-body-stretch drop-step",
  Softball: "hip-flip gate-opener lateral-shift dry-swing-checkpoint",
  Basketball: "step-jack lateral-shift shuffle-stop chest-pass",
  Volleyball: "wall-slide calf-raise snap-down approach-jump",
};
export const phases = [
  "Foundation & Movement Mechanics",
  "Progressive Overload & Explosive Output",
  "Peak Performance & Sport-Specific Conditioning",
];
export const divisions = ["12 & Under", "13 & Over"];
export function facilityDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Detroit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function shiftDay(start, offset) {
  const d = new Date(start + "T12:00:00");
  d.setDate(d.getDate() + offset);
  return today(d);
}
export function exerciseOptions(session, goal) {
  const ids = [
    ...new Set(
      (
        goalCards[goal][2] +
        " " +
        sportDrills[session.p.sport] +
        " gate-opener ankle-rocks arm-circles dead-bug glute-bridge rib-breathing calf-stretch recovery-walk wall-slide"
      ).split(" "),
    ),
  ];
  return ids.map((id) => byId[id]).filter((e) => e && eligible(e, session.p));
}
export function dose(e, p, goal, phase) {
  const x = prescription(e, p),
    young = p.age < 13;
  const work = ["Faster", "Quicker"].includes(goal)
    ? 8
    : goal === "Stronger"
      ? 20
      : 30;
  const recovery = {
    Faster: 75,
    Quicker: 60,
    Stronger: 50,
    "Endurance & Stamina": 25,
  }[goal];
  const sets = young ? 1 : Math.min(e.sets, 2 + (phase > 0 ? 1 : 0));
  return {
    ...x,
    sets,
    rest: Math.max(e.rest, recovery + (young ? 15 : 0) - (phase === 2 ? 5 : 0)),
    reps: e.reps
      ? Math.min(
          e.reps,
          (young ? 4 : 6) + phase + (goal === "Endurance & Stamina" ? 3 : 0),
        )
      : 0,
    seconds: e.reps ? 0 : Math.min(e.seconds || work, work + phase * 3),
    category: e.category,
  };
}
export function makeProgram(
  {
    primaryGoal,
    sport,
    ageDivision,
    weeks = 4,
    days = 3,
    minutes = 30,
    startDate = facilityDay(),
    location = "In-Facility",
  },
  seed,
) {
  if (
    !goalCards[primaryGoal] ||
    !sportDrills[sport] ||
    !divisions.includes(ageDivision)
  )
    throw Error("Choose a goal, sport and age division.");
  if (
    ![30, 45, 60].includes(minutes) ||
    !(
      (weeks === 1 && days === 1) ||
      (weeks >= 2 && weeks <= 6 && days >= 2 && days <= 5)
    )
  )
    throw Error("Choose supported program settings.");
  const p = {
    ...initial,
    sport,
    age: ageDivision === divisions[0] ? 9 : 13,
    role: "Athlete",
    experience: ageDivision === divisions[0] ? "Beginner" : "Intermediate",
    days,
    weeks,
    minutes,
    place: location === "In-Facility" ? "Gym" : "Field",
    gear: location === "In-Facility" ? initial.gear : [],
  };
  const plan = {
    id: crypto.randomUUID(),
    name: sport + " · " + primaryGoal,
    primaryGoal,
    sport,
    ageDivision,
    weeks,
    days,
    minutes,
    startDate,
    program: weeks > 1,
    p,
    objectives: [],
    sessions: [],
  };
  for (let w = 0; w < weeks; w++) {
    const phase = Math.floor(w / 2);
    plan.objectives.push(phases[phase]);
    for (let j = 0; j < days; j++) {
      if (seed && !w && !j) {
        plan.sessions.push(structuredClone(seed));
        continue;
      }
      const date = shiftDay(startDate, 7 * w + Math.floor((7 * j) / days));
      const session = {
        date,
        day: new Date(date + "T12:00:00").toLocaleDateString("en-US", {
          weekday: "short",
        }),
        week: w,
        phase: phases[phase],
        location,
        goal: primaryGoal,
        p,
        items: [],
      };
      const pool = exerciseOptions(session, primaryGoal);
      const matches = (list) =>
        list
          .split(" ")
          .map((id) => pool.find((e) => e.id === id))
          .filter(Boolean);
      const focused = matches(goalCards[primaryGoal][2]),
        specific = matches(sportDrills[sport]);
      const rotate = (list, n) => [
        ...list.slice(n % list.length),
        ...list.slice(0, n % list.length),
      ];
      const order = [
        ...matches("ankle-rocks"),
        ...rotate(focused, w + j).slice(
          0,
          minutes === 30 ? 2 : minutes === 45 ? 3 : 4,
        ),
        ...rotate(specific, w + j).slice(0, 2),
        ...matches("dead-bug rib-breathing"),
      ];
      session.items = [...new Set(order)].map((e) =>
        dose(e, p, primaryGoal, phase),
      );
      plan.sessions.push(session);
    }
  }
  return plan;
}
export function practiceTime(plan, session) {
  return Math.max(
    0,
    plan.minutes * 60 - session.items.reduce((sum, i) => sum + cost(i), 0),
  );
}

// Allocate the time outside the prescribed sets to warm-up, sport skill and cooldown.
export function skillBlocks(settings, session) {
  const remaining = practiceTime(settings, session);
  const warm = Math.min(360, Math.floor(remaining / 4)),
    cool = Math.min(300, Math.floor(remaining / 5));
  const skill = {
    Baseball:
      "Rehearse a fielding approach and step toward the throwing target.",
    Softball:
      "Walk through a ready stance, lateral fielding step and balanced transfer.",
    Basketball:
      "Practice a controlled pivot, change of direction and balanced stop.",
    Volleyball:
      "Rehearse approach footwork, then reset into a balanced ready position.",
  }[settings.sport];
  return [
    [
      warm,
      "Dynamic warm-up",
      "Alternate an easy walk with the first movement at a comfortable pace.",
    ],
    [
      remaining - warm - cool,
      "Sport technique",
      skill + " Alternate short rehearsals with walking recovery.",
    ],
    [
      cool,
      "Cooldown",
      "Walk until breathing settles, then finish with comfortable mobility.",
    ],
  ];
}

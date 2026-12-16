import { courtSports } from "./training-tags.js";
import { library, phases, byId } from "./library.js";
import {
  eligible,
  prescription,
  total,
  cost,
  budget,
  gentle,
} from "./rules.js";
export const initial = {
  name: "",
  sport: "Softball",
  role: "Hitter",
  age: 14,
  experience: "Intermediate",
  goal: "Rotational power",
  secondary: "Strength",
  focus: "ANTICIPATE",
  place: "Gym",
  gear: ["Partner", "Bands", "Dumbbells"],
  minutes: 30,
  ready: "Ready",
  proximity: "Clear",
  exclude: [],
  weeks: 4,
  days: 2,
  practice: [],
  games: [],
  recovery: "Balanced",
};
export function workout(p, offset = 0) {
  if (p.ready === "Pain or injury")
    throw Error("Stop training. Review with a coach before resuming.");
  const pool = library.filter((e) => eligible(e, p));
  const items = [],
    limit = budget(p);
  function score(e) {
    const aims = [e.objective, e.target];
    return (
      (courtSports.includes(p.sport) && e.focus_tags.includes("plyometrics")
        ? 4
        : 0) +
      9 * aims.includes(p.goal) +
      5 * aims.includes(p.secondary) +
      6 * (e.category === p.focus) +
      7 * e.roles.includes(p.role) -
      6 * Number(!!e.specific && e.specific !== p.role) +
      2 * e.sports.includes(p.sport) -
      7 * items.filter((x) => byId[x.id].pattern === e.pattern).length
    );
  }
  function pick(cats) {
    const list = pool.filter(
      (e) =>
        cats.includes(e.category) &&
        !items.some((x) => x.id === e.id) &&
        total(items) + cost(prescription(e, p)) <= limit &&
        items.filter((x) => x.category === e.category).length <
          {
            EXPLODE: 2,
            MOVE: 2,
            BUILD: 4,
            RESET: 2,
            ANTICIPATE: 3,
            STABILIZE: 3,
            PRIME: 3,
          }[e.category],
    );
    list.sort((a, b) => score(b) - score(a));
    if (!list.length) return false;
    const close = list.filter((e) => score(e) >= score(list[0]) - 3);
    const e = close[offset % Math.min(5, close.length)];
    items.push({ ...prescription(e, p), category: e.category });
    return true;
  }
  // Build the standard six-movement session, while honoring the same
  // eligibility and time limits used by manual assignments.
  if (!gentle(p)) {
    const tagged = (tag) => (e) => e.focus_tags.includes(tag);
    const slots = courtSports.includes(p.sport)
      ? [
          (e) => e.category === "PRIME",
          tagged(p.sport === "Basketball" ? "deceleration" : "vertical_jump"),
          tagged(
            p.sport === "Basketball"
              ? "lateral_agility"
              : "shoulder_durability",
          ),
          tagged(p.sport === "Basketball" ? "vertical_jump" : "deceleration"),
          tagged("core_stability"),
          tagged(
            p.sport === "Basketball"
              ? "shoulder_durability"
              : "lateral_agility",
          ),
        ]
      : [
          (e) => e.category === "PRIME",
          (e) => e.category === "PRIME",
          (e) => e.category === "STABILIZE" && e.pattern === "core",
          (e) => e.category === "STABILIZE" && e.pattern === "core",
          (e) =>
            e.category === "BUILD" &&
            ["squat", "hinge", "push", "pull", "lunge"].includes(e.pattern),
          (e) => e.category === "MOVE" && ["cut", "brake"].includes(e.pattern),
        ];
    for (const matches of slots) {
      const candidates = pool.filter(
        (e) =>
          matches(e) &&
          !items.some((x) => x.id === e.id) &&
          (e.category !== "EXPLODE" ||
            items.filter((x) => x.category === "EXPLODE").length < 2),
      );
      candidates.sort((a, b) => score(b) - score(a));
      const affordable = candidates.filter(
        (e) => total(items) + cost({ ...prescription(e, p), sets: 1 }) <= limit,
      );
      if (!affordable.length) continue;
      const close = affordable.filter(
        (e) => score(e) >= score(affordable[0]) - 3,
      );
      const e = close[offset % Math.min(5, close.length)];
      items.push({ ...prescription(e, p), sets: 1, category: e.category });
    }
    // Add recommended sets only after reserving time for all movements.
    for (const item of items) {
      const recommended = prescription(byId[item.id], p).sets;
      while (item.sets < recommended) {
        item.sets++;
        if (total(items) > limit) {
          item.sets--;
          break;
        }
      }
    }
    if (!items.length)
      throw Error("No eligible movements. Review the selected limits.");
    return items;
  }
  pick(["PRIME"]);
  pick(["RESET"]);
  const main = phases.slice(1, -1);
  pick(main);
  pick(["STABILIZE"]);
  pick(["ANTICIPATE"]);
  if (p.minutes >= 20) pick(["PRIME"]);
  for (const cat of ["BUILD", "MOVE", "EXPLODE"])
    if (p.minutes >= 25 && !items.some((x) => x.category === cat)) pick([cat]);
  while (items.length < 6 && pick(phases)) {}
  if (!items.length)
    throw Error("No eligible movements. Review the selected limits.");
  return items.sort(
    (a, b) => phases.indexOf(a.category) - phases.indexOf(b.category),
  );
}

import { library, phases, byId } from "./library.js";
import { eligible, prescription, total, cost, budget } from "./rules.js";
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
  pick(["PRIME"]);
  pick(["RESET"]);
  const main = phases.slice(1, -1);
  pick(main);
  pick(["STABILIZE"]);
  pick(["ANTICIPATE"]);
  if (p.minutes >= 20) pick(["PRIME"]);
  for (const cat of ["BUILD", "MOVE", "EXPLODE"])
    if (p.minutes >= 25 && !items.some((x) => x.category === cat)) pick([cat]);
  while (pick(phases)) {}
  if (!items.length)
    throw Error("No eligible movements. Review the selected limits.");
  return items.sort(
    (a, b) => phases.indexOf(a.category) - phases.indexOf(b.category),
  );
}

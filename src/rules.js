import { distanceFor } from "./diamond.js";
import { byId, levels } from "./library.js";
export const gentle = (p) =>
  p.goal === "Recovery" ||
  p.ready === "Low energy" ||
  p.proximity !== "Clear" ||
  p.recovery === "Light";
export function eligible(e, p) {
  return (
    p.ready !== "Pain or injury" &&
    p.age >= e.age &&
    p.age <= 18 &&
    levels.indexOf(p.experience) >= levels.indexOf(e.difficulty) &&
    e.places.includes(p.place) &&
    (!e.diamondOnly || e.sports.includes(p.sport)) &&
    (e.gear === "Bodyweight" || p.gear.includes(e.gear)) &&
    (e.pattern !== "read" ||
      (p.gear.includes("Partner") &&
        (!e.specific || e.sports.includes(p.sport)))) &&
    !p.exclude.includes(e.pattern) &&
    !(
      gentle(p) &&
      (e.loaded ||
        ["MOVE", "EXPLODE", "BUILD"].includes(e.category) ||
        e.difficulty !== levels[0])
    )
  );
}
export function prescription(e, p) {
  const recovery =
    { Faster: 75, Quicker: 60, Stronger: 50, "Endurance & Stamina": 25 }[
      p.primaryGoal
    ] || 0;
  const reps = {
    Faster: 4,
    Quicker: 5,
    Stronger: 6,
    "Endurance & Stamina": 10,
  }[p.primaryGoal];

  return {
    id: e.id,
    ...(distanceFor[e.name] && { distance: distanceFor[e.name] }),
    sets: gentle(p) || p.age < 12 || p.experience === levels[0] ? 1 : e.sets,
    reps: reps && e.reps ? Math.min(reps, e.reps) : e.reps,
    seconds: e.seconds,
    rest: Math.max(e.rest, recovery),
    variation: gentle(p) ? 0 : 1,
    note: "",
  };
}
export const cost = (x) =>
  x.sets * (x.reps ? x.reps * 5 : x.seconds) + x.rest * (x.sets - 1) + 40;
export const total = (items) => items.reduce((a, x) => a + cost(x), 0);
export const budget = (p) =>
  60 *
  Math.min(
    p.minutes,
    gentle(p) ? 12 : p.age < 12 || p.experience === "Beginner" ? 20 : 60,
  );
export function issue(items, p) {
  if (!items.length) return "Add at least one exercise.";
  if (total(items) > budget(p))
    return "Over time budget. Shorten this session.";
  if (items.some((x, i) => items.findIndex((y) => y.id === x.id) !== i))
    return "Remove duplicate movements before assigning.";
  if (items.filter((x) => byId[x.id].category === "EXPLODE").length > 2)
    return "Limit explosive work to two drills.";
  for (const x of items) {
    const e = byId[x.id];
    if (!eligible(e, p))
      return e.name + " conflicts with session restrictions.";
    if (
      x.variation === 2 &&
      (!x.checked || gentle(p) || p.age < 12 || p.experience === "Beginner")
    )
      return "Challenge needs demonstrated control and coach approval.";
    if (
      x.sets > e.sets ||
      ((gentle(p) || p.age < 12 || p.experience === "Beginner") &&
        x.sets > 1) ||
      x.rest < e.rest ||
      x.reps > e.reps ||
      (!x.reps && x.seconds > e.seconds)
    )
      return "Reduce volume or restore recommended rest.";
  }
  return "";
}
// A shorter alternative can only draw from the existing signed-off home session.
export function homeOption(items, p) {
  if (!p.shortHome || p.place !== "Home" || issue(items, p)) return [];
  const allowed = items.filter(
    (x) => byId[x.id].gear === "Bodyweight" && x.variation !== 2,
  );
  const first = allowed.find((x) => byId[x.id].category === "PRIME");
  const last =
    allowed.find((x) => byId[x.id].category === "RESET") ||
    allowed.find((x) => x !== first && byId[x.id].category === "PRIME");
  if (!first || !last) return [];
  const result = [first, last];
  for (const x of allowed) {
    if (!["STABILIZE", "BUILD"].includes(byId[x.id].category)) continue;
    if (total(result) + cost(x) <= 600) result.splice(-1, 0, x);
  }
  return result.length > 2 ? result : [];
}

import { workout } from "./workout.js";
export const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function build(p, program = false, base = null, manual = false) {
  const name =
    p.name.trim() || p.sport + " " + (program ? "program" : "workout");
  const sessions = [],
    objectives = [];
  const available = [0, 3, 5, 1, 4, 2, 6].filter(
    (d) => !p.games.includes(weekDays[d]) && !p.practice.includes(weekDays[d]),
  );
  if (program && available.length < p.days)
    throw Error("Too few free days. Reduce frequency or adjust schedule.");
  const days = program ? available.slice(0, p.days).sort((a, b) => a - b) : [0];
  for (let w = 0; w < (program ? p.weeks : 1); w++) {
    objectives.push(
      w === 0
        ? "Establish comfortable technique"
        : w === p.weeks - 1
          ? "Consolidate and review control"
          : [
              "Repeat with steady alignment",
              "Read cues before moving",
              "Refine timing",
              "Recheck symmetry",
            ][w - 1],
    );
    for (const [i, d] of days.entries()) {
      const adjacent = (delta) => weekDays[(d + delta + 7) % 7];
      const light =
        program &&
        ([-1, 1].some((k) => p.games.includes(adjacent(k))) ||
          p.practice.includes(adjacent(-1)) ||
          days.includes((d + 6) % 7));
      const q = {
        ...p,
        goal: i % 2 ? p.secondary : p.goal,
        secondary: i % 2 ? p.goal : p.secondary,
        recovery: light ? "Light" : p.recovery,
      };
      const seed = base && !sessions.length;
      const items = seed
        ? structuredClone(base.items)
        : manual
          ? []
          : workout(q, w + i);
      sessions.push({
        week: w,
        day: program ? weekDays[d] : "Today",
        goal: q.goal,
        p: q,
        items,
        note: seed ? base.note : "",
      });
    }
  }
  return {
    schema_version: 2,
    audience_type: "youth",
    sport_tags: [p.sport],
    id: crypto.randomUUID(),
    name,
    program,
    p,
    objectives,
    sessions,
  };
}

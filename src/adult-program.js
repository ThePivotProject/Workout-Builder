import { byId } from "./library.js";
import { adultBlocks } from "./training-tags.js";

export function facilityDate(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function adultSession(day = facilityDate()) {
  const seed = Math.floor(Date.parse(day + "T12:00:00Z") / 86400000);
  const blocks = Object.entries(adultBlocks).map(([block, slots], phase) => {
    const stations = slots.map((choices, i) => {
      const id = choices[(seed + i + phase) % choices.length];
      if (!byId[id]?.audience_types.includes("adult"))
        throw Error("Unknown adult station");
      return {
        id,
        block,
        sets: 1,
        seconds: block === "circuit" ? 40 : 30,
        rest: block === "cooldown" ? 0 : 20,
      };
    });
    return block === "circuit" ? [...stations, ...stations] : stations;
  });
  return {
    name: "Adult / Parent Daily Workout",
    day,
    audience_type: "adult",
    sport_tags: [],
    items: blocks.flat(),
  };
}

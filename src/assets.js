// All missing entries resolve to explicit null positions. Never substitute unrelated photography.
const generated = "OpenAI ImageGen · generated for Workout Builder";
export const editorial = ["hero", "card0", "card1", "card2"].map((name) => ({
  file: name + ".webp",
  source: generated,
  rights: "Generated output, editorial interface use only",
}));
export const candidates = {
  "bodyweight-squat": ["demo0.webp", "demo1.webp"],
  "push-up": ["demo2.webp", "demo3.webp"],
};
export const approved = {};
export function media(id) {
  const entry = approved[id];
  if (
    entry?.reviewer &&
    entry.date &&
    entry.source &&
    entry.rights &&
    entry.start &&
    entry.finish
  )
    return { ...entry, status: "approved" };
  const pair = candidates[id];
  return pair
    ? {
        start: "review/" + pair[0],
        finish: "review/" + pair[1],
        source: generated,
        rights: "Generated output, withheld for technique review",
        status: "pending",
      }
    : {
        start: null,
        finish: null,
        source: null,
        rights: null,
        status: "missing",
      };
}

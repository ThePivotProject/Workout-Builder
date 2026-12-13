// All missing entries resolve to explicit null positions. Never substitute unrelated photography.
const generated = "OpenAI ImageGen · generated for Workout Builder";
export const editorial = ["hero", "card0", "card1", "card2"].map((name) => ({
  file: name + ".webp",
  source: generated,
  rights: "Generated output, editorial interface use only",
}));
for (const file of [
  "grit.webp",
  "grit-icon.png",
  "grit-180.png",
  "grit-192.png",
  "grit-512.png",
  "stadium.webp",
  "field.webp",
  "earned.webp",
])
  editorial.push({
    file,
    source: "Owner-supplied GRIT brand artwork",
    rights: "Provided for use in Workout Builder branding",
  });
export const candidates = {
  "glute-bridge": ["bridge0.webp", "bridge1.webp"],
  "bird-dog": ["bird0.webp", "bird1.webp"],
  "single-leg-rdl": ["hinge0.webp", "hinge1.webp"],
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

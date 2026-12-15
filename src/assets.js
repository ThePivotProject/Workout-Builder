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
for (const file of [
  "learn/anatomy-baseball-catching.webp",
  "learn/anatomy-baseball-fielding.webp",
  "learn/anatomy-baseball-hitting.webp",
  "learn/anatomy-baseball-pitching.webp",
  "learn/anatomy-softball-catching.webp",
  "learn/anatomy-softball-fielding.webp",
  "learn/anatomy-softball-hitting.webp",
  "learn/anatomy-softball-pitching.jpg",
  "learn/anatomy-speed-acceleration.webp",
  "learn/anatomy-speed-cutting.webp",
  "learn/anatomy-speed-sprint.webp",
])
  editorial.push({
    file,
    source: "ThePivotProject/GRIT 960dccf · images",
    rights: "Owner-supplied anatomy reference for LEARN only",
  });
editorial.push(
  { file: "circuit-gym-1.webp", source: "Google Drive 11KTqG4OUjqccE-1VAs--nfszFhSzrnHs", rights: "Owner-supplied gym setup photograph" },
  { file: "circuit-gym-2.webp", source: "Google Drive 131mucSZW1Bb75JsOAYdo0JfB9jDzVsKm", rights: "Owner-supplied gym setup photograph" }
);

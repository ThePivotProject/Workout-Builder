// All missing entries resolve to explicit null positions. Never substitute unrelated photography.
const generated = "OpenAI ImageGen · generated for Workout Builder";
export const editorial = ["hero", "card0", "card1", "card2"].map((name) => ({
  file: name + ".webp",
  source: generated,
  rights: "Generated output, editorial interface use only",
}));
for (const file of [
  "grit.webp",
  "athlete-home-background.png",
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
  "bodyweight-squat": ["bodyweight-squat-start.webp", "bodyweight-squat-finish.webp"],
  "goblet-squat": ["goblet-squat-start.webp", "goblet-squat-finish.webp"],
  "split-squat": ["split-squat-start.webp", "split-squat-finish.webp"],
  "walking-lunge": ["walking-lunge-start.webp", "walking-lunge-finish.webp"],
  "side-lunge": ["side-lunge-start.webp", "side-lunge-finish.webp"],
  "step-up": ["step-up-start.webp", "step-up-finish.webp"],
  "lateral-step-down": ["lateral-step-down-start.webp", "lateral-step-down-finish.webp"],
  "calf-raise": ["calf-raise-start.webp", "calf-raise-finish.webp"],
  "tibialis-raise": ["tibialis-raise-start.webp", "tibialis-raise-finish.webp"],
  "wall-sit": ["wall-sit-start.webp", "wall-sit-finish.webp"],
  "romanian-deadlift": ["romanian-deadlift-start.webp", "romanian-deadlift-finish.webp"],
  "barbell-romanian-deadlift": ["barbell-romanian-deadlift-start.webp", "barbell-romanian-deadlift-finish.webp"],
  "single-leg-rdl": ["single-leg-rdl-start.webp", "single-leg-rdl-finish.webp"],
  "single-leg-bridge": ["single-leg-bridge-start.webp", "single-leg-bridge-finish.webp"],
  "hamstring-walkout": ["hamstring-walkout-start.webp", "hamstring-walkout-finish.webp"],
  "hip-abduction": ["hip-abduction-start.webp", "hip-abduction-finish.webp"],
  "adductor-lift": ["adductor-lift-start.webp", "adductor-lift-finish.webp"],
  "sumo-deadlift": ["sumo-deadlift-start.webp", "sumo-deadlift-finish.webp"],
  "donkey-kick": ["donkey-kick-start.webp", "donkey-kick-finish.webp"],
  "push-up": ["push-up-start.webp", "push-up-finish.webp"],
  "floor-press": ["floor-press-start.webp", "floor-press-finish.webp"],
  "half-kneeling-press": ["half-kneeling-press-start.webp", "half-kneeling-press-finish.webp"],
  "scaption": ["scaption-start.webp", "scaption-finish.webp"],
  "band-pressdown": ["band-pressdown-start.webp", "band-pressdown-finish.webp"],
  "bent-over-row": ["bent-over-row-start.webp", "bent-over-row-finish.webp"],
  "seated-band-row": ["seated-band-row-start.webp", "seated-band-row-finish.webp"],
  "reverse-fly": ["reverse-fly-start.webp", "reverse-fly-finish.webp"],
  "hammer-curl": ["hammer-curl-start.webp", "hammer-curl-finish.webp"],
  "dead-bug": ["dead-bug-start.webp", "dead-bug-finish.webp"],
  "bird-dog": ["bird-dog-start.webp", "bird-dog-finish.webp"],
  "forearm-plank": ["forearm-plank-start.webp", "forearm-plank-finish.webp"],
  "side-plank": ["side-plank-start.webp", "side-plank-finish.webp"],
  "bear-hover": ["bear-hover-start.webp", "bear-hover-finish.webp"],
  "shoulder-taps": ["shoulder-taps-start.webp", "shoulder-taps-finish.webp"],
  "pallof-press": ["pallof-press-start.webp", "pallof-press-finish.webp"],
  "bridge-march": ["bridge-march-start.webp", "bridge-march-finish.webp"],
  "fire-hydrant": ["fire-hydrant-start.webp", "fire-hydrant-finish.webp"],
  "airplane-hold": ["airplane-hold-start.webp", "airplane-hold-finish.webp"],
  "band-chop": ["band-chop-start.webp", "band-chop-finish.webp"],
  "side-toss": ["side-toss-start.webp", "side-toss-finish.webp"],
  "squat-jump": ["squat-jump-start.webp", "squat-jump-finish.webp"],
  "broad-jump": ["broad-jump-start.webp", "broad-jump-finish.webp"],
  "pogo-hops": ["pogo-hops-start.webp", "pogo-hops-finish.webp"],
  "skater-bound": ["skater-bound-start.webp", "skater-bound-finish.webp"],
  "drop-landing": ["drop-landing-start.webp", "drop-landing-finish.webp"],
  "farmer-carry": ["farmer-carry-start.webp", "farmer-carry-finish.webp"],
  "bear-crawl": ["bear-crawl-start.webp", "bear-crawl-finish.webp"],
  "glute-bridge": ["glute-bridge-start.webp", "glute-bridge-finish.webp"],
  "band-pull-apart": ["band-pull-apart-start.webp", "band-pull-apart-finish.webp"],
  "monster-walk": ["monster-walk-start.webp", "monster-walk-finish.webp"],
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

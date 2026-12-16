export const courtSports = ["Basketball", "Volleyball"];
const focuses = {
  vertical_jump: ["squat-jump", "approach-jump", "pogo-hops", "squat-to-reach"],
  plyometrics: ["squat-jump", "approach-jump", "skater-bound", "pogo-hops"],
  lateral_agility: [
    "lateral-shuffle",
    "skater-bound",
    "lateral-shift",
    "shuffle-stop",
  ],
  deceleration: [
    "shuffle-stop",
    "shuttle-turn",
    "snap-down",
    "split-stance-weight-shift",
  ],
  shoulder_durability: [
    "wall-slide",
    "external-rotation",
    "band-pull-apart",
    "scapular-glide",
  ],
  rotator_cuff: ["external-rotation"],
  core_stability: ["dead-bug", "bird-dog", "side-plank", "pallof-press"],
};
export const adultBlocks = {
  warmup: [
    ["step-jack", "squat-to-reach", "ankle-rocks"],
    ["arm-circles", "lateral-shift", "gate-opener", "wall-slide"],
  ],
  circuit: [
    ["bodyweight-squat", "split-squat"],
    ["bird-dog", "dead-bug", "forearm-plank"],
    ["glute-bridge", "bridge-march"],
    ["step-jack", "squat-to-reach"],
  ],
  cooldown: [
    ["calf-stretch", "cross-body-stretch"],
    ["rib-breathing", "crocodile-breathing"],
  ],
};
const adultIds = new Set(Object.values(adultBlocks).flat(2));
export function trainingTags(e) {
  const tags = Object.keys(focuses).filter((key) =>
    focuses[key].includes(e.id),
  );
  return {
    focus_tags: tags,
    sports: tags.length
      ? [...new Set([...e.sports, ...courtSports])]
      : e.sports,
    audience_types: adultIds.has(e.id) ? ["youth", "adult"] : ["youth"],
  };
}

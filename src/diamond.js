export const groups = {
  "Speed & Acceleration": [
    "Two point start",
    "Falling start",
    "Side start",
    "Build up",
    "Curve run",
    "Float zones",
    "Seated start",
  ],
  "Agility & Change of Direction": [
    "Drop step",
    "Crossover launch",
    "Shuttle turn",
    "Lateral shuffle",
    "Mirror shuffle",
    "Roll intercept",
    "Infield force call",
  ],
  "Arm Care & Throwing Mechanics": [
    "Wall slide",
    "Scapular glide",
    "External rotation",
    "Band pull apart",
    "Relay alignment",
    "Cross body stretch",
  ],
  "Hitting & Rotational Power": [
    "Standing pivots",
    "Band chop",
    "Side toss",
    "Pivot punch",
    "Open book",
  ],
  "Strength & Conditioning": [
    "Dead bug",
    "Bird dog",
    "Split squat",
    "Goblet squat",
    "Bodyweight squat",
    "Pallof press",
  ],
};
export const diamondCategory = Object.fromEntries(
  Object.entries(groups).flatMap(([group, names]) =>
    names.map((name) => [name, group]),
  ),
);
export function environment(e) {
  const facility = e.places.some((p) => ["Gym", "Cage"].includes(p));
  const outside =
    e.places.some((p) => ["Home", "Field", "Track"].includes(p)) &&
    !["Dumbbells", "Barbell", "Kettlebell", "Med ball", "Step"].includes(
      e.gear,
    );
  return facility && outside
    ? "Both"
    : outside
      ? "At-Home / Outside"
      : "In-Facility (My Space)";
}
export function locationOf(session) {
  return (
    session.location ||
    (session.p?.place === "Gym + Field / Cage" && session.p.place) ||
    (["Gym", "Cage"].includes(session.p?.place)
      ? "In-Facility"
      : ["Home", "Field", "Track"].includes(session.p?.place)
        ? "Outside / At-Home"
        : "Location not set")
  );
}
export const distanceFor = {
  "Home to first run-through": "60 ft",
  "Two point start": "10 yd",
  "Falling start": "10 yd",
  "Side start": "10 yd",
  "Build up": "20 yd",
  "Curve run": "60 ft",
  "Seated start": "10 yd",
  "Float zones": "20 yd",
};

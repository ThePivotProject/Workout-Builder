import { byId } from "./library.js";
import { speed } from "./speed.js";
import { sportAnatomy } from "./sports.js";
import { muscleLoad } from "./anatomy.js";
import { today } from "./dates.js";
export const sports = [
  "Softball",
  "Baseball",
  "Volleyball",
  "Basketball",
  "Soccer",
  "Football",
];
export const phases = ["Prime", "Stabilize", "Build", "Get gritty", "React"];
export function parse(input) {
  const t = input.toLowerCase().replaceAll("-", " ");
  const num = (s) =>
    ({ two: 2, three: 3, four: 4, six: 6 })[s] || Number(s) || undefined;
  return {
    environment: /\bhybrid\b|gym and (?:at )?home/.test(t)
      ? "Hybrid"
      : /\bgym\b/.test(t)
        ? "Gym"
        : /at home|outside|outdoors/.test(t)
          ? "At Home"
          : undefined,
    pain: /\b(pain|injur(?:y|ed)|rehab|surgery|hurt|sore)\b/.test(t),
    sport: sports.find((s) => t.includes(s.toLowerCase())),
    days: num(t.match(/\b(two|three|[23])\s*(?:days?|times|x)\b/)?.[1]),
    weeks: /single workout/.test(t)
      ? 0
      : num(t.match(/\b(two|four|six|[246])\s*weeks?/)?.[1]),
    minutes: /hour|60 min/.test(t)
      ? 60
      : /45 min|forty five/.test(t)
        ? 45
        : /30 min|thirty/.test(t)
          ? 30
          : undefined,
    jump: /jump|vertical|leap/.test(t),
    stable: /stabil|balance|wobbl/.test(t),
    hips: /hip mobility|tight hips|mobility/.test(t),
    pitch: /pitch|rotat|drive leg|hip drive/.test(t),
    fast: /first step|quick|speed|infielder|accelerat/.test(t),
    quads: /(strong|good|powerful) (?:\w+ )?quads|quads (?:are )?strong/.test(
      t,
    ),
    upper: /(good|strong) upper body|upper body is strong/.test(t),
    band: /\bbands?\b/.test(t),
    weight: /dumbbell|kettlebell/.test(t),
  };
}
export function generate({
  sport,
  minutes,
  days,
  weeks,
  input,
  start,
  environment = "At Home",
}) {
  const p = parse(input),
    jump = p.jump || ["Volleyball", "Basketball"].includes(sport),
    fast = p.fast || ["Football", "Soccer", "Baseball"].includes(sport);
  const goals = [
    [
      p.pitch,
      "Pitching: Hip Drive & Rotation",
      "drive your hips toward the target before rotating",
    ],
    [
      p.stable,
      "Fix: Single-Leg Stability",
      "balance on one foot for a steadier landing",
    ],
    [
      jump,
      "Target: Vertical Jump",
      "push tall and land softly to build jump control",
    ],
    [p.hips, "Fix: Hip Mobility", "open your hips for a smoother stride"],
    [fast, "Target: First Step", "push the ground back to accelerate faster"],
  ].filter((g) => g[0]);
  if (!goals.length)
    goals.push([
      true,
      "Target: Strength",
      "build strong hips for more controlled changes of direction",
    ]);
  const tags = [
    ...goals.map((g) => g[1]),
    ...(p.quads ? ["Maintain: Quads"] : []),
    ...(p.upper ? ["Maintain: Upper Body"] : []),
    weeks ? days + "x/Wk " + environment : "Single • " + environment,
  ];
  const strengths = [p.quads && "quads", p.upper && "upper body"]
    .filter(Boolean)
    .join(" and ");
  const intro = strengths
    ? "Build on your strong " + strengths + " for " + sport.toLowerCase() + "!"
    : "Let’s build a stronger base for " + sport.toLowerCase() + ".";
  const note =
    intro +
    " Work to " +
    goals
      .slice(0, 2)
      .map((g) => g[2])
      .join(" and ") +
    ". " +
    (p.jump && !goals.slice(0, 2).some((g) => g[1].includes("Vertical"))
      ? "Push tall and land softly to improve your jump."
      : "Keep each rep smooth and controlled.");
  const theme = p.pitch
    ? 4
    : p.fast
      ? 0
      : p.jump
        ? 3
        : p.stable
          ? 1
          : jump
            ? 5
            : 0;
  const sheet = speed[theme];
  const grid = {};
  const offset = (new Date(start + "T12:00").getDay() + 6) % 7;
  const dates = weeks ? (days === 3 ? [0, 2, 4] : [0, 3]) : [offset];
  const first = new Date(start + "T12:00");
  first.setDate(first.getDate() - offset);
  for (let w = 0; w < (weeks || 1); w++)
    dates.forEach((day, n) => {
      const alt = (n + w) % 2,
        lateral = p.pitch || p.stable || sport === "Soccer";
      const prime =
        p.hips || p.pitch || sheet[3].includes("gate-opener")
          ? "gate-opener"
          : "glute-bridge";
      const gymDay =
        environment === "Gym" || (environment === "Hybrid" && n % 2 === 0);
      const strength =
        p.quads || p.upper || p.stable || p.pitch
          ? "single-leg-bridge"
          : p.weight || gymDay
            ? "goblet-squat"
            : "bodyweight-squat";
      // Use the speed sheet's explosive and sprint slots, limited to photographed drills.
      const powerPool = sheet[7]
        .split(" ")
        .filter((id) =>
          [
            "skater-bound",
            "broad-jump",
            "diagonal-bound",
            "squat-jump",
            "power-skip",
          ].includes(id),
        );
      const power = p.jump
        ? "squat-jump"
        : p.fast
          ? "broad-jump"
          : alt && lateral
            ? "skater-bound"
            : powerPool[0] || "broad-jump";
      const react = p.fast
        ? "two-point-start"
        : p.pitch
          ? "carioca"
          : fast
            ? "two-point-start"
            : power === "power-skip"
              ? "carioca"
              : "power-skip";
      const pairs = [
        [prime, prime === "gate-opener" ? "glute-bridge" : "gate-opener"],
        [
          lateral || alt ? "side-plank" : "forearm-plank",
          lateral || alt ? "forearm-plank" : "side-plank",
        ],
        [
          strength,
          gymDay
            ? "barbell-romanian-deadlift"
            : p.band && !p.upper
              ? "band-pull-apart"
              : strength === "single-leg-bridge"
                ? "walking-lunge"
                : "single-leg-bridge",
        ],
        [
          strength === "bodyweight-squat" ? "glute-bridge" : "bodyweight-squat",
          power,
        ],
        ["step-up", react],
      ];
      grid[w * 7 + day] = pairs.map(([home, out], i) => ({
        home,
        out,
        outside:
          i >= 3 || (i === 2 && (gymDay || (!!alt && !p.quads && !p.upper))),
        setting: gymDay ? "Gym" : "At Home / Outside",
        why: [
          p.hips || p.pitch
            ? "Free up the hips so your drive leg can move forward."
            : "Prepare your hips to push against the ground.",
          "A steady trunk keeps your hips level over one leg.",
          p.quads
            ? "Balance strong quads with hip extension and single-leg control."
            : "Build a stronger base for your " +
              sport.toLowerCase() +
              " stance.",
          jump
            ? "Practice absorbing force before the next vertical jump."
            : "Control the landing so you can change direction safely.",
          p.pitch
            ? "Keep your hips moving toward the target as you turn."
            : fast
              ? "React to a clap and push back for three quick steps."
              : "React to a clap with a quick, tall knee drive.",
        ][i],
      }));
    });
  const learnSport = ["Softball", "Baseball"].includes(sport)
    ? sport.toLowerCase()
    : "speed";
  const learnMove =
    learnSport === "speed" ? "acceleration" : p.pitch ? "pitching" : "fielding";
  const lesson = sportAnatomy[learnSport].movements[learnMove];
  return {
    environment,
    lesson: {
      title: sportAnatomy[learnSport].title + " • " + lesson.title,
      load: lesson.load,
      watch: lesson.compensation,
      prevention: muscleLoad.glutes[0],
    },
    sport,
    minutes,
    days,
    weeks,
    tags,
    note,
    grid,
    monday: today(first),
    speed: sheet[0],
  };
}
export function dose(id, i, minutes, w) {
  const e = byId[id],
    level = [30, 45, 60].indexOf(minutes);
  const sets = [1, 2, 2, 2, 2][i] + level + (i === 2 && w % 3 === 1 ? 1 : 0);
  const count =
    i >= 3 &&
    id !== "step-up" &&
    id !== "bodyweight-squat" &&
    id !== "glute-bridge"
      ? id === "two-point-start"
        ? 1
        : id === "carioca"
          ? "8s"
          : 2 + Math.min(1, level)
      : e.reps
        ? Math.min(10, 5 + level * 2 + (w % 2))
        : 20 + level * 5 + "s";
  return {
    sets,
    count,
    rest: Math.max(e.rest, i >= 3 ? 90 : 30),
    block: [
      [5, 5, 8, 6, 6],
      [7, 8, 12, 9, 9],
      [9, 10, 17, 12, 12],
    ][level][i],
  };
}

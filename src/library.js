import { trainingTags } from "./training-tags.js";
import { assignPillar, mixedSpace } from "./pillars.js";
import { transfer } from "./coaching.js";
import { rows } from "./drills.js";
export const roles = {
  Softball: "Pitcher Hitter Catcher Infielder Outfielder",
  Baseball: "Pitcher Hitter Catcher Infielder Outfielder",
  Basketball: "Guard Wing Center",
  Volleyball: "Setter Outside Middle Libero",
  Football: "Quarterback Receiver Defender",
  "Track and field": "Sprinter Jumper",
  "General athletic performance": "Athlete",
  "Speed and acceleration": "Sprinter",
  "Change of direction": "Defender",
};
export const sports = Object.keys(roles),
  levels = ["Beginner", "Intermediate", "Advanced"],
  variations = ["SCALE IT BACK", "STANDARD", "GET GRITTY"],
  places = ["Gym", "Home", "Track", "Field", "Cage", mixedSpace],
  goals = [
    "Strength",
    "Acceleration",
    "Rotational power",
    "Agility",
    "Decision making",
    "Control",
    "Mobility",
    "Recovery",
  ];
export const phases = [
  "PRIME",
  "STABILIZE",
  "ANTICIPATE",
  "EXPLODE",
  "MOVE",
  "BUILD",
  "RESET",
];
const patterns = {
  ankle: "Calves|Foot muscles|Keep heel aligned|Rolling out|Control|Sprinter",
  hip: "Glutes|Hip rotators|Keep belt level|Pelvis rolling|Mobility|Catcher",
  hinge: "Hamstrings|Glutes|Send hips back|Rounding back|Acceleration|Pitcher",
  rotate:
    "Obliques|Glutes|Rotate smoothly|Forcing low back|Rotational power|Hitter",
  shoulder:
    "Rotator cuff|Upper back|Relax neck|Shrugging|Mobility|Pitcher Quarterback",
  push: "Chest|Triceps|Stack ribs over hips|Flaring elbows|Strength|Defender",
  pull: "Upper back|Biceps|Draw shoulders down|Jerking|Strength|Outfielder",
  stride: "Hip flexors|Calves|Keep toes up|Overstriding|Acceleration|Sprinter",
  lunge: "Quads|Glutes|Track knee over toes|Knee collapse|Agility|Infielder",
  core: "Abdominals|Obliques|Breathe behind brace|Arching|Control|Quarterback",
  squat: "Quads|Glutes|Keep whole foot heavy|Heels lifting|Strength|Catcher",
  balance: "Glutes|Calves|Use a steady gaze|Locked knees|Control|Pitcher",
  land: "Quads|Hamstrings|Absorb quietly|Stiff landing|Control|Jumper",
  jump: "Glutes|Calves|Land softly over midfoot|Knees caving|Acceleration|Jumper Outfielder",
  throw:
    "Shoulders|Triceps|Finish balanced|Overarching|Rotational power|Quarterback",
  run: "Glutes|Hamstrings|Push behind you|Reaching ahead|Acceleration|Sprinter Receiver",
  cut: "Glutes|Adductors|Lower hips before turn|Twisting planted knee|Agility|Receiver Infielder",
  brake: "Quads|Glutes|Shorten steps early|Leaning back|Agility|Defender",
  read: "Hip stabilizers|Calves|Scan before committing|Guessing early|Decision making|Defender",
  breath: "Diaphragm|Abdominals|Soften jaw|Holding breath|Recovery|Athlete",
};
const starts = {
  seat: "Sit tall on the floor",
  floor: "Sit with knees bent and feet wide",
  quad: "Hands under shoulders, knees under hips",
  back: "Lie face up, knees bent",
  side: "Lie on one side with hips stacked",
  front: "Lie face down",
  wall: "Stand within reach of a sturdy wall",
  plank: "High plank with hands beneath shoulders",
  split: "Stagger feet about one stride apart",
  kneel: "One knee padded, opposite foot forward",
};
const reads =
  "Hitter Pitcher Catcher Infielder Outfielder Infielder Outfielder Quarterback Receiver Defender Defender Quarterback Sprinter Sprinter".split(
    " ",
  );
const baseLibrary = rows
  .trim()
  .split("#")
  .slice(1)
  .flatMap((section) => {
    const [category, ...lines] = section.trim().split("\n");
    return lines.map((line, i) => {
      const [title, action, easy, hard] = line.split("|"),
        [key, ...parts] = title.split(" "),
        name = parts.join(" "),
        [type, pose] = key.split(":"),
        [pattern, g] = type.split("+");
      const reactive = pattern === "read",
        specific = reactive && reads[i - 14],
        gear = g?.replace("_", " ") || (reactive ? "Partner" : "Bodyweight");
      const [primary, secondary, cue, mistake, target, role] =
        patterns[pattern].split("|");
      const rolesHere = (specific || (reactive ? "Athlete" : role)).split(" "),
        sportsHere = sports.filter((s) =>
          rolesHere.some((r) => roles[s].split(" ").includes(r)),
        );
      const power = category === "EXPLODE",
        speed = category === "MOVE",
        loaded = ["Med ball", "Dumbbells", "Kettlebell", "Bands"].includes(
          gear,
        ),
        harder =
          power ||
          loaded ||
          ["run", "cut", "brake"].includes(pattern) ||
          (reactive && i >= 7);
      const space =
        gear === "Med ball"
          ? 15
          : pattern === "run"
            ? 25
            : ["cut", "brake"].includes(pattern)
              ? 10
              : reactive || speed || power || /walk|carry|crawl/i.test(name)
                ? 5
                : 2;
      const start =
        starts[pose] ||
        (reactive
          ? "Soft knees, eyes on partner in a separate lane"
          : "Stand tall with feet hip width and knees soft");
      const finish = power
        ? "Settle in balance before resetting"
        : reactive
          ? "Freeze and explain the cue, then reset"
          : speed
            ? "Slow gradually to a balanced stop"
            : "Return slowly to setup and switch sides where applicable";
      const objective =
        {
          PRIME: "Mobility",
          STABILIZE: "Control",
          BUILD: "Strength",
          RESET: "Recovery",
        }[category] || target;
      const id = name.toLowerCase().replaceAll(" ", "-");
      return {
        specific,
        id,
        name,
        category,
        pattern,
        gear,
        primary,
        secondary,
        cue,
        mistake,
        roles: rolesHere,
        sports: sportsHere,
        space,
        places: ["Gym", "Home", "Track", "Field"].filter(
          (p) =>
            !(p === "Home" && space > 2) &&
            !(p === "Gym" && space > 15) &&
            (!["Track", "Field"].includes(p) ||
              (pose !== "wall" && !["Bands", "Step"].includes(gear))),
        ),
        start,
        action,
        finish,
        easy,
        hard,
        target,
        objective,
        loaded,
        age: harder ? 12 : 9,
        difficulty: levels[+harder],
        intensity:
          power || speed
            ? "Brisk"
            : category === "BUILD" || reactive
              ? "Moderate"
              : "Easy",
        benefit: transfer[pattern][0],
        prevention: transfer[pattern][1],
        safety:
          (loaded
            ? "Coach checks equipment and selects light resistance. "
            : "") +
          (reactive ? "Keep separate lanes. " : "") +
          "Allow " +
          space +
          " m clear. " +
          cue +
          " to limit compensation. Stop for pain or loss of form.",
        sets: ["RESET", "PRIME"].includes(category) ? 1 : 2,
        reps: power
          ? 3
          : category === "BUILD" && !/sit|carry|crawl/i.test(name)
            ? 6
            : 0,
        seconds: speed ? 8 : reactive ? 20 : 35,
        rest: power || speed ? 60 : category === "BUILD" ? 45 : 20,
      };
    });
  });
const specialty = [
  [
    "Romanian deadlift",
    "Barbell Romanian deadlift",
    "Barbell",
    "Lower Pull/Hinge",
    ["Gym"],
    "With a coach, stand holding a light training bar at the thighs",
    "Unlock knees and slide the bar close as hips travel back",
    "Stand tall with the bar over midfoot",
    "Bar drifting forward",
  ],
  [
    "Standing pivots",
    "Tee contact drill",
    "Bat and tee",
    "Hitting Mechanics",
    ["Field", "Cage"],
    "Set a ball on a tee near the front hip and clear the swing lane",
    "Stride softly, turn the hips and drive the ball toward the center of the net",
    "Hold a balanced finish before replacing the ball",
    "Reaching across the plate",
  ],
  [
    "Standing pivots",
    "Dry swing checkpoint",
    "Bodyweight",
    "Hitting Mechanics",
    ["Gym", "Field", "Cage", "Home"],
    "Take a batting stance with hands together and no bat",
    "Stride, turn the rear hip and pause with hands at imagined contact",
    "Turn through and hold balance on the lead leg",
    "Spinning the front foot before planting",
  ],
  [
    "Standing pivots",
    "Stride line shadow throw",
    "Bodyweight",
    "Throwing/Arm Care",
    ["Gym", "Field", "Cage", "Home"],
    "Stand sideways on a marked line with empty hands together",
    "Separate hands, step toward the target and slowly rotate into an easy shadow throw",
    "Finish balanced over the stride leg",
    "Stepping across the line",
  ],
  [
    "Lateral shuffle",
    "Ground ball funnel",
    "Ball",
    "Fielding/Footwork",
    ["Gym", "Field", "Cage"],
    "Place a ball on the floor a stride ahead",
    "Approach with short steps, lower hips and gather the ball in front with two hands",
    "Bring hands toward the chest and step toward a target",
    "Bending only from the waist",
  ],
  [
    "Two point start",
    "Home to first run-through",
    "Bodyweight",
    "Speed & Acceleration",
    ["Field"],
    "Mark first base and leave a clear slowdown lane beyond it",
    "From a batting stance turn toward first and accelerate through the marker",
    "Slow gradually beyond the base",
    "Braking before the marker",
  ],
].map(([base, name, gear, focus, places, start, action, finish, mistake]) => {
  const template = baseLibrary.find((e) => e.name === base);
  const bar = gear === "Barbell";
  return {
    ...template,
    id: name.toLowerCase().replaceAll(" ", "-"),
    name,
    gear,
    focus,
    places,
    start,
    action,
    finish,
    mistake,
    diamondOnly: !bar,
    sports: ["Baseball", "Softball"],
    roles: bar
      ? ["Athlete"]
      : ["Hitter", "Infielder", "Pitcher", "Outfielder", "Catcher"],
    sets: 2,
    reps: bar ? 6 : 4,
    rest: 60,
    cue: finish,
    easy: bar
      ? "Rehearse the hinge without the bar"
      : "Walk through one repetition and pause at each checkpoint",
    hard: "Repeat with the same precision after a coach checks the finish",
    safety: bar
      ? "Use a coach-selected training bar and supervised technique."
      : "Clear the lane before each repetition and stop for pain.",
    benefit: action,
    prevention: finish,
  };
});
export const library = [...baseLibrary, ...specialty].map((e) => {
  const playable = [...e.places];
  if (
    e.gear === "Bodyweight" &&
    e.space <= 5 &&
    e.places.includes("Field") &&
    !playable.includes("Cage")
  )
    playable.push("Cage");
  if (playable.some((place) => ["Gym", "Field", "Cage"].includes(place)))
    playable.push(mixedSpace);
  return assignPillar({ ...e, ...trainingTags(e), places: playable });
});
export const byId = Object.fromEntries(library.map((e) => [e.id, e]));
export const gearList = [...new Set(library.map((e) => e.gear))].slice(1);
export const matches = (e, f) =>
  Object.entries(f).every(
    ([k, v]) =>
      !v ||
      (k === "query"
        ? e.name
            .toLowerCase()
            .replaceAll("-", "")
            .includes(v.toLowerCase().trim().replaceAll("-", ""))
        : k === "muscle"
          ? [e.primary, e.secondary].includes(v)
          : k === "difficulty"
            ? levels.indexOf(e.difficulty) <= levels.indexOf(v)
            : k === "objective"
              ? [e.target, e.objective].includes(v)
              : Array.isArray(e[k])
                ? e[k].includes(v)
                : e[k] === v),
  );

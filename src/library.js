import { rows } from "./drills.js";
export const roles = {
  Softball: "Pitcher Hitter Catcher Infielder Outfielder",
  Baseball: "Pitcher Hitter Catcher Infielder Outfielder",
  Football: "Quarterback Receiver Defender",
  "Track and field": "Sprinter Jumper",
  "General athletic performance": "Athlete",
  "Speed and acceleration": "Sprinter",
  "Change of direction": "Defender",
};
export const sports = Object.keys(roles),
  levels = ["Beginner", "Intermediate", "Advanced"],
  variations = ["SCALE IT BACK", "STANDARD", "GET GRITTY"],
  places = ["Gym", "Home", "Track", "Field"],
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
export const library = rows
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
        places: places.filter(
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
        benefit:
          category === "RESET"
            ? "Ease out of training with controlled breathing"
            : reactive
              ? "Read early signals and choose a response before moving"
              : objective +
                " for " +
                rolesHere.join(" / ").toLowerCase() +
                " movement through " +
                pattern +
                " practice",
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
export const byId = Object.fromEntries(library.map((e) => [e.id, e]));
export const gearList = [...new Set(library.map((e) => e.gear))].slice(1);
export const matches = (e, f) =>
  Object.entries(f).every(
    ([k, v]) =>
      !v ||
      (k === "query"
        ? e.name.toLowerCase().includes(v.toLowerCase())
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

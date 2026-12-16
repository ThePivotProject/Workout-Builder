export const strength = "Strength & Gym-Based Training";
export const mechanics = "Mechanical & Team-Based Drills";
export const mixedSpace = "Gym + Field / Cage";
export const focusTags = {
  [strength]: [
    "Lower Push",
    "Lower Pull/Hinge",
    "Upper Push",
    "Upper Pull",
    "Rotational Power",
    "Core/Stability",
    "Plyometrics",
    "Conditioning",
    "Movement preparation",
  ],
  [mechanics]: [
    "Hitting Mechanics",
    "Throwing/Arm Care",
    "Fielding/Footwork",
    "Speed & Acceleration",
  ],
};
export function classify(e) {
  if (e.focus) return e.focus;
  if (e.pattern === "read" || ["cut", "brake"].includes(e.pattern))
    return "Fielding/Footwork";
  if (e.category === "MOVE") return "Speed & Acceleration";
  if (
    ["Wall slide", "External rotation", "Cross body stretch"].includes(e.name)
  )
    return "Throwing/Arm Care";
  if (["jump", "land"].includes(e.pattern)) return "Plyometrics";
  if (/carry|crawl/i.test(e.name)) return "Conditioning";
  if (e.pattern === "rotate" && ["BUILD", "EXPLODE"].includes(e.category))
    return "Rotational Power";
  if (e.category === "BUILD")
    return (
      {
        squat: "Lower Push",
        lunge: "Lower Push",
        ankle: "Lower Push",
        hip: "Lower Pull/Hinge",
        hinge: "Lower Pull/Hinge",
        push: "Upper Push",
        shoulder: "Upper Push",
        pull: "Upper Pull",
      }[e.pattern] || "Core/Stability"
    );
  return e.category === "STABILIZE" ? "Core/Stability" : "Movement preparation";
}
export function assignPillar(e) {
  const focus = classify(e);
  return {
    ...e,
    focus,
    pillar: focusTags[mechanics].includes(focus) ? mechanics : strength,
  };
}
export function prescriptionText(x) {
  return [x?.load && "Load " + x.load, x?.tempo && "Tempo " + x.tempo]
    .filter(Boolean)
    .join(" · ");
}

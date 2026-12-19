import { turfById } from "./turf-plan.js";
import { byId, variations } from "./library.js";
import { locationOf } from "./diamond.js";
import { skillBlocks } from "./focus-program.js";
import { prescriptionText } from "./pillars.js";

export function describePlan(plan) {
  const sessions = (plan.sessions || []).map((session, index) => {
    const items = (session.items || []).map((item) => {
      const exercise = byId[item.id] || turfById[item.id];
      const amount = item.reps
        ? `${item.reps} reps`
        : `${item.seconds || 0} sec`;
      return {
        name: exercise?.name || item.id || "Exercise",
        prescription: `${item.sets} sets × ${amount}${item.rest != null ? ` · ${item.rest}s rest` : ""}`,
        gear: exercise?.gear || "Equipment not specified",
        cues: [
          exercise?.start || exercise?.setup,
          exercise?.action,
          exercise?.finish,
          item.variation === 0
            ? exercise?.easy
            : item.variation === 2
              ? exercise?.hard
              : null,
        ].filter(Boolean),
        note: item.note || "",
        variation: Number.isInteger(item.variation)
          ? variations[item.variation]
          : "",
        distance: item.distance || "",
        details: prescriptionText(item),
      };
    });
    return {
      week: (session.week ?? 0) + 1,
      label: [session.date, session.day || `Day ${index + 1}`, session.goal]
        .filter(Boolean)
        .join(" · "),
      phase: session.phase || plan.objectives?.[session.week ?? 0] || "",
      location: locationOf(session),
      gear: [...new Set(items.map((item) => item.gear))],
      blocks:
        plan.primaryGoal && plan.sport && plan.minutes
          ? skillBlocks(plan, session)
          : [],
      items,
    };
  });
  const age =
    plan.ageDivision ||
    (Number.isFinite(Number(plan.p?.age)) && plan.p?.age != null
      ? Number(plan.p.age) <= 12
        ? "12 & Under"
        : "13 & Over"
      : "Not specified");
  const weeks = [...new Set(sessions.map((session) => session.week))].map(
    (week) => ({
      week,
      phase:
        plan.objectives?.[week - 1] ||
        sessions.find((session) => session.week === week)?.phase ||
        "",
    }),
  );
  return {
    name: plan.name || "Workout",
    focus:
      plan.primaryGoal ||
      plan.p?.primaryGoal ||
      plan.p?.goal ||
      sessions[0]?.label?.split(" · ").at(-1) ||
      "Not specified",
    sport: plan.sport || plan.p?.sport || "Not specified",
    age,
    sessions,
    weeks,
  };
}

export function overviewText(plan) {
  const overview = describePlan(plan);
  const lines = [
    "THE GRIT",
    overview.name,
    `Focus: ${overview.focus}`,
    `Sport: ${overview.sport}`,
    `Age division: ${overview.age}`,
  ];
  if (overview.weeks.length > 1) {
    lines.push("", "WEEKLY PROGRESSION");
    overview.weeks.forEach((week) =>
      lines.push(`Week ${week.week}${week.phase ? ` — ${week.phase}` : ""}`),
    );
  }
  overview.sessions.forEach((session) => {
    lines.push(
      "",
      `${overview.weeks.length > 1 ? `WEEK ${session.week} · ` : ""}${session.label}`,
      `${session.location} · Equipment: ${session.gear.join(", ") || "None listed"}`,
    );
    const blockLine = ([seconds, title, cue]) =>
      `${title} — ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} · ${cue}`;
    if (session.blocks.length) lines.push(blockLine(session.blocks[0]));
    session.items.forEach((item) => {
      lines.push(
        `• ${item.name} — ${item.prescription}${item.distance ? ` · ${item.distance}` : ""}`,
      );
      if (item.variation) lines.push(`  Variation: ${item.variation}`);
      if (item.details) lines.push(`  ${item.details}`);
      if (item.cues.length) lines.push(`  How to: ${item.cues.join(" · ")}`);
      if (item.note) lines.push(`  Note: ${item.note}`);
    });
    session.blocks.slice(1).forEach((block) => lines.push(blockLine(block)));
  });
  return lines.join("\n");
}

const escapeHTML = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
export function overviewHTML(plan, logo) {
  const title = escapeHTML(plan.name || "Workout");
  const text = escapeHTML(overviewText(plan));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>body{font:16px/1.5 system-ui,sans-serif;color:#171717;max-width:850px;margin:2rem auto;padding:0 1rem}header{background:#121415;padding:1rem;border-radius:8px}img{max-width:180px;max-height:80px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}h1{color:#d84c08}@media print{body{margin:0}header{print-color-adjust:exact}}</style></head><body><header><img src="${escapeHTML(logo)}" alt="The GRIT"></header><h1>${title}</h1><pre>${text}</pre></body></html>`;
}

import { checked, db, focusRpc, gritProgress } from "./auth";
import { facilityDay, shiftDay } from "./focus-program";
import { sessionDate } from "./dates";
const read = (key, fallback = []) =>
  JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
export async function householdAction(op, p = {}) {
  if (db) return checked(await db.rpc("grit_household", { op, p }));
  const teams = read("focus-demo-teams");
  if (op === "team") {
    teams.push({ ...p, id: crypto.randomUUID() });
    write("focus-demo-teams", teams);
  }
  if (op === "invite") return "DEMO-ONLY";
  return teams;
}
export async function getCalendar(target) {
  if (db) return focusRpc("grit_focus_today", { target });
  const athlete = target || "Demo athlete",
    day = facilityDay(),
    progress = read("focus-demo-progress", {}),
    reports = read("wb-reports");
  const rows = read("wb-assignments")
    .filter((a) => a.athlete === athlete)
    .flatMap((a) =>
      a.body.sessions.map((session, index) => {
        const date = sessionDate(a.body, session),
          state = progress[a.id + ":" + index] || {};
        return {
          date,
          id: a.id,
          index,
          session,
          name: a.body.name,
          source: a.source || "coach",
          daily: a.body.weeks === 1,
          settings: a.body,
          checks: state.checks || {},
          complete:
            !!state.complete ||
            reports.some(
              (r) =>
                r.assignment === a.id &&
                r.body.index === index &&
                r.body.ready === "Ready" &&
                !r.body.short &&
                session.items.every((_, i) => r.body.done?.[i] === "Completed"),
            ),
          superseded: a.superseded,
        };
      }),
    )
    .filter(
      (r) =>
        r.date >= shiftDay(day, -6) &&
        r.date <= shiftDay(day, 7) &&
        (!r.superseded || r.date < r.superseded),
    );
  return {
    athlete,
    day,
    profile: read("grit-fictional-profile", {}),
    history: reports
      .filter(
        (r) =>
          r.athlete === athlete && r.body.ready === "Ready" && !r.body.short,
      )
      .flatMap((r) => {
        const plan = read("wb-assignments").find(
            (a) => a.id === r.assignment,
          )?.body,
          session = plan?.sessions[r.body.index];
        return session?.items.every((_, i) => r.body.done?.[i] === "Completed")
          ? [
              {
                assignment: r.assignment,
                session_index: r.body.index,
                date: sessionDate(plan, session),
                name: plan.name,
              },
            ]
          : [];
      })
      .slice(0, 20),
    hold: reports.some(
      (r) =>
        r.body.ready === "Pain or injury" &&
        read("wb-assignments").some(
          (a) => a.id === r.assignment && a.athlete === athlete,
        ),
    ),
    rows: rows.filter(
      (r) =>
        r.source === "coach" ||
        !rows.some((c) => c.date === r.date && c.source === "coach"),
    ),
  };
}
export async function getAssignedPlan(target, entry) {
  if (db) return focusRpc("grit_focus_plan", { target, entry });
  const assignment = read("wb-assignments").find((item) => item.id === entry && item.athlete === (target || "Demo athlete"));
  if (!assignment) throw Error("Workout unavailable");
  return assignment.body;
}
export async function publishFocus(
  op,
  plan,
  { target = null, recipients = null, team = null } = {},
) {
  if (db)
    return focusRpc("grit_focus_publish", {
      op,
      plan,
      target,
      recipients,
      team,
    });
  const rows = read("wb-assignments"),
    ids = recipients || [target || "Demo athlete"];
  const existing = rows.find((a) => a.body.id === plan.id);
  if (existing) return existing.id;
  if (op !== "coach") {
    const calendar = await getCalendar(target);
    if (
      calendar.hold ||
      calendar.rows.some((r) => r.source === "coach" && r.date === calendar.day)
    )
      throw Error("Refresh the coach schedule.");
    const saved = calendar.rows.find((r) => r.date === calendar.day);
    if (saved && (op === "daily" || !saved.daily)) return saved.id;
  }
  if (op === "daily") {
    const profile = read("grit-fictional-profile", {});
    write("grit-fictional-profile", {
      ...profile,
      sport: profile.sport || plan.sport,
      ageDivision: profile.ageDivision || plan.ageDivision,
    });
  }
  for (const athlete of ids) {
    const a = {
      id: crypto.randomUUID(),
      athlete,
      source: op === "coach" ? "coach" : "auto_generated",
      body: plan,
    };
    if (op !== "daily")
      for (const old of rows.filter(
        (r) =>
          r.athlete === athlete &&
          r.source === "auto_generated" &&
          !r.superseded,
      )) {
        old.superseded = plan.startDate;
        if (op === "extend" && old.body.startDate === plan.startDate) {
          const progress = read("focus-demo-progress", {});
          progress[a.id + ":0"] = progress[old.id + ":0"] || {};
          write("focus-demo-progress", progress);
        }
      }
    rows.unshift(a);
  }
  write("wb-assignments", rows);
  return rows[0].id;
}
export async function recordSet(
  target,
  row,
  exercise,
  set_no,
  checked_value,
  finish = false,
) {
  if (db)
    return focusRpc("grit_focus_progress", {
      target,
      entry: row.id,
      idx: row.index,
      exercise,
      set_no,
      checked_value,
      finish,
    });
  const all = read("focus-demo-progress", {}),
    key = row.id + ":" + row.index,
    state = all[key] || { checks: {} };
  if (state.complete) return;
  if (!finish) state.checks[exercise + ":" + set_no] = checked_value;
  else {
    state.complete = true;
    const done = Object.fromEntries(
      row.session.items.map((_, i) => [i, "Completed"]),
    );
    write("wb-reports", [
      {
        id: crypto.randomUUID(),
        assignment: row.id,
        athlete: target || "Demo athlete",
        created: new Date().toISOString(),
        body: {
          index: row.index,
          ready: "Ready",
          short: false,
          done,
          feedback: "",
        },
      },
      ...read("wb-reports"),
    ]);
  }
  all[key] = state;
  write("focus-demo-progress", all);
  if(finish){const attribute=({'Faster':'Speed','Quicker':'Awareness & Reaction','Stronger':'Strength Ratio'})[row.session.goal]||null;await gritProgress('workout',target,{source:key,attribute});}
}

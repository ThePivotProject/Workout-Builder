import {gritProgress} from "./auth";
import {progressMessage} from "./progress-model";
import {AthleteCurated} from "./Curated";
import { PlanOverview } from "./plan-overview.jsx";
import { Diagram } from "./turf.jsx";
import { turfById } from "./turf-plan.js";
import { GoalPicker } from "./goal-picker";
import React, { useState, useEffect, useRef } from "react";
import {
  sportDrills,
  divisions,
  makeProgram,
  facilityDay,
  shiftDay,
  dose,
  exerciseOptions,
  skillBlocks,
} from "./focus-program";
import { byId } from "./library";
import { Photos } from "./photos";
import { locationOf } from "./diamond";
import {
  householdAction,
  publishFocus,
  getCalendar,
  getAssignedPlan,
  recordSet,
} from "./focus-data";
import { MobileBoard } from "./gym-board";
import { cost } from "./rules";
import "./focus.css";

function Select({ label, value, options, onChange }) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) =>
          onChange(
            typeof options[0] === "number"
              ? Number(e.target.value)
              : e.target.value,
          )
        }
      >
        {value === "" && (
          <option value="" disabled>
            Choose {label.toLowerCase()}
          </option>
        )}
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
const defaults = {
  sport: "Softball",
  ageDivision: divisions[0],
  weeks: 4,
  days: 3,
  minutes: 30,
  location: "In-Facility",
};
function Settings({ options, set, extended = false, identity = true }) {
  const field = (key, label, values) => (
    <Select
      label={label}
      options={values}
      value={options[key]}
      onChange={(v) => set({ ...options, [key]: v })}
    />
  );
  return (
    <div className="focus-fields">
      {identity && (
        <>
          {field("sport", "Sport", Object.keys(sportDrills))}
          {field("ageDivision", "Age division", divisions)}
        </>
      )}
      {extended && (
        <>
          {field("weeks", "Weeks", [2, 3, 4, 5, 6])}
          {field("days", "Training days per week", [2, 3, 4, 5])}
        </>
      )}
      {identity && field("minutes", "Session minutes", [30, 45, 60])}
    </div>
  );
}
function People({ people, selected, choose }) {
  return (
    <div className="focus-people">
      {people.map((p) => (
        <label key={p.id}>
          <input
            type="checkbox"
            checked={selected.includes(p.id)}
            onChange={(e) =>
              choose(
                e.target.checked
                  ? [...selected, p.id]
                  : selected.filter((id) => id !== p.id),
              )
            }
          />
          {p.name}
        </label>
      ))}
    </div>
  );
}
function Roster({ people, teams, reload }) {
  const [name, setName] = useState(""),
    [sport, setSport] = useState("Baseball"),
    [members, setMembers] = useState([]),
    [team, select] = useState(""),
    [athlete, pick] = useState(""),
    [email, address] = useState(""),
    [relation, rel] = useState("guardian"),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  async function act(fn) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <details className="focus-roster">
      <summary>Team rosters & family invitations</summary>
      <h3>Create a sport roster</h3>
      <label>
        Team name
        <input
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <Select
        label="Team sport"
        value={sport}
        onChange={setSport}
        options={Object.keys(sportDrills)}
      />
      <People {...{ people, selected: members, choose: setMembers }} />
      <button
        disabled={busy || !name.trim() || !members.length}
        onClick={() =>
          act(async () => {
            await householdAction("team", { name, sport, members });
            await reload();
            setName("");
            setMembers([]);
            say("Team saved.");
          })
        }
      >
        Create team
      </button>
      <h3>Authorize a family email</h3>
      <label>
        Team
        <select
          value={team}
          onChange={(e) => {
            select(e.target.value);
            pick("");
          }}
        >
          <option value="">Choose team</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Athlete
        <select value={athlete} onChange={(e) => pick(e.target.value)}>
          <option value="">Choose athlete</option>
          {people
            .filter((p) =>
              teams.find((t) => t.id === team)?.members.includes(p.id),
            )
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Authorized email
        <input
          type="email"
          value={email}
          onChange={(e) => address(e.target.value)}
        />
      </label>
      <Select
        label="Account relationship"
        value={relation}
        onChange={rel}
        options={["guardian", "self"]}
      />
      <button
        disabled={busy || !athlete || !email.includes("@")}
        onClick={() =>
          act(async () =>
            say(
              "Team join code: " +
                (await householdAction("invite", {
                  team,
                  athlete,
                  email,
                  relationship: relation,
                })) +
                " · Valid for seven days",
            ),
          )
        }
      >
        Create join code
      </button>
      <p role="status">{msg}</p>
    </details>
  );
}

export function ProgramStudio({ people, launchTV, initialAthlete = "" }) {
  const [options, setOptions] = useState({
      ...defaults,
      startDate: facilityDay(),
    }),
    [goal, selectGoal] = useState(""),
    [plan, edit] = useState(null),
    [pos, seek] = useState(0),
    [teams, setTeams] = useState([]),
    [team, selectTeam] = useState(""),
    [ids, setIds] = useState(initialAthlete ? [initialAthlete] : []),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  const reload = async () => setTeams(await householdAction("teams"));
  useEffect(() => {
    reload().catch((e) => say(e.message));
  }, []);
  function generate() {
    try {
      edit(makeProgram({ ...options, primaryGoal: goal }));
      seek(0);
      say("");
    } catch (e) {
      say(e.message);
    }
  }
  function updateOptions(v) {
    setOptions(v);
    edit(null);
    say("");
  }
  const session = plan?.sessions[pos];
  function patchItem(i, value) {
    edit({
      ...plan,
      id: crypto.randomUUID(),
      sessions: plan.sessions.map((s, n) =>
        n === pos
          ? { ...s, items: s.items.map((x, j) => (i === j ? value : x)) }
          : s,
      ),
    });
    say("");
  }
  function changeRecipients(next) {
    setIds(next);
    edit({ ...plan, id: crypto.randomUUID() });
    say("");
  }
  async function publish() {
    wait(true);
    try {
      await publishFocus("coach", plan, {
        recipients: ids,
        team: team || null,
      });
      say(
        "Published to " +
          ids.length +
          " athlete" +
          (ids.length === 1 ? "" : "s") +
          ".",
      );
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="focus-shell">
      <div className="focus-heading">
        <h1>Build a program</h1>
        <button onClick={launchTV}>Launch Live Gym</button>
      </div>
      {plan && <PlanOverview plan={plan} share />}
      <GoalPicker
        value={goal}
        onChange={(g) => {
          selectGoal(g);
          edit(null);
        }}
      />
      <Settings options={options} set={updateOptions} extended />
      <div className="focus-fields">
        <label>
          Start date
          <input
            type="date"
            value={options.startDate}
            onChange={(e) =>
              updateOptions({ ...options, startDate: e.target.value })
            }
          />
        </label>
        <Select
          label="Training location"
          value={options.location}
          options={["In-Facility", "Outside / At-Home"]}
          onChange={(v) => updateOptions({ ...options, location: v })}
        />
      </div>
      <button
        className="hot"
        disabled={!goal || !options.startDate}
        onClick={generate}
      >
        Generate program
      </button>
      {session && (
        <section>
          <h2>{plan.name}</h2>
          <label>
            Review a workout
            <select value={pos} onChange={(e) => seek(Number(e.target.value))}>
              {plan.sessions.map((s, i) => (
                <option key={i} value={i}>
                  Week {s.week + 1} · {s.date} · {s.phase}
                </option>
              ))}
            </select>
          </label>
          {session.items.map((item, i) => (
            <div className="focus-edit" key={i}>
              <label>
                Exercise {i + 1}
                <select
                  value={item.id}
                  onChange={(e) =>
                    patchItem(
                      i,
                      dose(
                        byId[e.target.value],
                        session.p,
                        goal,
                        Math.floor(session.week / 2),
                      ),
                    )
                  }
                >
                  {exerciseOptions(session, goal)
                    .filter(
                      (e) =>
                        e.id === item.id ||
                        !session.items.some((x) => x.id === e.id),
                    )
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                </select>
              </label>
              {["sets", item.reps ? "reps" : "seconds", "rest"].map((k) => (
                <label key={k}>
                  {k}
                  <input
                    type="number"
                    min={k === "rest" ? 0 : 1}
                    max={k === "sets" ? 8 : 300}
                    value={item[k]}
                    onChange={(e) =>
                      patchItem(i, { ...item, [k]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
          ))}
          <SessionBlocks settings={plan} session={session} />
          <label>
            Distribute to
            <select
              value={team}
              onChange={(e) => {
                selectTeam(e.target.value);
                changeRecipients(
                  teams.find((t) => t.id === e.target.value)?.members || [],
                );
              }}
            >
              <option value="">Selected athletes</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} · whole team
                </option>
              ))}
            </select>
          </label>
          {!team && (
            <People people={people} selected={ids} choose={changeRecipients} />
          )}
          <button
            className="hot"
            disabled={
              busy ||
              !ids.length ||
              plan.sessions.some(
                (s) =>
                  s.items.reduce((a, x) => a + cost(x), 0) >
                    plan.minutes * 60 ||
                  s.items.some(
                    (x) =>
                      !Number.isInteger(x.sets) ||
                      x.sets < 1 ||
                      x.sets > 8 ||
                      !Number.isInteger(x.rest) ||
                      !Number.isInteger(x.reps || x.seconds) ||
                      (x.reps || x.seconds) < 1 ||
                      (x.reps || x.seconds) > 300 ||
                      x.rest < 0 ||
                      x.rest > 300 ||
                      !(x.reps || x.seconds),
                  ),
              )
            }
            onClick={publish}
          >
            Publish &amp; Assign
          </button>
        </section>
      )}
      <p role="status">{message}</p>
      <Roster {...{ people, teams, reload }} />
    </div>
  );
}

function SessionBlocks({ settings, session }) {
  if (!settings.primaryGoal) return null;
  return (
    <details>
      <summary>{settings.minutes} min · Session timing</summary>
      <ol>
        {skillBlocks(settings, session).map(([seconds, title, cue]) => (
          <li key={title}>
            <b>
              {title} · {Math.floor(seconds / 60)}:
              {String(seconds % 60).padStart(2, "0")}
            </b>{" "}
            {cue}
          </li>
        ))}
      </ol>
      <p>Complete the prescribed sets between warm-up and sport technique.</p>
    </details>
  );
}
function AssignedOverview({ row, target }) {
  const [plan, setPlan] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setPlan(null);
    setFailed(false);
    getAssignedPlan(target, row.id).then((value) => {
      if (active && value?.sessions) setPlan(value);
      else if (active) setFailed(true);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [target, row.id]);
  if (plan) return <PlanOverview plan={plan} />;
  if (!failed) return <p>Loading full overview…</p>;
  return <><p role="status">Full program overview unavailable. Showing this workout.</p>
    <PlanOverview plan={{ ...row.settings, name: row.name, p: row.session.p, sessions: [row.session] }} /></>;
}
function WorkoutCard({ row, target, busy, onSet, onFinish, hold }) {
  const [opened, open] = useState(-1),
    items = row.session.items;
  const complete = row.complete || false;
  const all =
    items.length > 0 &&
    items.every((item, i) =>
      Array.from(
        { length: item.sets },
        (_, j) => row.checks[i + ":" + (j + 1)],
      ).every(Boolean),
    );
  return (
    <article className="focus-card">
      <small>
        {row.source === "coach"
          ? "Coach-assigned workout"
          : row.daily
            ? "Auto-Generated Daily Workout"
            : "Auto-Generated Program"}
      </small>
      <AssignedOverview row={row} target={target} />
      <h3>{row.name}</h3>
      <p>
        {locationOf(row.session)} · {row.session.phase || row.session.goal}
      </p>
      <SessionBlocks settings={row.settings} session={row.session} />
      {row.session.note && <p><b>Coach notes:</b> {row.session.note}</p>}
      {items.map((item, i) => {
        const e = byId[item.id], turf = turfById[item.id];
        return (
          <div className="focus-move" key={i}>
            <button
              onClick={() => open(opened === i ? -1 : i)}
              aria-expanded={opened === i}
            >
              {turf?.name || e?.name || item.id} · How-To
            </button>
            <p>
              {item.sets} sets ×{" "}
              {item.reps ? item.reps + " reps" : item.seconds + "s"} ·{" "}
              {item.rest}s rest
            </p>
            {turf && opened === i && (
              <div className="focus-turf-guide" data-theme="turf">
                {item.id !== "turf-ramp" && <Diagram drill={turf} />}
                <ol><li>{turf.setup}</li><li>{turf.action}</li><li>{turf.finish}</li></ol>
                {["cod","control"].includes(turf.pillar) && <p className="turf-safety-callout">Lower your center before planting; absorb through the shin, keep the knee aligned over the toes, and control deceleration through the hamstrings.</p>}
                <details><summary>At-home swap</summary><p>{turf.swap}</p></details>
              </div>
            )}
            {e && !turf && opened === i && (
              <div>
                <Photos key={e.id} exercise={e} />
                <ol>
                  {[e.start, e.action, e.finish].map((v, k) => (
                    <li key={k}>{v}</li>
                  ))}
                </ol>
              </div>
            )}
            <div className="focus-sets">
              {Array.from({ length: item.sets }, (_, j) => (
                <label key={j}>
                  <input
                    type="checkbox"
                    disabled={busy || complete || hold}
                    checked={complete || !!row.checks[i + ":" + (j + 1)]}
                    onChange={(event) => onSet(i, j + 1, event.target.checked)}
                  />
                  Set {j + 1}
                </label>
              ))}
            </div>
          </div>
        );
      })}
      <button
        className="hot"
        disabled={busy || complete || !all || hold}
        onClick={onFinish}
      >
        {complete ? "Workout complete" : "Complete Workout"}
      </button>
    </article>
  );
}
export function FocusToday({ target = null, showBoard = true }) {
  const [data, setData] = useState(null),
    [options, configure] = useState({
      ...defaults,
      sport: "",
      ageDivision: "",
      location: "Outside / At-Home",
    }),
    [message, say] = useState(""),
    [busy, wait] = useState(false),
    [selected, select] = useState(""),
    [pendingGoal, setPendingGoal] = useState(""),
    [extend, expand] = useState(false),
    [board, toggleBoard] = useState(false);
  const seq = useRef(0);
  async function refresh() {
    const version = ++seq.current;
    let next;
    try {
      next = await getCalendar(target);
    } catch (error) {
      if (version === seq.current) setData(null);
      throw error;
    }
    if (version !== seq.current) return;
    setData(next);
    return next;
  }
  useEffect(() => {
    let alive = true;
    setData(null);
    refresh()
      .then((d) => {
        if (alive && d)
          configure((v) => ({
            ...v,
            sport: sportDrills[d.profile?.sport] ? d.profile.sport : v.sport,
            ageDivision: divisions.includes(d.profile?.ageDivision)
              ? d.profile.ageDivision
              : v.ageDivision,
          }));
      })
      .catch((e) => alive && say(e.message));
    const poll = () => {
      if (!document.hidden) refresh().catch((e) => alive && say(e.message));
    };
    const t = setInterval(poll, 7000);
    window.addEventListener("focus", poll);
    return () => {
      alive = false;
      seq.current++;
      clearInterval(t);
      window.removeEventListener("focus", poll);
    };
  }, [target]);
  async function act(fn) {
    wait(true);
    say("");
    try {
      await fn();
      await refresh();
    } catch (e) {
      say(e.message);
      await refresh().catch(() => {});
    } finally {
      wait(false);
    }
  }
  const day = data?.day,
    todays = data?.rows.filter((r) => r.date === day) || [],
    chosen = selected || day;
  const monday =
    day && shiftDay(day, -((new Date(day + "T12:00:00").getDay() + 6) % 7));
  return (
    <div className="focus-shell">
      <AthleteCurated target={target}/>
      <div className="focus-heading">
        <h2>Today</h2>
        {showBoard && (
          <button aria-expanded={board} onClick={() => toggleBoard(!board)}>
            Grit Run PR &amp; Leaderboard
          </button>
        )}
      </div>
      {board && (
        <MobileBoard
          initialDivision={data?.profile?.ageDivision}
          target={target}
        />
      )}
      {message && <p role="alert">{message}</p>}
      {!data && <p>Loading your calendar…</p>}
      {data && (
        <>
          {data.hold && <p role="status">Training paused for coach review.</p>}
          {!todays.length && !data.hold && (
            <div className="focus-daily">
              <GoalPicker
                disabled={busy}
                value={pendingGoal}
                onChange={(primaryGoal) => {
                  setPendingGoal(primaryGoal);
                  if (options.sport && options.ageDivision) {
                    act(async () => {
                      await publishFocus("daily", makeProgram({
                        ...options, primaryGoal, startDate: day, weeks: 1, days: 1,
                      }), { target });
                      select(day);
                    });
                  }
                }}
              />
              {(!options.sport || !options.ageDivision) && (
                <Settings options={options} set={configure} />
              )}
              {pendingGoal && options.sport && options.ageDivision && !todays.length && (
                <button className="hot" disabled={busy} onClick={() => act(async () => {
                  await publishFocus("daily", makeProgram({
                    ...options, primaryGoal: pendingGoal, startDate: day, weeks: 1, days: 1,
                  }), { target });
                  select(day);
                })}>Start today's workout</button>
              )}
            </div>
          )}
          {todays.map((row) => (
            <React.Fragment key={row.id + row.index}>
              <WorkoutCard
                row={row}
                target={target}
                busy={busy}
                hold={data.hold}
                onSet={(i, j, v) => act(() => recordSet(target, row, i, j, v))}
                onFinish={() => act(async () => {
                  let before=null;try{before=await gritProgress('load',target)}catch{}
                  await recordSet(target,row,null,null,null,true);
                  try{const message=progressMessage(before,await gritProgress('load',target));if(message)say(message)}catch{}
                })}
              />
              {row.daily && row.source === "auto_generated" && !data.hold && (
                <div>
                  <button onClick={() => expand(!extend)}>
                    Extend into a Full Program (2–6 Weeks)
                  </button>
                  {extend && (
                    <>
                      <Settings
                        options={options}
                        set={configure}
                        identity={false}
                        extended
                      />
                      <button
                        disabled={busy}
                        className="hot"
                        onClick={() =>
                          act(async () => {
                            await publishFocus(
                              "extend",
                              makeProgram(
                                {
                                  ...row.settings,
                                  minutes: Number(row.settings.minutes),
                                  weeks: options.weeks,
                                  days: options.days,
                                  startDate: day,
                                  location: row.session.location,
                                },
                                row.session,
                              ),
                              { target },
                            );
                            expand(false);
                          })
                        }
                      >
                        Save to my calendar
                      </button>
                    </>
                  )}
                </div>
              )}
            </React.Fragment>
          ))}
          <h3>This week</h3>
          <div id="athlete-week" className="focus-week">
            {Array.from({ length: 7 }, (_, i) => {
              const date = shiftDay(monday, i),
                rows = data.rows.filter((r) => r.date === date);
              return (
                <button
                  key={date}
                  aria-pressed={chosen === date}
                  onClick={() => select(date)}
                >
                  <b>
                    {new Date(date + "T12:00:00").toLocaleDateString(
                      undefined,
                      { weekday: "short", day: "numeric" },
                    )}
                  </b>
                  <small>
                    {rows.some((r) => r.source === "coach")
                      ? "Coach"
                      : rows.length
                        ? "Auto"
                        : "—"}
                  </small>
                </button>
              );
            })}
          </div>
          {chosen !== day && (
            <div>
              {data.rows
                .filter((r) => r.date === chosen)
                .map((r) => (
                  <p key={r.id + r.index}>
                    {r.name} · {locationOf(r.session)} ·{" "}
                    {r.complete
                      ? "Completed"
                      : r.source === "coach"
                        ? "Coach-assigned"
                        : "Auto-generated"}
                  </p>
                ))}
            </div>
          )}
          {data.history?.length > 0 && (
            <details>
              <summary>Completed workouts</summary>
              <ul>
                {data.history.map((h) => (
                  <li key={h.assignment + ":" + h.session_index}>
                    {h.date} · {h.name}
                  </li>
                ))}
              </ul>
            </details>
          )}

        </>
      )}
    </div>
  );
}

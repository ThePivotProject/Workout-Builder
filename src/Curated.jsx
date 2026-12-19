import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Mic,
  ArrowLeft,
  ChevronRight,
  Volume2,
  Check,
  Repeat2,
  Pencil,
  Play,
} from "lucide-react";
import { sports, phases, parse, generate, dose } from "./curated";
import { byId } from "./library";
import { today } from "./dates";
import { db, focusRpc } from "./auth";
import "./curated.css";

async function record(op, target, payload = {}) {
  if (db) return focusRpc("grit_curated", { op, target, payload });
  const key = "grit-curated-demo";
  let p = JSON.parse(localStorage.getItem(key));
  if (op === "approve") {
    if (payload.id && payload.id !== p?.id)
      throw Error("Reopen the current schedule.");
    p = payload.id
      ? { ...p, note: payload.note }
      : { ...payload, id: crypto.randomUUID(), checks: [] };
  }
  if (op === "check") {
    if (p?.id !== payload.id) throw Error("Reopen the current schedule.");
    p.checks = payload.done
      ? [...new Set([...p.checks, payload.slot])]
      : p.checks.filter((k) => k !== payload.slot);
  }
  if (op !== "load") localStorage.setItem(key, JSON.stringify(p));
  return p;
}
export function AthleteCurated({ target }) {
  const [open, set] = useState(false);
  return (
    <>
      <button onClick={() => set(true)}>
        Curated schedule &amp; today’s plan →
      </button>
      {open && <Curated athlete target={target} close={() => set(false)} />}
    </>
  );
}
function NoteText({ note }) {
  const [page, set] = useState(0);
  const pages = note.match(/[\s\S]{1,115}(?:\s+|$)|[\s\S]{1,115}/g) || [note];
  return (
    <div className="cpRead">
      <span>{pages[page]}</span>
      {pages.length > 1 && (
        <button
          aria-label="Next note page"
          onClick={() => set((page + 1) % pages.length)}
        >
          {page + 1}/{pages.length} ›
        </button>
      )}
    </div>
  );
}
function Pills({ label, values, value, set, format = (x) => x }) {
  return (
    <div className="cpGroup">
      {label && <strong>{label}</strong>}
      <div className="cpPills">
        {values.map((x) => (
          <button key={x} aria-pressed={value === x} onClick={() => set(x)}>
            {format(x)}
          </button>
        ))}
      </div>
    </div>
  );
}
const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dateAt = (m, i) => {
  const d = new Date(m + "T12:00");
  d.setDate(d.getDate() + i);
  return today(d);
};
function movement(row) {
  return row.outside ? row.out : row.home;
}
function photo(id, n) {
  return "./curated/" + id + "-" + n + ".jpg";
}
export function Curated({
  athlete = false,
  target = null,
  people = [],
  close,
}) {
  const [person, pick] = useState(
      target || (people.length === 1 ? people[0].id : null),
    ),
    [input, write] = useState(""),
    [options, set] = useState({
      sport: sports[0],
      days: 3,
      weeks: 4,
      minutes: 45,
      environment: "At Home",
    }),
    [plan, show] = useState(null),
    [day, select] = useState(0),
    [overview, showOverview] = useState(false),
    [lessonOpen, showLesson] = useState(false),
    [detail, view] = useState(null),
    [review, edit] = useState(false),
    [note, type] = useState(""),
    [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [mic, listen] = useState(""),
    rec = useRef();
  function stop() {
    const r = rec.current;
    rec.current = null;
    r?.abort();
    listen("");
    window.speechSynthesis?.cancel();
  }
  useEffect(() => {
    let alive = true;
    if (athlete)
      record("load", person)
        .then((p) => {
          if (!alive) return;
          if (!p) return say("No approved plan yet.");
          load(p);
        })
        .catch((e) => alive && say(e.message));
    return () => {
      alive = false;
      stop();
    };
  }, []);
  function load(p) {
    show(p);
    showOverview(true);
    const current = Array.from({ length: (p.weeks || 1) * 7 }, (_, i) =>
      dateAt(p.monday, i),
    ).indexOf(today());
    select(current < 0 ? Number(Object.keys(p.grid)[0]) : current);
  }
  function change(k, v) {
    set({ ...options, [k]: v });
  }
  function profile(s) {
    write(s);
    const { sport, days, weeks, minutes, environment } = parse(s);
    set((o) => ({
      ...o,
      ...Object.fromEntries(
        Object.entries({ sport, days, weeks, minutes, environment }).filter(
          ([, v]) => v != null,
        ),
      ),
    }));
  }
  function dictate(kind) {
    const active = mic;
    stop();
    say("");
    if (active) return;
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R)
      return say("Speech unavailable. Type below or use your keyboard mic.");
    try {
      const r = (rec.current = new R());
      r.lang = "en-US";
      r.interimResults = true;
      r.continuous = true;
      const prefix =
        kind === "append"
          ? note + " "
          : kind === "profile" && input
            ? input + " "
            : "";
      r.onresult = (e) => {
        if (rec.current !== r) return;
        const s =
          prefix + Array.from(e.results, (x) => x[0].transcript).join(" ");
        kind === "profile" ? profile(s) : type(s.slice(0, 900));
      };
      r.onerror = () => {
        if (rec.current === r)
          say("Check microphone access or type your notes.");
      };
      r.onend = () => {
        if (rec.current === r) {
          rec.current = null;
          listen("");
        }
      };
      r.start();
      listen(kind);
    } catch {
      stop();
      say("Microphone unavailable. Type instead.");
    }
  }
  function speak(s) {
    stop();
    if (!window.speechSynthesis) return say("Audio unavailable.");
    speechSynthesis.speak(new SpeechSynthesisUtterance(s));
  }
  async function run(fn) {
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
  function draft() {
    stop();
    say("");
    if (parse(input).pain)
      return say(
        "Injury or pain mentioned. Review readiness and get appropriate clinical guidance before generating.",
      );
    const now = new Date();
    if (options.weeks) now.setDate(now.getDate() + ((8 - now.getDay()) % 7));
    const p = generate({ ...options, input, start: today(now) });
    show({ ...p, checks: [] });
    showOverview(true);
    select(Number(Object.keys(p.grid)[0]));
  }
  function back() {
    stop();
    say("");
    if (lessonOpen) showLesson(false);
    else if (review) edit(false);
    else if (detail !== null) view(null);
    else if (plan && !overview) showOverview(true);
    else if (plan && !athlete) show(null);
    else close();
  }
  function reviewNote() {
    stop();
    say("");
    type(plan.note);
    edit(true);
  }
  const w = Math.floor(day / 7),
    rows = plan?.grid[day],
    checks = plan?.checks || [];
  const done = (i) => checks.includes(day + ":" + i);
  function toggle(i) {
    const slot = day + ":" + i;
    if (!plan.id) {
      show({
        ...plan,
        checks: done(i) ? checks.filter((x) => x !== slot) : [...checks, slot],
      });
      return;
    }
    run(async () => {
      const result = await record("check", person, {
        id: plan.id,
        slot,
        done: !done(i),
      });
      show({ ...plan, checks: result.checks });
    });
  }
  function modify(delta) {
    show({
      ...plan,
      ...delta,
      ...(!athlete && plan.id ? { id: null, checks: [] } : {}),
    });
  }
  function swap(i) {
    modify({
      grid: {
        ...plan.grid,
        [day]: rows.map((r, j) =>
          i === j ? { ...r, outside: !r.outside } : r,
        ),
      },
    });
  }
  const weekly = plan
    ? Object.keys(plan.grid).filter((d) => Math.floor(d / 7) === w)
    : [];
  const completed = weekly.filter((d) =>
    plan.grid[d].every((_, i) => checks.includes(d + ":" + i)),
  ).length;
  const duration = (
    <Pills
      label={!plan ? "Duration" : null}
      values={[30, 45, 60]}
      value={plan?.minutes || options.minutes}
      format={(m) => (m === 60 ? "1 hr" : m + " min")}
      set={(m) =>
        plan
          ? m !== plan.minutes && modify({ minutes: m })
          : change("minutes", m)
      }
    />
  );
  const personSelect = (
    <select
      aria-label="Athlete"
      disabled={!!plan?.id}
      value={person || ""}
      onChange={(e) => pick(e.target.value)}
    >
      {!person && <option value="">Choose athlete</option>}
      {people.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </select>
  );
  const row = rows?.[detail],
    ex = row && byId[movement(row)],
    alt = row && byId[row.outside ? row.home : row.out];
  function work(i) {
    const id = movement(rows[i]);
    return dose(id, i, plan.minutes, w);
  }
  const d = ex && work(detail);
  return createPortal(
    <div className="cpRoot">
      <div className="cp" inert={busy}>
        <div className="cpBar">
          <button aria-label="Back" onClick={back}>
            <ArrowLeft />
          </button>
          <b>
            THE <em>GRIT</em>
          </b>
          <small>{!db ? "LOCAL DEMO" : athlete ? "ATHLETE" : "COACH"}</small>
          {plan && !review && !ex ? duration : null}
        </div>
        {msg && (
          <button role="status" onClick={() => say("")}>
            {msg} ×
          </button>
        )}
        {!plan ? (
          athlete ? (
            <h2>Curated schedule</h2>
          ) : (
            <>
              <div className="cpTitle">
                <strong>Strength + Speed</strong>
                <h1>Build Curated Plan</h1>
              </div>
              <button className="cpVoice" onClick={() => dictate("profile")}>
                <Mic />
                {mic
                  ? "Listening • Tap to stop"
                  : "Tap & Dictate Athlete Profile"}
                <span aria-hidden="true">▂▅▇▃▆▂</span>
              </button>
              <textarea
                aria-label="Athlete profile"
                value={input}
                onChange={(e) => profile(e.target.value)}
                placeholder="Softball pitcher with strong quads. Needs more hip drive and single-leg stability…"
              />
              <Pills
                label="Sport"
                values={sports}
                value={options.sport}
                set={(v) => change("sport", v)}
              />
              <Pills
                label="Schedule"
                values={[2, 3]}
                value={options.days}
                format={(n) => n + " Days/Wk"}
                set={(v) => change("days", v)}
              />
              <Pills
                label="Training setting"
                values={["At Home", "Gym", "Hybrid"]}
                value={options.environment}
                set={(v) => change("environment", v)}
              />
              <Pills
                label="Program length"
                values={[0, 2, 4, 6]}
                value={options.weeks}
                format={(v) => (v ? v + " Wk" : "Single")}
                set={(v) => change("weeks", v)}
              />
              {duration}
              <div className="cpBar">
                {personSelect}
                <button
                  disabled={!person}
                  onClick={() =>
                    run(async () => {
                      stop();
                      const p = await record("load", person);
                      if (p) load(p);
                      else say("No approved plan yet.");
                    })
                  }
                >
                  Open saved
                </button>
              </div>
              <button className="cpHot" onClick={draft}>
                GENERATE CURATED PLAN <ChevronRight />
              </button>
            </>
          )
        ) : lessonOpen ? (
          <>
            <strong>Learn • Injury prevention</strong>
            <h2>{plan.lesson?.title || "Movement and recovery"}</h2>
            <div className="cpLesson">
              <strong>Progress your training</strong>
              <p>{plan.lesson?.load}</p>
              <strong>Watch your movement</strong>
              <p>{plan.lesson?.watch}</p>
              <strong>Build capacity</strong>
              <p>{plan.lesson?.prevention}</p>
              <p>
                These are coaching references, not a diagnosis. Stop for pain
                and seek qualified guidance when needed.
              </p>
            </div>
            <button className="cpHot" onClick={() => showLesson(false)}>
              Back to plan
            </button>
          </>
        ) : review ? (
          <>
            <strong>Coach review • {plan.sport}</strong>
            <h2>Review &amp; edit coach note</h2>
            {personSelect}
            <div className="cpTags">
              {plan.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <textarea
              aria-label="Coach note"
              value={note}
              maxLength={900}
              onChange={(e) => type(e.target.value)}
            />
            <div className="cpBar">
              <button onClick={() => dictate("replace")}>
                <Mic />
                {mic ? "Stop" : "Re-Dictate Note"}
              </button>
              <button onClick={() => dictate("append")}>+ Append</button>
              <button onClick={() => speak(note)}>
                <Volume2 />
                Preview Voice
              </button>
            </div>
            <p>
              {plan.weeks ? plan.weeks + " weeks" : "One session"} from{" "}
              {dateAt(plan.monday, +Object.keys(plan.grid)[0])} • {plan.minutes}{" "}
              min • {plan.speed}.{" "}
              {plan.id
                ? "Note edits keep current progress."
                : "Approval replaces the active schedule and starts fresh progress."}
            </p>
            <label>
              <input type="checkbox" required id="cpReady" /> Supervised, age
              12–18, intermediate or advanced. I checked readiness,
              restrictions, space and 48 hours between jump sessions.
            </label>
            <button
              disabled={!note.trim() || !person || busy || !!mic}
              className="cpHot"
              onClick={() => {
                if (!document.getElementById("cpReady").checked)
                  return say("Confirm readiness before approval.");
                stop();
                run(async () => {
                  show(
                    await record("approve", person, {
                      ...plan,
                      note: note.trim(),
                      approved: true,
                    }),
                  );
                  edit(false);
                });
              }}
            >
              Approve &amp; Save Plan <Check />
            </button>
          </>
        ) : overview ? (
          <>
            <div className="cpBar">
              <div>
                <strong>
                  {plan.environment || "At Home"} • {plan.sport}
                </strong>
                <h2>YOUR WEEK AT A GLANCE</h2>
              </div>
              {!!plan.weeks && (
                <select
                  aria-label="Overview week"
                  value={w}
                  onChange={(e) => select(+e.target.value * 7)}
                >
                  {Array.from({ length: plan.weeks }, (_, i) => (
                    <option key={i} value={i}>
                      Wk {i + 1}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="cpNote">
              <strong>PROGRAM FOCUS</strong>
              <div className="cpTags">
                {plan.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              <p>{plan.note}</p>
            </div>
            <div className="cpWeek">
              {dayNames.map((name, i) => {
                const k = w * 7 + i,
                  items = plan.grid[k];
                return (
                  <button
                    key={name}
                    className={items ? "cpTraining" : ""}
                    onClick={() => {
                      select(k);
                      showOverview(false);
                    }}
                  >
                    <b>{name}</b>
                    <span>
                      {items
                        ? items[0].setting || "At Home / Outside"
                        : "Rest / game"}
                    </span>
                    <small>
                      {items
                        ? byId[movement(items[3])].name +
                          " • " +
                          byId[movement(items[4])].name
                        : "Recovery"}
                    </small>
                  </button>
                );
              })}
            </div>
            <div className="cpBar">
              <button onClick={() => showLesson(true)}>
                Learn &amp; injury prevention
              </button>
              <span>Speed &amp; plyos • {plan.speed}</span>
            </div>
            <button
              className="cpHot"
              onClick={() => {
                select(Number(weekly[0]));
                showOverview(false);
              }}
            >
              VIEW TODAY'S PLAN <ChevronRight />
            </button>
          </>
        ) : ex ? (
          <>
            <strong>
              {phases[detail]} • {d.block} min with recovery
            </strong>
            <h2>{ex.name}</h2>
            <div className="cpPhotos">
              {[0, 1].map((n) => (
                <div key={n}>
                  <img src={photo(ex.id, n)} alt={ex.name} />
                  {n ? "Finish" : "Start"}
                </div>
              ))}
            </div>
            <b>
              {d.sets} × {d.count} • Rest {d.rest}s • {ex.gear}
            </b>
            <ol>
              {[ex.start, ex.action, ex.finish].map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <p>
              <strong>Why it’s in your plan</strong>
              {!row.outside && detail === 4
                ? "Respond to a clap by driving through the lead foot."
                : !row.outside && detail === 3
                  ? "Build controlled hip drive before progressing to jumps."
                  : row.why}{" "}
              {ex.benefit}
            </p>
            <p>
              <strong>Watch for</strong>
              {ex.mistake} • {ex.cue}. {ex.prevention} Clear {ex.space} m. Stop
              for pain or loss of form.
            </p>
            <button onClick={() => swap(detail)}>
              <Repeat2 />
              Swap • {alt.name}
            </button>
            <button
              className="cpHot"
              onClick={() => {
                if (!done(detail)) toggle(detail);
                view(detail === 4 ? null : detail + 1);
              }}
            >
              {detail === 4 ? "Finish" : "Complete & next"} <Check />
            </button>
          </>
        ) : (
          <>
            <div className="cpBar">
              <h2>Schedule &amp; Today’s Plan</h2>
              <button onClick={() => showOverview(true)}>Week overview</button>
              {!!plan.weeks && (
                <select
                  aria-label="Week"
                  value={w}
                  onChange={(e) => select(+e.target.value * 7 + (day % 7))}
                >
                  {Array.from({ length: plan.weeks }, (_, i) => (
                    <option key={i} value={i}>
                      Wk {i + 1}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="cpNote">
              <div className="cpBar">
                <strong>{plan.id ? "Approved" : "Draft"} coach note</strong>
                <button onClick={() => speak(plan.note)}>
                  <Volume2 />
                  Listen
                </button>
                {!athlete && (
                  <button aria-label="Edit Note" onClick={reviewNote}>
                    <Pencil />
                  </button>
                )}
              </div>
              <NoteText key={plan.note} note={plan.note} />
            </div>
            <div className="cpTags">
              {plan.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="cpBar">
              {dayNames.map((n, i) => {
                const k = w * 7 + i;
                return (
                  <button
                    key={n}
                    aria-current={k === day ? "date" : undefined}
                    aria-pressed={!!plan.grid[k]}
                    onClick={() => select(k)}
                  >
                    {n}
                    <br />
                    {dateAt(plan.monday, k).slice(5).replace("-", "/")}
                  </button>
                );
              })}
            </div>
            {rows ? (
              <div className="cpList">
                {rows.map((r, i) => {
                  const id = movement(r),
                    a = work(i);
                  return (
                    <div key={i} className="cpRow">
                      <button className="cpMove" onClick={() => view(i)}>
                        <span>{i + 1}</span>
                        <img src={photo(id, 1)} alt="" />
                        <div>
                          <strong>
                            {phases[i]} • {a.block}m
                          </strong>
                          {byId[id].name}
                          <br />
                          {a.sets} × {a.count}
                        </div>
                      </button>
                      <button onClick={() => swap(i)}>
                        <Repeat2 />
                        {r.outside
                          ? r.setting === "Gym"
                            ? "Gym / space"
                            : "Outside"
                          : r.setting === "Gym"
                            ? "Gym"
                            : "At-Home"}
                      </button>
                      <button aria-pressed={done(i)} onClick={() => toggle(i)}>
                        {done(i) ? "✓ Completed" : "○ Upcoming"}
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <h2 style={{ flex: 1 }}>Rest / game day</h2>
            )}
            <div>
              Weekly Progress • {completed} of {weekly.length} workouts
              completed
            </div>
            <progress value={completed} max={weekly.length} />
            <div className="cpBar">
              <button
                className="cpHot"
                disabled={!rows}
                onClick={() =>
                  view(
                    Math.max(
                      0,
                      rows.findIndex((_, i) => !done(i)),
                    ),
                  )
                }
              >
                <Play />
                START WORKOUT
              </button>
              {!athlete && (
                <button onClick={reviewNote}>Save / Send to Athlete</button>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

import { prepareHorn } from "./horn";
import React, { useEffect, useState, useRef } from "react";
import { checked, db } from "./auth";
import { byId } from "./library";
import { build } from "./program";
import { initial } from "./workout";
import { Clock, elapsed, empty, publish } from "./screen";
import { Ratings } from "./ratings";
import "./live.css";
const name = (x) => byId[x?.id]?.name || "";
export function Live({ people, data, notify }) {
  const [who, choose] = useState(""),
    [plan, pick] = useState(""),
    [index, select] = useState(0),
    [alias, label] = useState(""),
    [code, pair] = useState(""),
    [mode, set] = useState("setup");
  const [sample] = useState(() => build(initial));
  const plans = [
    ...data.assignments.filter(
      (a) =>
        a.athlete === who &&
        !data.reports.some(
          (r) => r.assignment === a.id && r.body.ready === "Pain or injury",
        ),
    ),
    ...data.plans,
    ...(!db ? [{ id: "example", body: sample }] : []),
  ];
  const session = plans.find((p) => p.id === plan)?.body.sessions[index];
  if (mode === "scores")
    return (
      <div className="remote">
        <Ratings target={who} />
        <button onClick={() => set("setup")}>New session</button>
      </div>
    );
  if (mode === "run")
    return (
      <Remote
        {...{ session, alias, code, who, notify }}
        close={() => set("setup")}
        finish={() => set("scores")}
      />
    );
  return (
    <section className="remote">
      <div className="row">
        <h2>Gym setup</h2>
        <a href={db ? "?tv" : "?demoTV"} target="_blank" rel="noreferrer">
          Open TV ↗
        </a>
      </div>
      <label>
        Athlete
        <select
          value={who}
          onChange={(e) => {
            choose(e.target.value);
            pick("");
            select(0);
            label("");
          }}
        >
          <option value="">Select athlete</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Workout
        <select
          disabled={!who}
          value={plan}
          onChange={(e) => {
            pick(e.target.value);
            select(0);
          }}
        >
          <option value="">
            {plans.length ? "Choose training" : "Save a workout first"}
          </option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.athlete ? "Assigned · " : ""}
              {p.body.name}
            </option>
          ))}
        </select>
      </label>
      {session && (
        <select
          aria-label="Session"
          value={index}
          onChange={(e) => select(+e.target.value)}
        >
          {plans
            .find((p) => p.id === plan)
            .body.sessions.map((s, i) => (
              <option key={i} value={i}>
                W{s.week + 1} · {s.day} · {s.goal}
              </option>
            ))}
        </select>
      )}
      <div className="grid">
        <label>
          TV nickname
          <input
            placeholder="Athlete"
            value={alias}
            maxLength={14}
            onChange={(e) => label(e.target.value)}
          />
        </label>
        <label>
          TV code
          <input
            placeholder="Optional"
            value={code}
            onChange={(e) =>
              pair(e.target.value.toLowerCase().replace(/\s/g, ""))
            }
          />
        </label>
      </div>
      <p>
        Use a public nickname only. Check readiness and all movements before
        starting.
      </p>
      <div className="row">
        <button
          className="hot"
          disabled={
            !who ||
            !session?.items.length ||
            (!!code && !/^[a-f0-9]{10}$/.test(code))
          }
          onClick={() => set("run")}
        >
          Start session
        </button>
        <button disabled={!who} onClick={() => set("scores")}>
          Scores
        </button>
      </div>
    </section>
  );
}
function Remote({ session, alias, code, who, notify, close, finish }) {
  const [id] = useState(() => crypto.randomUUID()),
    [pos, seek] = useState(0),
    [round, count] = useState(1),
    [clock, time] = useState(empty),
    [phase, change] = useState("Stopwatch"),
    [busy, wait] = useState(false),
    [offline, fail] = useState(false);
  const audio = useRef(),
    pending = useRef(Promise.resolve()),
    alarm = useRef();
  const x = session.items[pos],
    run = phase === "GRIT RUN",
    armed = phase === "Armed",
    result = phase === "Run time",
    safe = phase === "Safety check";
  const special = run || armed || result || safe;
  const frame = {
    alias: alias.trim() || "Athlete",
    phase,
    ...clock,
    move: special ? (run || result ? "GRIT RUN" : "Stand by") : name(x),
    next: special ? "" : name(session.items[pos + 1]),
    sets: special ? "" : "Set " + round + " / " + x.sets,
    dose: special ? "" : x.reps ? x.reps + " reps" : x.seconds + " sec",
  };
  const latest = useRef(0);
  function send(value) {
    const version = ++latest.current;
    pending.current = pending.current
      .then(() =>
        version === latest.current ? publish(code, value) : undefined,
      )
      .then(() => fail(false))
      .catch(() => fail(true));
  }
  useEffect(
    () => () => {
      clearTimeout(alarm.current);
      audio.current?.close();
      send(undefined);
    },
    [],
  );
  useEffect(() => {
    if (!code) return;
    send(frame);
    const t = setInterval(() => send(frame), 4000);
    return () => clearInterval(t);
  }, [phase, pos, round, clock]);
  function reset(next = "Stopwatch", limit = 0) {
    clearTimeout(alarm.current);
    change(next);
    time({ ...empty, limit, since: limit ? Date.now() : 0 });
  }
  function buzz() {
    const a = audio.current;
    if (!a) return;
    const o = a.createOscillator(),
      g = a.createGain();
    o.frequency.value = 660;
    g.gain.value = 0.15;
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.35);
  }
  const horn = useRef(),
    [testing, test] = useState(false);
  function sound() {
    try {
      audio.current ??= new (
        window.AudioContext || window.webkitAudioContext
      )();
      const a = audio.current;
      const started = a.resume();
      horn.current ??= prepareHorn(a);
      started.catch(() => notify("Audio blocked. Check sound and try again."));
      return a;
    } catch {
      notify("Audio unavailable. Check sound and try again.");
      return null;
    }
  }
  function playHorn(preview = false) {
    const a = audio.current;
    if (a?.state !== "running" || !horn.current) return false;
    const source = a.createBufferSource();
    source.buffer = horn.current;
    source.connect(a.destination);
    if (preview) {
      test(true);
      source.onended = () => test(false);
    }
    source.start();
    return true;
  }
  async function checkHorn() {
    const a = sound();
    if (!a) return;
    test(true);
    try {
      await a.resume();
      if (!playHorn(true)) throw Error();
    } catch {
      test(false);
      notify("Check media volume and audio output.");
    }
  }
  useEffect(() => {
    if (!clock.limit || !clock.since) return;
    const timer = setTimeout(
      () => {
        time({ ...clock, base: clock.limit, since: 0 });
        buzz();
      },
      Math.max(0, clock.limit - elapsed(clock)),
    );
    return () => clearTimeout(timer);
  }, [clock]);
  useEffect(() => {
    const stop = () => {
      if (armed || safe) reset();
    };
    const outside = (e) => {
      if (!e.target.closest?.(".remote")) stop();
    };
    document.addEventListener("click", outside, true);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      document.removeEventListener("click", outside, true);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [armed, safe]);
  function arm() {
    if (!sound()) return;
    change("Armed");
    const delay = 3000 + Math.random() * 7000,
      deadline = Date.now() + delay;
    alarm.current = setTimeout(() => {
      if (
        document.querySelector("dialog[open]") ||
        document.hidden ||
        Date.now() > deadline + 500
      )
        return reset();
      if (!playHorn()) {
        reset();
        notify("Run canceled. Check phone audio.");
        return;
      }
      change("GRIT RUN");
      time({ ...empty, since: Date.now() });
    }, delay);
  }
  function move(n) {
    reset();
    seek(n);
    count(1);
  }
  async function end() {
    wait(true);
    try {
      if (db)
        checked(
          await db.rpc("grit_live", {
            op: "open",
            payload: { id, athlete: who },
          }),
        );
      else
        localStorage.setItem(
          "demo-reflections",
          JSON.stringify([
            { id, created: new Date().toISOString() },
            ...JSON.parse(localStorage.getItem("demo-reflections") || "[]"),
          ]),
        );
      finish();
    } catch {
      notify("Could not open scoring. Try again.");
      wait(false);
    }
  }
  return (
    <section className="remote">
      <small>
        {alias || "Athlete"} / {phase} ·{" "}
        {offline ? "TV offline" : code ? "TV " + code : "Phone only"}
      </small>
      <h2>{frame.move}</h2>
      <b>
        {frame.sets}　{frame.dose}
      </b>
      {!special && x.note && <p className="liveCue">{x.note}</p>}
      <Clock frame={frame} />
      {safe ? (
        <>
          <p>
            Stop other activity. Check the athlete is willing, ready and
            unloaded. Clear the route, sled return and ladder. Keep the phone
            open and sound on.
          </p>
          <button className="hot" onClick={arm}>
            Ready & clear · Arm 3–10s
          </button>
        </>
      ) : armed ? (
        <h2>Listen for the phone buzzer</h2>
      ) : run ? (
        <button
          className="hot"
          onClick={() => {
            time({ ...empty, base: elapsed(clock) });
            change("Run time");
          }}
        >
          Finish run
        </button>
      ) : (
        !result && (
          <>
            <div className="grid">
              <button
                className="hot"
                disabled={!!clock.limit && clock.base >= clock.limit}
                onClick={() => {
                  sound();
                  time({
                    ...clock,
                    base: elapsed(clock),
                    since: clock.since ? 0 : Date.now(),
                  });
                }}
              >
                {clock.since ? "Pause" : "Start timer"}
              </button>
              <button onClick={() => reset()}>Reset</button>
              <button
                onClick={() => {
                  sound();
                  reset("Rest", (x.rest || 30) * 1000);
                }}
              >
                Rest {x.rest || 30}s
              </button>
              {x.seconds ? (
                <button
                  onClick={() => {
                    sound();
                    reset("Work", x.seconds * 1000);
                  }}
                >
                  Work {x.seconds}s
                </button>
              ) : (
                <button
                  onClick={() => {
                    sound();
                    reset("Countdown", 60000);
                  }}
                >
                  60s countdown
                </button>
              )}
              <button disabled={!pos} onClick={() => move(pos - 1)}>
                Previous
              </button>
              <button
                disabled={round === x.sets && pos === session.items.length - 1}
                onClick={() => {
                  if (round < x.sets) {
                    reset();
                    count(round + 1);
                  } else move(pos + 1);
                }}
              >
                {round < x.sets ? "Next set" : "Next exercise"}
              </button>
            </div>
            <div className="row">
              <button
                disabled={!!clock.since || testing}
                onClick={() => reset("Safety check")}
              >
                GRIT Run
              </button>
              <button disabled={busy} onClick={end}>
                End & score
              </button>
            </div>
            <button disabled={testing || !!clock.since} onClick={checkHorn}>
              {testing ? "Testing…" : "Test gym horn"}
            </button>
          </>
        )
      )}
      {special && (
        <button onClick={() => reset()}>
          {armed ? "Disarm" : run ? "Abort run" : "Back to workout"}
        </button>
      )}
    </section>
  );
}

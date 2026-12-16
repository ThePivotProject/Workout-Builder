import { prepareHorn } from "./horn";
import React, { useEffect, useState, useRef } from "react";
import {
  checked,
  db,
  scores,
  bonus,
  adjustGrit,
  gritCardPreview,
} from "./auth";
import { byId } from "./library";
import { build } from "./program";
import { initial } from "./workout";
import { Clock, elapsed, empty, publish } from "./screen";
import { JointRatings, Ratings } from "./ratings";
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
  const activeSession = session || { items: [{ sets: 1, rest: 30 }] };
  const athleteName =
    people.find((person) => person.id === who)?.name || "Athlete";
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
        {...{ alias, code, who, notify, athleteName }}
        session={activeSession}
        close={() => set("setup")}
        finish={() => set("scores")}
      />
    );
  return (
    <section className="remote">
      <div>
        <h2>Gym setup</h2>
        <p>
          Connect this device to the TV with HDMI. The live display and controls
          open here; no code is needed.
        </p>
        <p>
          For a wider TV view, turn the phone sideways and keep it powered and
          unlocked.
        </p>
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
        Workout (optional)
        <select
          disabled={!who}
          value={plan}
          onChange={(e) => {
            pick(e.target.value);
            select(0);
          }}
        >
          <option value="">
            {plans.length
              ? "Choose training or start without one"
              : "Start without a workout"}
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
      <details>
        <summary>Connect a separate TV wirelessly</summary>
        <label>TV code<input placeholder="Optional" maxLength={11} value={code}
          onChange={(e)=>pair(e.target.value.toLowerCase().replace(/[^a-f0-9]/g,"").slice(0,10))}/></label>
        <label>TV display name<input placeholder="Athlete" maxLength={60} value={alias}
          onChange={(e)=>label(e.target.value)}/></label>
      </details>
      <p>
        Check readiness and all movements before starting. The HDMI display
        shows the selected athlete’s name.
      </p>
      <div className="row">
        <button
          className="hot"
          disabled={!who || (!!code && code.length!==10) || (!!plan && !session?.items.length)}
          onClick={() => {
            set("run");
          }}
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
function Remote({
  session,
  alias,
  code,
  who,
  notify,
  close,
  finish,
  athleteName,
}) {
  const [id] = useState(() => crypto.randomUUID()),
    [pos, seek] = useState(0),
    [round, count] = useState(1),
    [clock, time] = useState(empty),
    [phase, change] = useState("Stopwatch"),
    [busy, wait] = useState(false),
    [offline, fail] = useState(false),
    [wallTime, setWallTime] = useState(Date.now()),
    [encouragement, setEncouragement] = useState(""),
    [paired, setPaired] = useState(null),
    [runningScore, setRunningScore] = useState(null),
    [currentScore, setCurrentScore] = useState(null),
    [scoreOpen, setScoreOpen] = useState(false),
    [separateScores, setSeparateScores] = useState(false),
    [bonusOpen, setBonusOpen] = useState(false),
    [adjustOpen, setAdjustOpen] = useState(false),
    [adjustAmount, setAdjustAmount] = useState("1"),
    [adjustReason, setAdjustReason] = useState("");
  const pendingAdjustment = useRef(null);
  const [bonusPoints, setBonusPoints] = useState("1"),
    [bonusReason, setBonusReason] = useState("");
  const pendingBonus = useRef(null);
  useEffect(() => {
    const timer = setInterval(() => setWallTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true,
      lock;
    async function keepAwake() {
      if (!navigator.wakeLock || document.hidden || lock) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (!active) await next.release();
        else {
          lock = next;
          next.addEventListener("release", () => {
            lock = null;
          });
        }
      } catch {
        /* The device may not support keeping the screen awake. */
      }
    }
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", keepAwake);
      lock?.release();
    };
  }, []);
  useEffect(() => {
    const lines = [
      "Let’s go!",
      "You’ve got this!",
      "Keep showing up!",
      "Strong work!",
      "One rep at a time!",
    ];
    let index = 0,
      hide;
    const timer = setInterval(() => {
      setEncouragement(lines[index++ % lines.length]);
      clearTimeout(hide);
      hide = setTimeout(() => setEncouragement(""), 7000);
    }, 120000);
    return () => {
      clearInterval(timer);
      clearTimeout(hide);
    };
  }, []);
  useEffect(() => {
    let active = true;
    scores(who)
      .then((rows) => {
        if (active) {
          setPaired(rows.find((row) => row.coach && row.athlete) || null);
          setCurrentScore(rows.find((row) => row.id === id) || null);
        }
      })
      .catch(() => {
        if (active) setPaired(null);
      });
    return () => {
      active = false;
    };
  }, [who, scoreOpen]);
  useEffect(() => {
    if (!db) return;
    let active = true;
    gritCardPreview(who)
      .then((value) => {
        if (active) setRunningScore(value.balance);
      })
      .catch(() => {
        if (active) setRunningScore(null);
      });
    return () => {
      active = false;
    };
  }, [who]);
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
    move: special
      ? run || result
        ? "GRIT RUN"
        : "Stand by"
      : name(x) || "Training session",
    next: special ? "" : name(session.items[pos + 1]),
    sets: special || !x.id ? "" : "Set " + round + " / " + x.sets,
    dose:
      special || !x.id ? "" : x.reps ? x.reps + " reps" : x.seconds + " sec",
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
  async function ensureSession() {
    if (db)
      checked(
        await db.rpc("grit_live", {
          op: "open",
          payload: { id, athlete: who },
        }),
      );
    else {
      const rows = JSON.parse(localStorage.getItem("demo-reflections") || "[]");
      if (!rows.some((row) => row.id === id))
        localStorage.setItem(
          "demo-reflections",
          JSON.stringify([{ id, created: new Date().toISOString() }, ...rows]),
        );
    }
  }
  async function refreshScores() {
    const rows = await scores(who);
    setPaired(rows.find((row) => row.coach && row.athlete) || null);
    setCurrentScore(rows.find((row) => row.id === id) || null);
  }
  async function openScore(ending) {
    wait(true);
    try {
      await ensureSession();
      if (ending) finish();
      else {
        setScoreOpen(true);
        wait(false);
      }
    } catch {
      notify("Could not open scoring. Try again.");
      wait(false);
    }
  }
  async function changeBonus(undo = false) {
    const points = Number(bonusPoints),
      reason = bonusReason.trim();
    if (
      !undo &&
      (!Number.isInteger(points) || points < 1 || points > 100 || !reason)
    )
      return;
    wait(true);
    try {
      await ensureSession();
      const key = `${points}:${reason}`;
      if (!undo && pendingBonus.current?.key !== key)
        pendingBonus.current = { key, id: crypto.randomUUID() };
      await bonus(
        who,
        id,
        undo ? currentScore.bonusLast.id : pendingBonus.current.id,
        undo ? null : points,
        undo ? null : reason,
        undo,
      );
      await refreshScores();
      pendingBonus.current = null;
      if (!undo) setBonusReason("");
      notify(undo ? "Last bonus removed" : "Bonus added for this session");
    } catch {
      notify("Could not confirm the bonus. Check the connection and retry.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="remote">
      <div className="gym-display">
        <div className="gym-display-heading">
          <span>THE GRIT · LIVE</span>
          <time>
            {new Date(wallTime).toLocaleTimeString("en-US", {
              timeZone: "America/New_York",
              hour: "numeric",
              minute: "2-digit",
              second: "2-digit",
            })}{" "}
            ET
          </time>
        </div>
        <h1>{athleteName}</h1>
        <small>{special ? phase : "NOW TRAINING"}</small>
        <h2>{frame.move}</h2>
        <p>
          {frame.sets} {frame.dose}
        </p>
        <Clock frame={frame} />
        {!special && frame.next && <p>Next · {frame.next}</p>}
        <p className="gym-score">
          Running GRIT score ·{" "}
          {runningScore ?? (db ? "Unavailable" : "50 (demo)")}
        </p>
        <p className="gym-score">
          Latest paired GRIT score ·{" "}
          {paired
            ? `Athlete ${paired.athlete.reduce((sum, n) => sum + n * 5, 0)} / Coach ${paired.coach.reduce((sum, n) => sum + n * 5, 0)}${paired.bonus ? ` · Bonus +${paired.bonus}` : ""}`
            : "No paired score yet"}
        </p>
        <p className="gym-bonus">
          This session’s bonus · +{currentScore?.bonus || 0}
          {currentScore?.bonusLast?.reason
            ? ` · ${currentScore.bonusLast.reason}`
            : ""}
        </p>
        {encouragement && (
          <p className="gym-cheer" aria-live="polite">
            {encouragement} {athleteName}
          </p>
        )}
      </div>
      <div className="remote-legacy-status">
        <small>
          {alias || "Athlete"} / {phase} ·{" "}
          {offline ? "TV offline" : code ? "TV " + code : "HDMI / this device"}
        </small>
        <h2>{frame.move}</h2>
        <b>
          {frame.sets}　{frame.dose}
        </b>
        {!special && x.note && <p className="liveCue">{x.note}</p>}
        <Clock frame={frame} />
      </div>
      {!special && x.note && <p className="liveCue">Coaching cue · {x.note}</p>}
      {offline && <p role="alert">Separate TV connection unavailable.</p>}
      {!scoreOpen &&
        !bonusOpen &&
        !adjustOpen &&
        (safe ? (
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
                <button disabled={!x.id || !pos} onClick={() => move(pos - 1)}>
                  Previous
                </button>
                <button
                  disabled={
                    !x.id ||
                    (round === x.sets && pos === session.items.length - 1)
                  }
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
              <div className="row live-actions">
                <button
                  disabled={!!clock.since || testing || scoreOpen || bonusOpen}
                  onClick={() => reset("Safety check")}
                >
                  GRIT Run
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setAdjustOpen(true);
                    setBonusOpen(false);
                    setScoreOpen(false);
                  }}
                >
                  Adjust GRIT score
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setBonusOpen(false);
                    setSeparateScores(false);
                    openScore(false);
                  }}
                >
                  Score together
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setScoreOpen(false);
                    setBonusOpen(true);
                  }}
                >
                  Add bonus points
                </button>
                <button disabled={busy} onClick={() => openScore(true)}>
                  End & score
                </button>
              </div>
              <button disabled={testing || !!clock.since} onClick={checkHorn}>
                {testing ? "Testing…" : "Test gym horn"}
              </button>
              <button disabled={busy || scoreOpen || bonusOpen} onClick={close}>
                End session
              </button>
            </>
          )
        ))}
      {special && (
        <button onClick={() => reset()}>
          {armed ? "Disarm" : run ? "Abort run" : "Back to workout"}
        </button>
      )}
      {scoreOpen && (
        <div className="gym-score-panel">
          {separateScores || currentScore?.submitted ? (
            <>
              <p>
                Individual scoring: the athlete submits their reflection through
                their paired account.
              </p>
              <Ratings target={who} />
            </>
          ) : (
            <JointRatings
              target={who}
              entry={id}
              onSeparate={() => setSeparateScores(true)}
              onSaved={async () => {
                try {
                  await refreshScores();
                } catch {
                  notify("Ratings saved. Refresh scores to view them.");
                }
                setScoreOpen(false);
              }}
            />
          )}
          <button onClick={() => setScoreOpen(false)}>Back to session</button>
        </div>
      )}
      {adjustOpen && (
        <div className="gym-score-panel">
          <h3>Adjust running GRIT score</h3>
          <p>
            Enter a positive number to add points or a negative number to deduct
            points.
          </p>
          <label>
            Points
            <input
              type="number"
              min="-100"
              max="100"
              step="1"
              value={adjustAmount}
              onChange={(e) => {
                setAdjustAmount(e.target.value);
                pendingAdjustment.current = null;
              }}
            />
          </label>
          <label>
            Reason
            <input
              maxLength="160"
              value={adjustReason}
              onChange={(e) => {
                setAdjustReason(e.target.value);
                pendingAdjustment.current = null;
              }}
            />
          </label>
          <button
            className="hot"
            disabled={
              busy ||
              !adjustReason.trim() ||
              !Number.isInteger(Number(adjustAmount)) ||
              Number(adjustAmount) === 0 ||
              Math.abs(Number(adjustAmount)) > 100
            }
            onClick={async () => {
              wait(true);
              try {
                await ensureSession();
                pendingAdjustment.current ||= crypto.randomUUID();
                await adjustGrit(
                  who,
                  id,
                  pendingAdjustment.current,
                  Number(adjustAmount),
                  adjustReason.trim(),
                );
                pendingAdjustment.current = null;
                setAdjustReason("");
                setAdjustOpen(false);
                try {
                  const updated = await gritCardPreview(who);
                  setRunningScore(updated.balance);
                } catch {
                  setRunningScore(null);
                }
                notify("GRIT score adjusted");
              } catch {
                notify("Could not confirm the adjustment. Try again.");
              } finally {
                wait(false);
              }
            }}
          >
            Save adjustment
          </button>
          <button onClick={() => setAdjustOpen(false)}>Back to session</button>
        </div>
      )}
      {bonusOpen && (
        <div className="gym-score-panel">
          <h3>Extra credit for this session</h3>
          <p>
            Bonus points sit alongside the four ratings and can take the total
            above 100.
          </p>
          <label>
            Bonus points
            <input
              type="number"
              min="1"
              max="100"
              step="1"
              value={bonusPoints}
              onChange={(e) => setBonusPoints(e.target.value)}
            />
          </label>
          <label>
            What earned the bonus?
            <input
              maxLength="160"
              value={bonusReason}
              onChange={(e) => setBonusReason(e.target.value)}
              placeholder="Something above and beyond"
            />
          </label>
          <button
            className="hot"
            disabled={
              busy ||
              !bonusReason.trim() ||
              !Number.isInteger(Number(bonusPoints)) ||
              Number(bonusPoints) < 1 ||
              Number(bonusPoints) > 100
            }
            onClick={() => changeBonus(false)}
          >
            Award bonus
          </button>
          {currentScore?.bonusLast && (
            <button disabled={busy} onClick={() => changeBonus(true)}>
              Undo last bonus
            </button>
          )}
          <button onClick={() => setBonusOpen(false)}>Back to session</button>
        </div>
      )}
    </section>
  );
}

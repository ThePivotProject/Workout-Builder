import React, { useState, useEffect, useRef } from "react";
import { checked, db, saveRun } from "./auth";
import { GymDisplay } from "./gym-display";
import { Live } from "./live";
import { gymAudio } from "./gym-audio";
import {
  generateSession,
  gymSports,
  divisions,
  triggerTime,
  position,
} from "./gym-engine";

function publishGym(code, frame) {
  if (db) return db.rpc("grit_gym_screen", { code, frame }).then(checked);
  localStorage.setItem(
    "screen-" + code,
    JSON.stringify({ frame, time: Date.now() }),
  );
}
function useBroadcast(code, frame) {
  const [error, warn] = useState(false);
  const latest = useRef(frame),
    queue = useRef(Promise.resolve());
  latest.current = frame;
  const fingerprint = JSON.stringify(frame);
  useEffect(() => {
    if (!code) return;
    let alive = true;
    function send() {
      queue.current = queue.current.then(async () => {
        if (!alive) return;
        try {
          await publishGym(code, latest.current);
          if (alive) warn(false);
        } catch {
          if (alive) warn(true);
        }
      });
    }
    send();
    const t = setInterval(send, 4000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [code, fingerprint]);
  useEffect(
    () => () => {
      if (code)
        queue.current = queue.current
          .then(() => publishGym(code, null))
          .catch(() => {});
    },
    [code],
  );
  return code && error;
}

export function Gym(props) {
  const { people, notify } = props;
  const [legacy, setLegacy] = useState(false),
    [sport, selectSport] = useState(gymSports[0]);
  const [roster, setRoster] = useState([]),
    [guest, setGuest] = useState(false),
    [guestName, nameGuest] = useState("Guest");
  const [guestDiv, setGuestDiv] = useState(divisions[1]),
    [surprise, arm] = useState(true);
  const [minutes, setMinutes] = useState(30),
    [code, setCode] = useState(""),
    [plan, setPlan] = useState(null);
  const [now, tick] = useState(Date.now),
    [clock, setClock] = useState({ base: 0, since: 0 });
  const [run, setRun] = useState(null),
    [runnerId, setRunner] = useState(""),
    [clean, setClean] = useState(false);
  const [scheduled, schedule] = useState(null),
    [saving, setSaving] = useState(false);
  const [board, setBoard] = useState([]),
    [status, setStatus] = useState(""),
    [watchEnabled, setWatchEnabled] = useState(false),
    [watchStatus, setWatchStatus] = useState("");
  const audio = useRef(null),
    inFlight = useRef(false),
    priorSlot = useRef(null),
    manualDivision = useRef(new Set()),
    watchController = useRef(crypto.randomUUID()),
    watchCurrent = useRef(null),
    watchSaved = useRef(null);
  const group = guest
    ? [{ id: "guest", name: guestName.trim(), division: guestDiv }]
    : roster;
  const runner = group.find((x) => x.id === runnerId) || group[0];
  watchCurrent.current = { run, runner, guest, sport };
  const elapsedAt = (t) =>
    Math.min(
      plan?.total || 0,
      clock.base + (clock.since ? Math.max(0, t - clock.since) : 0),
    );
  const elapsed = elapsedAt(now),
    { slot, next } = plan ? position(plan, elapsed) : {};
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), plan ? 100 : 1000);
    return () => clearInterval(id);
  }, [plan]);
  useEffect(() => () => audio.current?.close(), []);
  async function enableSound() {
    try {
      audio.current ??= gymAudio();
      await audio.current.enable();
    } catch {
      notify("Audio unavailable. Check the TV audio output.");
    }
  }
  function takeover(automatic = false) {
    if (run || !plan || (!automatic && elapsedAt(Date.now()) >= plan.total))
      return;
    const base = automatic
      ? Math.max(clock.base, scheduled)
      : elapsedAt(Date.now());
    setClock({ base, since: 0 });
    schedule(null);
    setBoard([]);
    setStatus("");
    setRun({
      phase: "ready",
      resume: !!clock.since,
      event: crypto.randomUUID(),
    });
    audio.current?.play(true);
  }
  useEffect(() => {
    if (!clock.since || run || !plan) return;
    if (scheduled !== null && elapsed >= scheduled) {
      takeover(true);
      return;
    }
    if (priorSlot.current !== null && priorSlot.current !== slot?.start)
      audio.current?.play();
    priorSlot.current = slot?.start;
    if (elapsed >= plan.total) setClock({ base: plan.total, since: 0 });
  }, [slot, elapsed, scheduled, clock, run, plan]);
  async function togglePerson(person) {
    if (guest) {
      setGuest(false);
      changeSport("Softball");
      if (roster.some((p) => p.id === person.id)) return;
    }
    if (roster.some((p) => p.id === person.id)) {
      manualDivision.current.delete(person.id);
      setRoster((old) => old.filter((p) => p.id !== person.id));
      return;
    }
    setGuest(false);
    setRoster((old) => [...old, { ...person, division: "" }]);
    try {
      const profile = db
        ? checked(await db.rpc("grit_preview", { target: person.id })).profile
        : JSON.parse(localStorage.getItem("grit-fictional-profile") || "{}");
      if (
        divisions.includes(profile?.ageDivision) &&
        !manualDivision.current.has(person.id)
      )
        setRoster((old) =>
          old.map((p) =>
            p.id === person.id ? { ...p, division: profile.ageDivision } : p,
          ),
        );
    } catch {
      notify("Profile unavailable. Choose the runner’s division below.");
    }
  }
  function changeSport(value) {
    selectSport(value);
    arm(value !== "Adult Fitness");
  }
  function generate() {
    const created = generateSession(sport, minutes);
    setPlan(created);
    setClock({ base: 0, since: 0 });
    tick(Date.now());
    schedule(surprise ? triggerTime(created.total) : null);
    setRunner(group[0].id);
    priorSlot.current = null;
  }
  function reset() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    setPlan(null);
    setWatchEnabled(false);
    setClean(false);
    setRun(null);
    setStatus("");
    setBoard([]);
    setClock({ base: 0, since: 0 });
  }
  function startRun() {
    enableSound();
    setRun({
      ...run,
      phase: "timing",
      since: Date.now(),
      start: performance.now(),
      attempt: crypto.randomUUID(),
    });
  }
  async function upload(payload) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setStatus("Saving…");
    try {
      setBoard(await saveRun(payload));
      setStatus(db ? "Time Saved!" : "Time Saved! · local demo");
    } catch {
      setStatus("Upload failed · retry");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }
  function stopRun() {
    const cs = Math.max(1, Math.round((performance.now() - run.start) / 10));
    const payload = {
      attempt: run.attempt,
      runner: guest ? null : runner.id,
      guest_name: runner.name,
      sport_name: sport,
      division: runner.division,
      cs,
      finished: new Date().toISOString(),
    };
    setRun({ ...run, phase: "result", payload, cs });
    upload(payload);
  }
  function resume() {
    const time = Date.now();
    tick(time);
    setClock({ ...clock, since: run.resume ? time : 0 });
    setRun(null);
    setWatchEnabled(false);
  }
  useEffect(() => {
    if (!watchEnabled || !db || !run?.event) return;
    const event = run.event;
    const controller = watchController.current;
    let active = true;
    let established = false;
    let timer;
    async function sync() {
      try {
        const state = checked(await db.rpc("grit_watch", {
          op: established ? "sync" : "activate", controller, event,
        }));
        if (!active || !state) return;
        established = true;
        setWatchStatus("Apple Watch ready");
        const current = watchCurrent.current;
        if (current.run?.event !== event) return;
        if (state.phase === "timing" && current.run.phase === "ready") {
          const since = Date.parse(state.started);
          setRun((previous) => previous?.event === event && previous.phase === "ready"
            ? { ...previous, phase: "timing", since, start: performance.now() - Math.max(0, Date.now() - since), attempt: event }
            : previous);
        }
        if (state.phase === "result" && watchSaved.current !== event) {
          watchSaved.current = event;
          const cs = Math.max(1, Math.round((Date.parse(state.stopped) - Date.parse(state.started)) / 10));
          const payload = {
            attempt: event,
            runner: current.guest ? null : current.runner.id,
            guest_name: current.runner.name,
            sport_name: current.sport,
            division: current.runner.division,
            cs,
            finished: new Date(state.stopped).toISOString(),
          };
          setRun((previous) => previous?.event === event
            ? { ...previous, phase: "result", payload, cs, attempt: event }
            : previous);
          upload(payload);
        }
      } catch (error) {
        if (active) setWatchStatus("Watch connection unavailable · " + error.message);
      } finally {
        if (active) timer = setTimeout(() => sync(), 750);
      }
    }
    sync();
    return () => {
      active = false;
      clearTimeout(timer);
      db.rpc("grit_watch", { op: "close", controller }).then(() => {}).catch(() => {});
    };
  }, [watchEnabled, run?.event]);
  async function watchCommand(op) {
    try {
      await db.rpc("grit_watch", { op, event: run.event }).then(checked);
    } catch (error) {
      setWatchStatus(error.message);
    }
  }
  const frame = plan
    ? {
        gym: true,
        sport,
        move: slot?.id || "",
        next:
          (slot?.recovery
            ? plan.slots[plan.slots.indexOf(slot) + 1]?.id
            : next?.id) || "",
        block: slot?.block,
        set: slot?.set,
        recovery: slot?.recovery,
        end: slot ? slot.start + slot.duration : plan.total,
        total: plan.total,
        ...clock,
        run: run?.phase || "",
        runner: run ? runner?.name : "",
        runSince: run?.since || 0,
        cs: run?.cs || 0,
        attempt: run?.event || "",
        saved: status,
        board: divisions.flatMap((d) =>
          board.filter((r) => r.division === d).slice(0, 5),
        ),
        clean,
      }
    : null;
  const pairingError = useBroadcast(
    plan && /^[0-9a-f]{10}$/.test(code) ? code : "",
    frame,
  );
  if (legacy)
    return (
      <>
        <button onClick={() => setLegacy(false)}>Back to Live Gym</button>
        <Live {...props} />
      </>
    );
  if (!plan)
    return (
      <section className="gym-setup">
        <div className="gym-brand">
          <img src="./grit.webp" alt="The GRIT" />
          <time>
            {new Date(now).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </div>
        <div className="gym-setup-body">
          <div>
            <h1>Live Gym</h1>
            <label>
              Sport
              <select
                aria-label="Sport"
                value={sport}
                onChange={(e) => changeSport(e.target.value)}
              >
                {gymSports.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Session length</legend>
              <div className="gym-actions">
                {[30, 45, 60].map((n) => (
                  <button
                    key={n}
                    aria-pressed={n === minutes}
                    onClick={() => setMinutes(n)}
                  >
                    {n} min
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="gym-check">
              <input
                type="checkbox"
                checked={surprise}
                onChange={(e) => arm(e.target.checked)}
              />{" "}
              Surprise Grit Run
            </label>
          </div>
          <div>
            <fieldset>
              <legend>Active athletes</legend>
              <div className="gym-roster">
                {people.map((p) => (
                  <label className="gym-check" key={p.id}>
                    <input
                      type="checkbox"
                      checked={!guest && roster.some((r) => r.id === p.id)}
                      onChange={() => togglePerson(p)}
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="gym-check">
              <input
                type="checkbox"
                checked={guest}
                onChange={(e) => {
                  setGuest(e.target.checked);
                  if (e.target.checked) changeSport("Adult Fitness");
                }}
              />
              Adult / Guest
            </label>
            {guest && (
              <label>
                Guest name
                <input
                  maxLength={100}
                  value={guestName}
                  onChange={(e) => nameGuest(e.target.value)}
                />
              </label>
            )}
            {group.map((p) => (
              <label key={p.id}>
                {p.name || "Guest"} · Age division
                <select
                  value={p.division}
                  onChange={(e) => {
                    if (guest) setGuestDiv(e.target.value);
                    else {
                      manualDivision.current.add(p.id);
                      setRoster(
                        roster.map((r) =>
                          r.id === p.id
                            ? { ...r, division: e.target.value }
                            : r,
                        ),
                      );
                    }
                  }}
                >
                  <option value="" disabled>
                    Choose division
                  </option>
                  {divisions.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
        <div className="gym-actions">
          <button
            className="hot"
            disabled={
              !group.length ||
              group.some((p) => !p.division || !p.name) ||
              (!!code && code.length !== 10)
            }
            onClick={generate}
          >
            Generate {minutes}-minute workout
          </button>
          <button onClick={() => setLegacy(true)}>
            Assigned workouts & coaching tools
          </button>
          <button onClick={props.openPrograms}>Build a Program</button>
          <button onClick={props.openHub}>Training hub</button>
        </div>
        <details>
          <summary>Pair a separate TV</summary>
          <label>
            TV code
            <input
              value={code}
              maxLength={11}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-f0-9]/g, "")
                    .slice(0, 10),
                )
              }
            />
          </label>
          <a href={db ? "?tv" : "?demoTV"} target="_blank" rel="noreferrer">
            Open TV display
          </a>
        </details>
      </section>
    );
  const saved = status.startsWith("Time Saved!");
  return (
    <GymDisplay frame={frame}>
      <div className="gym-actions">
        {!run ? (
          <>
            {elapsed < plan.total && (
              <button
                className="hot"
                onClick={() => {
                  enableSound();
                  const t = Date.now();
                  tick(t);
                  setClock(
                    clock.since
                      ? { base: elapsedAt(t), since: 0 }
                      : { base: clock.base, since: t },
                  );
                }}
              >
                {clock.since ? "Pause" : clock.base ? "Resume" : "Start"}
              </button>
            )}
            {slot && (
              <button
                onClick={() => {
                  const t = Date.now(),
                    jump = next?.start ?? plan.total;
                  if (scheduled !== null)
                    schedule(scheduled + Math.max(0, jump - elapsedAt(t)));
                  tick(t);
                  setClock({ base: jump, since: clock.since ? t : 0 });
                }}
              >
                Next exercise
              </button>
            )}
            {slot && (
              <button
                onClick={async () => {
                  await enableSound();
                  takeover();
                }}
              >
                Trigger Grit Run Now
              </button>
            )}
            <button aria-pressed={clean} onClick={() => setClean(!clean)}>
              TV Clean Mode
            </button>
            {!clean && (
              <>
                <button onClick={reset}>Reset</button>
                <button
                  onClick={() =>
                    document.documentElement
                      .requestFullscreen?.()
                      .catch(() => notify("Fullscreen unavailable."))
                  }
                >
                  Fullscreen
                </button>
              </>
            )}
          </>
        ) : (
          <>
            {run.phase === "ready" && (
              <>
                <label>
                  Runner
                  <select
                    value={runner.id}
                    onChange={(e) => setRunner(e.target.value)}
                  >
                    {group.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                {db && (
                  <button aria-pressed={watchEnabled} onClick={() => setWatchEnabled(!watchEnabled)}>
                    {watchEnabled ? "Disconnect Apple Watch" : "Connect Apple Watch"}
                  </button>
                )}
                <button className="hot" onClick={watchEnabled ? () => watchCommand("start") : startRun}>
                  Start run
                </button>
                <button onClick={resume}>Resume workout</button>
              </>
            )}
            {run.phase === "timing" && (
              <button className="hot" onClick={watchEnabled ? () => watchCommand("stop") : stopRun}>
                Stop run
              </button>
            )}
            {run.phase === "result" &&
              (saved ? (
                <>
                  <button className="hot" onClick={resume}>
                    Resume workout
                  </button>
                  <button
                    onClick={() => {
                      setStatus("");
                      setWatchEnabled(false);
                      setRun({ ...run, phase: "ready", cs: 0, event: crypto.randomUUID() });
                    }}
                  >
                    Time another runner
                  </button>
                </>
              ) : (
                <button disabled={saving} onClick={() => upload(run.payload)}>
                  Retry upload
                </button>
              ))}
          </>
        )}
        {watchEnabled && <span role="status">{watchStatus}</span>}
        {pairingError && (
          <span role="alert">Paired TV disconnected · reconnecting</span>
        )}
      </div>
    </GymDisplay>
  );
}

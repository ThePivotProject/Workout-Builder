import React, { useEffect, useMemo, useRef, useState } from "react";
import { byId } from "./library";
import { intervals } from "./intervals";
import { HowTo } from "./how-to";
import { publish } from "./screen";
import { db, family } from "./auth";
import "./gym-tv.css";

export function GymTV({ items, close }) {
  const [windowSeconds, adjust] = useState(40);
  const steps = useMemo(
    () => intervals(items, windowSeconds),
    [items, windowSeconds],
  );
  const [base, setBase] = useState(0),
    [since, startAt] = useState(null),
    [now, tick] = useState(0);
  const [sound, mute] = useState(true),
    [code, pair] = useState(""),
    [pairError, warn] = useState("");
  const audio = useRef(null),
    surface = useRef(null);
  const elapsed = base + (since === null ? 0 : Math.max(0, now - since) / 1000);
  const position = steps.findIndex((step) => elapsed < step.end);
  const step = steps[position],
    exercise = step && byId[step.item.id];
  const next =
    step && steps.slice(position + 1).find((s) => s.phase === "Work");
  const left = step ? Math.ceil(step.end - elapsed) : 0;
  const dose =
    step &&
    (step.item.reps ? step.item.reps + " reps" : step.item.seconds + " sec");
  const started = since !== null || base > 0;
  function start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (sound && Audio) {
      audio.current ||= new Audio();
      audio.current.resume().catch(() => {});
    }
    const t = performance.now();
    tick(t);
    startAt(t);
  }
  useEffect(() => {
    if (since === null) return;
    const id = setInterval(() => tick(performance.now()), 120);
    return () => clearInterval(id);
  }, [since]);
  useEffect(() => {
    if (since === null || !sound || audio.current?.state !== "running") return;
    const ctx = audio.current,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = step?.phase === "Work" ? 760 : 430;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.24);
  }, [position, since, sound]);
  useEffect(() => {
    if (!step && since !== null) {
      setBase(steps.at(-1)?.end || 0);
      startAt(null);
    }
  }, [step, since, steps]);
  useEffect(
    () => () => {
      audio.current?.close().catch(() => {});
    },
    [],
  );
  useEffect(() => {
    if (!/^[a-f0-9]{10}$/.test(code) || !step) return;
    let active = true,
      id;
    async function send() {
      const seconds =
        base + (since === null ? 0 : (performance.now() - since) / 1000);
      try {
        await publish(code, {
          move: exercise.name,
          phase: step.phase,
          sets: "Set " + step.set + " / " + step.item.sets,
          dose,
          next: next ? byId[next.item.id].name : "",
          limit: step.duration * 1000,
          base: Math.max(0, (seconds - step.end + step.duration) * 1000),
          since: since === null ? 0 : Date.now(),
        });
        if (active) warn("");
      } catch {
        if (active) warn("Display connection unavailable");
      }
      if (active) id = setTimeout(send, 2500);
    }
    send();
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [code, step, base, since, exercise, dose, next]);
  function toggleTimer() {
    if (since === null) return start();
    setBase(base + (performance.now() - since) / 1000);
    startAt(null);
  }
  function jump(seconds) {
    setBase(seconds);
    if (since !== null) {
      const t = performance.now();
      tick(t);
      startAt(t);
    }
  }
  return (
    <section ref={surface} className="gym-tv" data-phase={step?.phase}>
      <header>
        <b>Gym TV · {step ? step.phase : "Finished"}</b>
        <div>
          <button
            onClick={() =>
              surface.current?.requestFullscreen?.().catch(() => {})
            }
          >
            Fullscreen
          </button>{" "}
          <button onClick={close}>Exit</button>
        </div>
      </header>
      {step ? (
        <>
          <div className="gym-main">
            <div>
              <small>
                {step.item.block || exercise.category} · Set {step.set} /{" "}
                {step.item.sets}
              </small>
              <h1>{exercise.name}</h1>
              <strong>
                {dose} {step.item.distance && " · " + step.item.distance}
              </strong>
            </div>
            <output aria-label="Time remaining">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </output>
          </div>
          <HowTo exercise={exercise} />
          <footer>
            <strong>Next · {next ? byId[next.item.id].name : "Finish"}</strong>
            <div className="gym-controls">
              {!started && items.some((x) => x.reps && !x.work_seconds) && (
                <label>
                  Rep station{" "}
                  <select
                    value={windowSeconds}
                    onChange={(e) => adjust(Number(e.target.value))}
                  >
                    {[20, 30, 40, 45, 60, 90].map((n) => (
                      <option key={n} value={n}>
                        {n}s
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!started && db && !family && (
                <label>
                  Pair TV{" "}
                  <input
                    maxLength={10}
                    value={code}
                    placeholder="Display code"
                    onChange={(e) =>
                      pair(e.target.value.toLowerCase().replace(/\s/g, ""))
                    }
                  />
                </label>
              )}
              <button onClick={() => mute(!sound)}>
                Sound {sound ? "on" : "off"}
              </button>
              <button onClick={() => jump(step.end)}>Skip</button>
              <button className="hot" onClick={toggleTimer}>
                {since === null ? (started ? "Resume" : "Start") : "Pause"}
              </button>
            </div>
            {pairError && <small role="status">{pairError}</small>}
          </footer>
        </>
      ) : (
        <>
          <h1>Session complete</h1>
          <button
            onClick={() => {
              setBase(0);
              startAt(null);
            }}
          >
            Restart session
          </button>
        </>
      )}
    </section>
  );
}

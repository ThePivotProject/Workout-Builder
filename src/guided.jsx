import { prescriptionText } from "./pillars";
import React, { useState, useEffect } from "react";
import { byId, variations } from "./library";
import { Modal } from "./components";
import { Deck } from "./deck";
import { Photos } from "./photos";
function Movement({ x, respond }) {
  const e = byId[x.id],
    [level, setLevel] = useState(x.variation);
  const [round, next] = useState(1),
    [phase, setPhase] = useState("Work"),
    [left, time] = useState(x.reps ? 0 : x.seconds),
    [running, run] = useState(false);
  function advance() {
    if (phase === "Rest") {
      next(round + 1);
      setPhase("Work");
      time(x.reps ? 0 : x.seconds);
      run(!x.reps);
    } else if (round < x.sets) {
      setPhase("Rest");
      time(x.rest);
      run(true);
    } else {
      setPhase("Confirm");
      run(false);
      time(0);
    }
  }
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const timer = setInterval(() => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      time(n);
      if (!n) {
        clearInterval(timer);
        advance();
      }
    }, 150);
    return () => clearInterval(timer);
  }, [running, phase, round]);
  return (
    <div>
      <small>
        {e.category} · Set {round} / {x.sets}
      </small>
      <h2>{e.name}</h2>
      <Photos exercise={e} />
      <div className="row">
        {variations.map((v, i) => (
          <button
            key={v}
            disabled={i > x.variation}
            aria-pressed={level === i}
            onClick={() => setLevel(i)}
          >
            {v}
          </button>
        ))}
      </div>
      <p>
        {[e.easy, e.action, e.hard][level]} · {e.cue}
      </p>
      <p>{prescriptionText(x)}</p>
      {x.distance && <p>{x.distance} per effort</p>}
      {x.note && <p>{x.note}</p>}
      <div className="row">
        {phase === "Confirm" ? (
          <button className="hot" onClick={() => respond("Completed")}>
            Confirm completed
          </button>
        ) : phase === "Work" && x.reps ? (
          <button className="hot" onClick={advance}>
            {x.reps} reps · Finish set
          </button>
        ) : (
          <>
            <h2>
              {phase} · {left}s
            </h2>
            <button className="hot" onClick={() => run(!running)}>
              {running ? "Pause" : "Start timer"}
            </button>
          </>
        )}
      </div>
      <div className="row">
        <button onClick={() => respond("Declined")}>Decline</button>
        <button onClick={() => respond("Request modification")}>
          Request modification
        </button>
      </div>
    </div>
  );
}
export function Guided({ items, done, mark, close, finish, preview }) {
  const [pos, seek] = useState(0);
  return (
    <Modal close={close}>
      <div className="guide">
        <small>{preview ? "Coach preview · " : ""}Guided workout</small>
        <Deck label="Movement" page={pos} onPage={seek}>
          {items.map((x, i) => (
            <div key={i}>
              {i === pos && (
                <Movement
                  x={x}
                  respond={(v) => {
                    mark({ ...done, [i]: v });
                    seek(i + 1);
                  }}
                />
              )}
            </div>
          ))}
          <section>
            <h2>Session summary</h2>
            {["Completed", "Declined", "Request modification", "Pending"].map(
              (v) => (
                <p key={v}>
                  {v} ·{" "}
                  {items.filter((_, i) => (done[i] || "Pending") === v).length}
                </p>
              ),
            )}
            <button className="hot" onClick={() => finish(false)}>
              Review check-in
            </button>
          </section>
        </Deck>
        <button onClick={() => finish(true)}>Stop · Pain or injury</button>
      </div>
    </Modal>
  );
}

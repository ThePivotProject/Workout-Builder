import React, { useEffect, useState } from "react";
import { byId } from "./library";
import { media } from "./assets";
import { divisions, blockNames, minutesText, runTime } from "./gym-engine";
import { Board } from "./gym-board";
import "./gym.css";

export function GymDisplay({ frame: f, children }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => tick((n) => n + 1),
      f.run === "timing" ? 32 : 200,
    );
    return () => clearInterval(t);
  }, [f.run]);
  const now = Date.now(),
    elapsed = Math.min(
      f.total,
      f.base + (f.since ? Math.max(0, now - f.since) : 0),
    );
  const cs =
    f.run === "timing"
      ? Math.floor(Math.max(0, now - f.runSince) / 10)
      : f.cs || 0;
  const current = byId[f.move],
    next = byId[f.next],
    visual = media(f.move);
  return (
    <section
      data-session-end={f.since ? f.since + f.total - f.base : undefined}
      className={
        "gym-stage" +
        (f.run ? " grit-takeover" : "") +
        (f.clean ? " clean" : "")
      }
    >
      <div className="gym-mast">
        <img src="./grit.webp" alt="The GRIT" />
        <div>
          <small>Local time</small>
          <time>
            {new Date(now).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </div>
        <div>
          <small>Session remaining</small>
          <strong>{minutesText(f.total - elapsed)}</strong>
        </div>
      </div>
      {f.run ? (
        <>
          <div className="grit-title">
            <h1>GRIT RUN!</h1>
            <strong>{f.runner}</strong>
          </div>
          {f.run === "result" ? (
            <>
              <div className="grit-scoreline">
                <strong>{runTime(cs)}</strong>
                <b role="status">{f.saved}</b>
              </div>
              <div className="gym-boards">
                {divisions.map((d) => (
                  <Board compact key={d} rows={f.board} division={d} />
                ))}
              </div>
            </>
          ) : (
            <div className="grit-race">
              <ol>
                <li>
                  20-second battle ropes <b>Max effort</b>
                </li>
                <li>Agility ladder sprint out</li>
                <li>
                  Sled push to the far end of the big space outside the gym
                </li>
              </ol>
              <div className={"grit-timing" + (cs >= 6000 ? " overtime" : "")}>
                <small>Run stopwatch</small>
                <strong>{runTime(cs)}</strong>
                <progress
                  max="6000"
                  value={Math.max(0, 6000 - cs)}
                  aria-label="Beat the clock"
                />
                <b>
                  {cs >= 6000 ? "OVER TIME" : runTime(6000 - cs) + " remaining"}
                </b>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="gym-floor">
            <article>
              <small>
                {f.sport} / {blockNames[f.block] || "Session"}
              </small>
              <h1>
                {current
                  ? f.recovery
                    ? "Recover & reset"
                    : current.name
                  : "Workout complete"}
              </h1>
              {current && (
                <>
                  <strong className="gym-interval">
                    {minutesText(f.end - elapsed)}{" "}
                    <small>
                      {f.recovery
                        ? "Transition"
                        : f.set
                          ? "Set " + f.set + " of 2"
                          : "Work interval"}
                    </small>
                  </strong>
                  {!f.recovery && (
                    <div className="gym-cues">
                      {visual.status === "approved" && (
                        <div className="gym-demo">
                          {[visual.start, visual.finish].map((file, i) => (
                            <img
                              key={file}
                              src={"./" + file}
                              alt={current.name + (i ? " finish" : " start")}
                            />
                          ))}
                        </div>
                      )}
                      <p>{current.start}</p>
                      <p>{current.action}</p>
                      <b>{current.cue || current.finish}</b>
                    </div>
                  )}
                </>
              )}
            </article>
            <aside>
              <small>Up next</small>
              <h2>{next?.name || "Finish"}</h2>
              {next && (
                <p>
                  Equipment
                  <br />
                  <b>{next.gear}</b>
                </p>
              )}
            </aside>
          </div>
          <div className="gym-progress">
            <span>{current ? blockNames[f.block] : "Complete"}</span>
            <b>
              {minutesText(elapsed)} / {minutesText(f.total)}
            </b>
            <progress
              aria-label="Session progress"
              value={elapsed}
              max={f.total}
            />
          </div>
        </>
      )}
      {children}
    </section>
  );
}

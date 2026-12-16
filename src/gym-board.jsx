import React, { useEffect, useState } from "react";
import { runStandings } from "./auth";
import { divisions, runTime } from "./gym-engine";

export function Board({ rows, division, compact = false }) {
  const group = rows.filter((row) => row.division === division);
  return (
    <section className="grit-board">
      <h3>{division}</h3>
      {group.length ? (
        <ol>
          {(compact ? group.slice(0, 5) : group).map((r, i) => (
            <li key={i} className={r.own ? "my-run" : ""}>
              <b>#{r.rank}</b>
              <span>
                {r.name}
                {r.own && " · You"}
                <small>{r.sport}</small>
              </span>
              <strong>{runTime(r.cs)}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <p>No times recorded yet.</p>
      )}
    </section>
  );
}
export function MobileBoard({ initialDivision, target }) {
  const [division, select] = useState(initialDivision || divisions[0]);
  const [rows, show] = useState(null),
    [error, warn] = useState("");
  useEffect(() => {
    let alive = true,
      busy = false;
    async function refresh() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const board = await runStandings(target);
        if (alive) {
          show(board);
          warn("");
        }
      } catch {
        if (alive)
          warn(
            "Standings unavailable. Check your connection or sign in again.",
          );
      } finally {
        busy = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [target]);
  const own = rows?.find((row) => row.own && row.division === division);
  return (
    <section className="grit-mobile">
      <h2>Grit Run Leaderboard</h2>
      <div className="gym-actions">
        {divisions.map((d) => (
          <button
            key={d}
            aria-pressed={d === division}
            onClick={() => select(d)}
          >
            {d}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {rows ? (
        <>
          <p className="grit-pr">
            {own
              ? "Your rank #" + own.rank + " · Your PR " + runTime(own.cs)
              : "Your first recorded run in this division will appear here."}
          </p>
          <Board rows={rows} division={division} />
        </>
      ) : (
        !error && <p>Loading standings…</p>
      )}
    </section>
  );
}

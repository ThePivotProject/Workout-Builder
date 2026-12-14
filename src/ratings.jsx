import { weeks } from "./overview";
import { Deck } from "./deck";
import React, { useEffect, useState } from "react";
import { scores } from "./auth";
const pillars = ["Growth", "Resilience", "Intent", "Teamwork"];
const total = (a) => a.reduce((s, v) => s + v * 5, 0);
export function Ratings({ target }) {
  const [trend, toggle] = useState(false);
  const [rows, set] = useState([]),
    [selected, pick] = useState(""),
    [values, rate] = useState([0, 0, 0, 0]),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const row = rows.find((r) => r.id === selected) || rows[0];
  async function sync(submit = false) {
    wait(true);
    warn("");
    try {
      const result = await scores(
        target,
        submit ? row.id : null,
        submit ? values : null,
      );
      set(result);
      pick(selected || result[0]?.id || "");
      rate([0, 0, 0, 0]);
    } catch {
      warn("Could not update. Refresh or sign in again.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    sync();
  }, []);
  if (trend) {
    const groups = weeks(rows);
    return (
      <section className="ratings trends">
        <div className="row">
          <h2>The GRIT · Weekly</h2>
          <button onClick={() => toggle(false)}>Sessions</button>
        </div>
        <small>Monday start · paired scores only · out of 100</small>
        {!groups.length && <p>Trends appear after both scores are locked.</p>}
        <Deck label="Week" size={2}>
          {groups.map((w) => (
            <article key={w.start}>
              <small>
                {w.start} · {w.count} paired
              </small>
              {["coach", "athlete"].map((k) => (
                <div key={k}>
                  {k === "coach" ? "Coach" : "Athlete"} · {w[k]}
                  <progress aria-label={k} max={100} value={w[k]} />
                </div>
              ))}
            </article>
          ))}
        </Deck>
      </section>
    );
  }
  return (
    <section className="ratings">
      <div className="row">
        <h2>{target ? "Coach" : "My"} score</h2>
        <button disabled={busy} onClick={() => toggle(true)}>
          Weekly
        </button>
        <button disabled={busy} onClick={() => sync()}>
          Refresh
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!row ? (
        <p>{busy ? "Loading…" : "No live sessions yet."}</p>
      ) : (
        <>
          <select
            aria-label="Live session"
            disabled={busy}
            value={row.id}
            onChange={(e) => {
              pick(e.target.value);
              rate([0, 0, 0, 0]);
            }}
          >
            {rows.map((r) => (
              <option value={r.id} key={r.id}>
                {new Date(r.created).toLocaleString()} ·{" "}
                {r.coach ? "Compare" : r.submitted ? "Waiting" : "Rate"}
              </option>
            ))}
          </select>
          {row.coach ? (
            <>
              <table>
                <thead>
                  <tr>
                    <th>Pillar</th>
                    <th>Coach</th>
                    <th>Athlete</th>
                  </tr>
                </thead>
                <tbody>
                  {pillars.map((p, i) => (
                    <tr key={p}>
                      <td>{p}</td>
                      <td>{row.coach[i]}</td>
                      <td>{row.athlete[i]}</td>
                    </tr>
                  ))}
                  <tr>
                    <th>Out of 100</th>
                    <th>{total(row.coach)}</th>
                    <th>{total(row.athlete)}</th>
                  </tr>
                </tbody>
              </table>
              <p>Where did we see things differently? What helped you today?</p>
            </>
          ) : row.submitted ? (
            <p>
              Locked in. Refresh after both scores are in to compare privately.
            </p>
          ) : (
            <>
              <p>1 · Needs support　3 · On track　5 · Exceptional</p>
              {pillars.map((p, i) => (
                <div className="scale" key={p}>
                  <b>{p}</b>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      aria-label={p + " " + n}
                      key={n}
                      aria-pressed={values[i] === n}
                      onClick={() =>
                        rate(values.map((v, j) => (j === i ? n : v)))
                      }
                    >
                      {n}
                    </button>
                  ))}
                </div>
              ))}
              <p>
                Rate choices. Speaking up about pain or declining a movement
                never costs points.
              </p>
              <button
                className="hot"
                disabled={busy || values.includes(0)}
                onClick={() => sync(true)}
              >
                Lock my score
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}

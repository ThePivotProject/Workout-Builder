import { weeks } from "./overview";
import { Deck } from "./deck";
import React, { useEffect, useState } from "react";
import { scores, jointScores } from "./auth";
const pillars = ["Growth", "Resilience", "Intent", "Teamwork"];
const total = (a) => a.reduce((s, v) => s + v * 5, 0);
export function JointRatings({ target, entry, onSaved, onSeparate }) {
  const [side, setSide] = useState("Coach"),
    [coach, setCoach] = useState([0, 0, 0, 0]),
    [athlete, setAthlete] = useState([0, 0, 0, 0]),
    [confirmed, confirm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const values = side === "Coach" ? coach : athlete,
    setValues = side === "Coach" ? setCoach : setAthlete;
  async function save() {
    setBusy(true);
    setError("");
    try {
      await jointScores(target, entry, coach, athlete);
      await onSaved();
    } catch {
      setError(
        "Could not save both ratings. If either rating was already submitted, use individual scoring instead.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ratings joint-ratings">
      <h2>Score together</h2>
      <p>
        Each person chooses their own ratings. Both are saved together after
        review.
      </p>
      <div className="row">
        <button
          aria-pressed={side === "Coach"}
          onClick={() => setSide("Coach")}
        >
          Coach ratings
        </button>
        <button
          aria-pressed={side === "Athlete"}
          onClick={() => setSide("Athlete")}
        >
          Athlete ratings
        </button>
      </div>
      <small>
        {side === "Coach" ? "Coach" : "Athlete"} · 1 needs support · 3 on track
        · 5 exceptional
      </small>
      {pillars.map((pillar, i) => (
        <div className="scale" key={pillar}>
          <b>{pillar}</b>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              aria-label={`${side} ${pillar} ${n}`}
              aria-pressed={values[i] === n}
              onClick={() => setValues(values.map((v, j) => (i === j ? n : v)))}
            >
              {n}
            </button>
          ))}
        </div>
      ))}
      <p>
        Coach: {coach.includes(0) ? "Not complete" : total(coach)} · Athlete:{" "}
        {athlete.includes(0) ? "Not complete" : total(athlete)}
      </p>
      <label>
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => confirm(e.target.checked)}
        />{" "}
        The athlete chose and reviewed their ratings.
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        className="hot"
        disabled={
          busy || !confirmed || coach.includes(0) || athlete.includes(0)
        }
        onClick={save}
      >
        Save both ratings
      </button>
      <button disabled={busy} onClick={onSeparate}>
        Use individual scoring instead
      </button>
    </section>
  );
}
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
        <small>
          Monday start · paired base ratings out of 100 · session bonuses
          excluded
        </small>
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
          {!!row.bonus && (
            <p>
              Session bonus · +{row.bonus}
              {row.bonusLast?.reason ? ` · ${row.bonusLast.reason}` : ""}
            </p>
          )}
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
                  {!!row.bonus && (
                    <tr>
                      <th>With bonus</th>
                      <th>{total(row.coach) + row.bonus}</th>
                      <th>{total(row.athlete) + row.bonus}</th>
                    </tr>
                  )}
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

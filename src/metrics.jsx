import {gritProgress} from "./auth";
import {progressMessage} from "./progress-model";
import React, { useState } from "react";
import { Deck } from "./deck";
import { write } from "./storage";
import { protocols, CameraEntry, weekInfo } from "./camera-metrics";
export const tests = {
  ...protocols,
  circuit: ["GRIT Performance Circuit", "/25", "Five coach-rated movement criteria; record through Performance Circuit."],
  legDrive: ["Leg drive · archived", "m/s", "Historical knee lift speed"],
  vertical: ["Vertical jump", "in", "Jump height above standing reach"],
  broad: ["Broad jump", "in", "Takeoff line to nearest heel"],
  dash20: ["20-yard dash", "s", "Elapsed time over 20 yards"],
  dash40: ["40-yard dash", "s", "Elapsed time over 40 yards"],
  swing: ["Swing speed", "mph", "Bat speed from a calibrated swing sensor"],
  thrust: [
    "Hip-thrust acceleration",
    "m/s²",
    "Peak upward acceleration from a sensor. Record load and sensor position.",
  ],
};
function today() {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
export function Metrics({
  athlete,
  people,
  rows = [],
  ageBoard,
  store,
  notify,
}) {
  const [target, choose] = useState(people[0]?.id || ""),
    [test, set] = useState("vertical"),
    [adding, add] = useState(false),
    [busy, wait] = useState(false);
  const [title, unit, hint] = tests[test];
  const lowerIsBetter = test === "dash20" || test === "dash40";
  const list = rows
    .filter((r) => r.test === test && (athlete || r.athlete === target))
    .sort((a, b) => b.measured.localeCompare(a.measured));
  const last = list[0],
    same = list.filter(
      (r) => test === "circuit" || r.method.toLowerCase() === last.method.toLowerCase(),
    );
  const best = same.reduce(
    (v, r) => (lowerIsBetter ? Math.min(v, r.value) : Math.max(v, r.value)),
    last?.value,
  );
  const gain =
    same.length > 1
      ? Number(
          ((last.value - same.at(-1).value) * (lowerIsBetter ? -1 : 1)).toFixed(
            3,
          ),
        )
      : null;
  const [display, showDisplay] = useState(false);
  const week = weekInfo(today());
  const current = same.filter(
    (r) => r.measured >= week.monday && r.measured <= today(),
  );
  const weekBest =
    current.length &&
    (lowerIsBetter ? Math.min : Math.max)(...current.map((r) => r.value));
  const ageOf = (r) =>
    r.method.startsWith("Camera v1 · " + test + " · age ") &&
    r.method.match(
      / · age (\d{1,3})(?: · (?:Beginner|Intermediate|Advanced))?$/,
    )?.[1];
  const age = list.map(ageOf).find(Boolean);
  const bestByAthlete = new Map();
  for (const r of rows) {
    if (age && r.test === test && ageOf(r) === age)
      bestByAthlete.set(
        r.athlete,
        Math.max(bestByAthlete.get(r.athlete) || 0, r.value),
      );
  }
  const board = (
    athlete && ageBoard
      ? ageBoard.filter((r) => r.test === test && r.age === age)
      : Array.from(bestByAthlete, ([id, value]) => ({
          value,
          name: people.find((p) => p.id === id)?.name,
          own: athlete || id === target,
        }))
  ).sort((a, b) => b.value - a.value);
  const summary = (
    <section>
      <h3>{title}</h3>
      <p>Latest session date · {last?.measured || "No result"}</p>
      <h2
        style={
          display
            ? { fontSize: "clamp(44px,10vmin,120px)", lineHeight: 1 }
            : undefined
        }
      >
        {last ? last.value + " " + unit : "—"}
      </h2>
      <p>
        Week of {week.monday} · Best{" "}
        {current.length ? weekBest + " " + unit : "—"}
      </p>
      {protocols[test] && (
        <>
          <h3>Age leaderboard{age && " · Age " + age}</h3>
          {board.length ? (
            <ul>
              {board.map((r, i) => (
                <li key={i}>
                  Rank {board.findIndex((other) => other.value === r.value) + 1}{" "}
                  · {!athlete && !display && r.name && r.name + " · "}
                  {r.value} {unit}
                  {r.own && (athlete ? " · You" : " · Selected athlete")}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Save a calculated result with the athlete’s age to enter the
              leaderboard.
            </p>
          )}
          {board.length > 0 && (
            <small>Personal best at this age · all sessions</small>
          )}
        </>
      )}
    </section>
  );
  if (display)
    return (
      <div
        className="ath"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 10000,
          background: "#111",
          padding: "5vw",
          overflow: "auto",
          fontSize: "clamp(18px,3vw,48px)",
        }}
      >
        {summary}
        <button onClick={() => showDisplay(false)}>Exit TV view</button>
      </div>
    );
  async function save(event) {
    event.preventDefault();
    const f = new FormData(event.target);
    const body = {
      test,
      method: f.get("method").trim(),
      value: Number(f.get("value")),
      measured: f.get("measured"),
    };
    if (!body.method) return notify("Enter the measurement method.");
    if (
      !confirm(
        "Save " +
          title +
          " · " +
          body.value +
          " " +
          unit +
          " for " +
          people.find((x) => x.id === target).name +
          "?",
      )
    )
      return;
    wait(true);
    try {
      let before=null;try{before=await gritProgress('load',target)}catch{}
      store(
        await write("metrics", {
          id: crypto.randomUUID(),
          athlete: target,
          ...body,
        }),
      );
      add(false);
      let earned='';try{earned=progressMessage(before,await gritProgress('load',target))}catch{}
      notify(earned ? `PR · ${earned}` : "Result saved");
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="ath">
      <div className="grid">
        {!athlete && (
          <label>
            Athlete
            <select
              value={target}
              onChange={(e) => {
                choose(e.target.value);
                add(false);
              }}
            >
              {people.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Test
          <select
            value={test}
            onChange={(e) => {
              set(e.target.value);
              add(false);
            }}
          >
            {Object.entries(tests)
              .filter(
                ([key]) =>
                  key !== "legDrive" || rows.some((r) => r.test === key),
              )
              .map(([key, [name]]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
          </select>
        </label>
      </div>
      {summary}
      <button onClick={() => showDisplay(true)}>TV view</button>
      {adding ? (
        <form onSubmit={save}>
          {protocols[test] && (
            <CameraEntry
              key={test}
              test={test}
              apply={(value, method) => {
                const form = document.getElementById("metric-result").form;
                form.elements.value.value = value;
                form.elements.method.value = method;
              }}
            />
          )}
          <section>
            <h3>{title}</h3>
            <p>{hint}</p>
            <div className="grid">
              <label>
                Result ({unit})
                <input
                  type="number"
                  id="metric-result"
                  name="value"
                  inputMode="decimal"
                  min="0.001"
                  max={test === "birdDog" ? 10 : 9999}
                  step="0.001"
                  required
                />
              </label>
              <label>
                Date
                <input
                  type="date"
                  name="measured"
                  required
                  max={today()}
                  defaultValue={today()}
                />
              </label>
            </div>
            <label>
              Method / equipment
              <input
                name="method"
                required
                maxLength={100}
                defaultValue={
                  last?.method.startsWith("Camera v1 · ")
                    ? ""
                    : last?.method || ""
                }
              />
            </label>
            <div className="row">
              <button disabled={busy} className="hot">
                Save result
              </button>
              <button type="button" onClick={() => add(false)}>
                Cancel
              </button>
            </div>
          </section>
        </form>
      ) : (
        <>
          <section
            style={{
              background:
                "linear-gradient(90deg,#111 38%,#1118),url(./card1.webp) right 30%/50% auto no-repeat",
            }}
          >
            <small>{title}</small>
            {last ? (
              <>
                <h2>
                  {last.value} {unit}
                </h2>
                <p>
                  Best · {best} {unit}{" "}
                  {gain !== null &&
                    " · " +
                      (gain > 0 ? "+" : "") +
                      gain +
                      " " +
                      unit +
                      " improvement"}
                </p>
                <p>Compared using {last.method}</p>
              </>
            ) : (
              <p>No results yet.</p>
            )}
            {!athlete && test !== "legDrive" && test !== "circuit" && (
              <button
                disabled={!target}
                onClick={() => add(true)}
                className="hot"
              >
                Record result
              </button>
            )}
          </section>
          <Deck label="History" size={3}>
            {list.map((r) => (
              <article key={r.id}>
                <b>
                  {r.value} {unit}
                </b>{" "}
                {r.measured} · {r.method}
              </article>
            ))}
          </Deck>
        </>
      )}
    </div>
  );
}

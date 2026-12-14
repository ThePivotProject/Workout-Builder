import React, { useState } from "react";
import { Deck } from "./deck";
import { write } from "./storage";
export const tests = {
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
export function Metrics({ athlete, people, rows = [], store, notify }) {
  const [target, choose] = useState(people[0]?.id || ""),
    [test, set] = useState("vertical"),
    [adding, add] = useState(false),
    [busy, wait] = useState(false);
  const [title, unit, hint] = tests[test];
  const list = rows
    .filter((r) => r.test === test && (athlete || r.athlete === target))
    .sort((a, b) => b.measured.localeCompare(a.measured));
  const last = list[0],
    same = list.filter(
      (r) => r.method.toLowerCase() === last.method.toLowerCase(),
    );
  const best = same.reduce(
    (v, r) => (unit === "s" ? Math.min(v, r.value) : Math.max(v, r.value)),
    last?.value,
  );
  const gain =
    same.length > 1
      ? Number(
          ((last.value - same.at(-1).value) * (unit === "s" ? -1 : 1)).toFixed(
            3,
          ),
        )
      : null;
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
      store(
        await write("metrics", {
          id: crypto.randomUUID(),
          athlete: target,
          ...body,
        }),
      );
      add(false);
      notify("Result saved");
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
            {Object.entries(tests).map(([key, [name]]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {adding ? (
        <form onSubmit={save}>
          <section>
            <h3>{title}</h3>
            <p>{hint}</p>
            <div className="grid">
              <label>
                Result ({unit})
                <input
                  type="number"
                  name="value"
                  inputMode="decimal"
                  min="0.001"
                  max="9999"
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
                defaultValue={last?.method || ""}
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
            {!athlete && (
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

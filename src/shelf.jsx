import React, { useState } from "react";
import { speed, speedPlan, minutes } from "./speed";
import { Field } from "./components";
import { Deck } from "./deck";
const drafts = speed.map((row) => speedPlan(row));
export function SpeedShelf({ edit }) {
  const [age, setAge] = useState(14),
    [level, setLevel] = useState("Intermediate"),
    [ready, confirm] = useState(false);
  return (
    <div className="speedShelf">
      <small>06 workouts · Coach led</small>
      <h2>Speed & plyos</h2>
      <div className="grid">
        <Field
          label="Age"
          value={age}
          options={[12, 13, 14, 15, 16, 17, 18]}
          set={(n) => {
            setAge(n);
            confirm(false);
          }}
        />
        <Field
          label="Experience"
          value={level}
          options={["Intermediate", "Advanced"]}
          set={(v) => {
            setLevel(v);
            confirm(false);
          }}
        />
      </div>
      <p>
        Choose one on a fresh day away from games. Allow at least 48 hours
        between jump sessions.
      </p>
      <label>
        <input
          type="checkbox"
          checked={ready}
          onChange={(e) => confirm(e.target.checked)}
        />{" "}
        Ready, pain-free and cleared for drills
      </label>
      <Deck label="Collection" size={3}>
        {speed.map((row, i) => (
          <button
            key={row[0]}
            disabled={!ready}
            onClick={() => edit(speedPlan(row, age, level))}
          >
            <small>
              0{i + 1} · {row[1]} · {row[1] === "Field" ? 25 : 10} m ·{" "}
              {minutes(drafts[i])} min
            </small>
            <strong>{row[0]}</strong>
            {row[2]}
          </button>
        ))}
      </Deck>
    </div>
  );
}

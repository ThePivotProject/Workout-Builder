import React, { useState } from "react";
import { library, byId, levels, places, gearList } from "./library";
import { Field } from "./components";
import { eligible, issue, prescription, total, budget } from "./rules";
import { build } from "./program";
const labels = {
  PRIME: "Stretch / preparation",
  MOVE: "Speed / agility",
  BUILD: "Main lift",
  STABILIZE: "Core",
};
export function Blocks({ p, setProfile, edit }) {
  const [slots, set] = useState(() =>
    Object.keys(labels).map((category) => ({
      category,
      id:
        library.find((e) => e.category === category && eligible(e, p))?.id ||
        "",
    })),
  );
  const items = slots
    .filter((s) => s.id)
    .map((s) => prescription(byId[s.id], p));
  const warning = issue(items, p);
  function patch(i, id) {
    set(slots.map((s, j) => (i === j ? { ...s, id } : s)));
  }
  function move(i) {
    const next = [...slots];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    set(next);
  }
  return (
    <div className="corner">
      <h2>Build by block</h2>
      <p>Review the athlete’s settings before choosing exercises.</p>
      <div className="grid">
        <Field
          label="Age"
          value={p.age}
          options={Array.from({ length: 10 }, (_, i) => i + 9)}
          set={(v) => setProfile({ ...p, age: v })}
        />
        <Field
          label="Experience"
          value={p.experience}
          options={levels}
          set={(v) => setProfile({ ...p, experience: v })}
        />
        <Field
          label="Environment"
          value={p.place}
          options={places}
          set={(v) => setProfile({ ...p, place: v })}
        />
        <Field
          label="Readiness"
          value={p.ready}
          options={["Ready", "Low energy", "Pain or injury"]}
          set={(v) => setProfile({ ...p, ready: v })}
        />
      </div>
      <fieldset>
        <legend>Equipment & support</legend>
        {gearList.map((gear) => (
          <button
            key={gear}
            type="button"
            aria-pressed={p.gear.includes(gear)}
            onClick={() =>
              setProfile({
                ...p,
                gear: p.gear.includes(gear)
                  ? p.gear.filter((g) => g !== gear)
                  : [...p.gear, gear],
              })
            }
          >
            {gear}
          </button>
        ))}
      </fieldset>
      {p.ready === "Pain or injury" && (
        <p role="alert">
          Stop training and review with a coach before resuming.
        </p>
      )}
      <small>
        {Math.ceil(total(items) / 60)} minutes planned · {budget(p) / 60}{" "}
        available
      </small>
      {slots.map(({ category, id }, i) => {
        const options = library.filter(
          (e) =>
            e.category === category &&
            eligible(e, p) &&
            !slots.some((s, j) => j !== i && s.id === e.id),
        );
        return (
          <div key={category + i}>
            <label>
              {labels[category]}
              <select value={id} onChange={(e) => patch(i, e.target.value)}>
                <option value="">Skip block</option>
                {options.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={!options.length}
              onClick={() =>
                patch(
                  i,
                  options[
                    (options.findIndex((e) => e.id === id) + 1) % options.length
                  ].id,
                )
              }
            >
              Regenerate {labels[category]}
            </button>
            {i > 0 && <button onClick={() => move(i)}>Move up</button>}
          </div>
        );
      })}
      <button
        onClick={() =>
          slots.length === 4
            ? set([...slots, { category: "STABILIZE", id: "" }])
            : set(
                slots.filter(
                  (s, i) =>
                    i !== slots.map((x) => x.category).lastIndexOf("STABILIZE"),
                ),
              )
        }
      >
        {slots.length === 4 ? "Add second core" : "Remove second core"}
      </button>
      {warning && <p>{warning}</p>}
      <button
        className="hot"
        disabled={!!warning}
        onClick={() => {
          const plan = build(p, false, null, true);
          plan.sessions[0].items = items;
          edit(plan);
        }}
      >
        Use workout
      </button>
    </div>
  );
}

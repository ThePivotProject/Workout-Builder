import React, { useState } from "react";
import { library, byId } from "./library";
import { eligible, issue, prescription, total, budget } from "./rules";
import { build } from "./program";
const labels = {
  PRIME: "Stretch / preparation",
  MOVE: "Speed / agility",
  BUILD: "Main lift",
  STABILIZE: "Core",
};
export function Blocks({ p, edit }) {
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

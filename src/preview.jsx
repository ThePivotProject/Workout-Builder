import React, { useState } from "react";
import { checked, db } from "./auth";
import { load } from "./storage";
export function Picker({ people, start }) {
  const [id, pick] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  async function enter() {
    wait(true);
    try {
      const data = db
        ? checked(await db.rpc("grit_preview", { target: id }))
        : await load();
      if (!db) {
        data.plans = [];
        data.assignments = data.assignments.filter((a) => a.athlete === id);
        data.reports = data.reports.filter((r) =>
          data.assignments.some((a) => a.id === r.assignment),
        );
        data.metrics = data.metrics.filter((m) => m.athlete === id);
      }
      start({ data, name: people.find((p) => p.id === id).name });
    } catch {
      wait(false);
      warn("Unable to open preview. Refresh and sign in again.");
    }
  }
  return (
    <div className="menu">
      <h2>Athlete View</h2>
      <p>Explore their screens without saving changes or sending check-ins.</p>
      <label>
        Choose athlete
        <select
          disabled={busy}
          value={id}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">
            {people.length ? "Select a name" : "Roster is empty"}
          </option>
          {people.map((p) => (
            <option value={p.id} key={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="hot" disabled={!id || busy} onClick={enter}>
        {busy ? "Loading…" : "Open preview"}
      </button>
    </div>
  );
}

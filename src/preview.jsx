import React, { useState } from "react";
import { checked, db } from "./auth";
import { load } from "./storage";
export function Picker({ people, start, build }) {
  const [id, pick] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  async function enter(action) {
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
      const person = people.find((p) => p.id === id);
      if (action === "build") build(person, data.profile);
      else start({ data, name: person.name, id: person.id });
    } catch {
      wait(false);
      warn("Unable to open preview. Refresh and sign in again.");
    }
  }
  return (
    <div className="menu">
      <h2>Athlete View</h2>
      <p>
        Choose an athlete to view their profile and updates or build their
        workout.
      </p>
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
      <button
        className="hot"
        disabled={!id || busy}
        onClick={() => enter("preview")}
      >
        {busy ? "Loading…" : "Open preview"}
      </button>
      <button disabled={!id || busy} onClick={() => enter("build")}>
        Build a workout for this athlete
      </button>
    </div>
  );
}

import React, { useEffect, useRef, useState } from "react";
import { checked, db } from "./auth";
import { load } from "./storage";
export function Picker({ people, start, build, initialId = "" }) {
  const [id, pick] = useState(initialId),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [snapshot, setSnapshot] = useState(null);
  const request = useRef(0);
  useEffect(() => {
    const seq = ++request.current;
    setSnapshot(null);
    warn("");
    if (!id) {
      wait(false);
      return;
    }
    wait(true);
    (async () => {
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
        if (seq === request.current) setSnapshot(data);
      } catch {
        if (seq === request.current)
          warn("Unable to open this athlete. Refresh and sign in again.");
      } finally {
        if (seq === request.current) wait(false);
      }
    })();
    return () => {
      request.current++;
    };
  }, [id]);
  const person = people.find((p) => p.id === id),
    profile = snapshot?.profile;
  return (
    <div className="menu athlete-workspace">
      <h2>Work with athlete</h2>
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
      {busy && <p>Loading athlete…</p>}
      {error && <p role="alert">{error}</p>}
      {person && snapshot && (
        <>
          <div className="athlete-focus">
            <h3>{person.name}</h3>
            <small>WHAT THEY’RE WORKING ON</small>
            <p>{profile?.focus || profile?.goal || "No focus shared yet."}</p>
          </div>
          <button
            className="hot"
            onClick={() =>
              start({
                data: snapshot,
                name: person.name,
                id: person.id,
                page: 9,
              })
            }
          >
            View athlete profile
          </button>
          <button
            onClick={() =>
              start({
                data: snapshot,
                name: person.name,
                id: person.id,
                page: 8,
              })
            }
          >
            See athlete home
          </button>
          <button onClick={() => build(person, profile, "workout")}>
            Build a workout for this athlete
          </button>
          <button onClick={() => build(person, profile, "program")}>
            Build a program for this athlete
          </button>
          <button onClick={() => build(person, profile, "blocks")}>
            Build by block for this athlete
          </button>
        </>
      )}
    </div>
  );
}

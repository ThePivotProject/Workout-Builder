import React, { useState, useEffect, useRef } from "react";
import { db, checked } from "./auth";
import { courtSports } from "./training-tags";
import { sports } from "./library";
async function rpc(name, args) {
  return checked(await db.rpc("grit_" + name, args));
}
function RosterDetails({ rows, onSave }) {
  const [id, select] = useState(""),
    [tags, setTags] = useState([]),
    [dob, date] = useState("");
  function choose(id) {
    select(id);
    const row = rows.find((r) => r.id === id);
    setTags(
      row?.sports || (sports.includes(row?.suggestion) ? [row.suggestion] : []),
    );
    date(row?.birth_date || "");
  }
  return (
    <details>
      <summary>Maintain roster sport and age</summary>
      <label>
        Athlete
        <select value={id} onChange={(e) => choose(e.target.value)}>
          <option value="">Select athlete</option>
          {rows.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {id && (
        <>
          <fieldset>
            <legend>Sports</legend>
            {sports.map((s) => (
              <label key={s}>
                <input
                  type="checkbox"
                  checked={tags.includes(s)}
                  onChange={(e) =>
                    setTags(
                      e.target.checked
                        ? [...tags, s]
                        : tags.filter((t) => t !== s),
                    )
                  }
                />
                {s}
              </label>
            ))}
          </fieldset>
          <label>
            Birth date
            <input
              type="date"
              value={dob}
              onChange={(e) => date(e.target.value)}
            />
          </label>
          <button
            onClick={() =>
              onSave({ athlete: id, sports: tags, birth_date: dob })
            }
          >
            Save roster details
          </button>
        </>
      )}
    </details>
  );
}
export function QuickPublish({
  plan,
  startDate,
  people,
  selectedAthlete,
  done,
}) {
  const court = courtSports.includes(plan.p?.sport);
  const [sport, setSport] = useState(plan.p?.sport || ""),
    [age, setAge] = useState(court ? "12-18" : ""),
    [team, setTeam] = useState(""),
    [athlete, setAthlete] = useState(selectedAthlete || "");
  const [result, setResult] = useState(null),
    [rows, roster] = useState([]),
    [message, notify] = useState(""),
    [busy, lock] = useState(false),
    [rev, refresh] = useState(0);
  const args = JSON.stringify({
    ...(sport && { sport }),
    ...(team && { team }),
    ...(athlete && { athlete }),
    ...(age && {
      min_age: Number(age.split("-")[0]),
      max_age: Number(age.split("-")[1]),
    }),
  });
  const key = JSON.stringify([args, startDate, rev]),
    batch = useRef(null);
  useEffect(() => {
    let active = true;
    rpc("training_roster", { op: "load" })
      .then((v) => {
        if (active) roster(v);
      })
      .catch((e) => {
        if (active) notify(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    setResult(null);
    if (startDate && args !== "{}")
      rpc("workout_targets", {
        selector: JSON.parse(args),
        start_date: startDate,
      })
        .then((data) => {
          if (active) setResult({ ...data, key });
        })
        .catch((e) => {
          if (active) notify(e.message);
        });
    return () => {
      active = false;
    };
  }, [key]);
  const reviewed = result?.key === key ? result : null;
  async function publish() {
    if (!reviewed?.people.length || busy) return;
    lock(true);
    const ids = reviewed.people.map((p) => p.id),
      body = { ...plan, startDate };
    const signature = JSON.stringify([body, args, ids]);
    if (batch.current?.signature !== signature)
      batch.current = { signature, id: crypto.randomUUID() };
    try {
      const n = await rpc("publish_workout", {
        batch_id: batch.current.id,
        selector: JSON.parse(args),
        expected_recipients: ids,
        plan: body,
      });
      await done(n);
    } catch (e) {
      notify(e.message);
      refresh((n) => n + 1);
    } finally {
      lock(false);
    }
  }
  const picker = (label, v, set, opts, allowAny = true) => (
    <label>
      {label}
      <select value={v} onChange={(e) => set(e.target.value)}>
        {allowAny && <option value="">Any</option>}
        {opts.map(([id, title]) => (
          <option value={id} key={id}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <section>
      <h3>Quick publish</h3>
      <fieldset disabled={busy}>
        {picker(
          "Sport",
          sport,
          setSport,
          sports.map((s) => [s, s]),
        )}
        {picker(
          "Age on start date",
          age,
          setAge,
          (court
            ? ["12-18", "12-14", "15-18"]
            : ["9-11", "12-14", "15-18", "12-18"]
          ).map((a) => [a, a]),
          !court,
        )}
        {picker("Team", team, setTeam, [
          [1, "Team 1"],
          [2, "Team 2"],
        ])}
        {!selectedAthlete &&
          picker(
            "Individual",
            athlete,
            setAthlete,
            people.map((p) => [p.id, p.name]),
          )}
        {reviewed && (
          <p>
            {reviewed.people.map((p) => p.name).join(", ") ||
              "No matching athletes"}
            {reviewed.unknown > 0 &&
              " · Missing sport or age: " + reviewed.unknown}
          </p>
        )}
        <button
          className="hot"
          disabled={!reviewed?.people.length}
          onClick={publish}
        >
          Publish to {reviewed?.people.length || 0}{" "}
          {reviewed?.people.length === 1 ? "athlete" : "athletes"}
        </button>
        <RosterDetails
          rows={rows}
          onSave={async (payload) => {
            try {
              roster(await rpc("training_roster", { op: "save", payload }));
              refresh((n) => n + 1);
              notify("Roster details saved");
            } catch (e) {
              notify(e.message);
            }
          }}
        />
      </fieldset>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

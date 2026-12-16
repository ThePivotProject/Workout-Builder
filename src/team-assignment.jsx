import React, { useEffect, useState } from "react";
import { challenge } from "./auth";
import { load, write } from "./storage";
export function TeamAssignment({ plan, startDate, people, store, notify }) {
  const [teams, setTeams] = useState(null),
    [busy, setBusy] = useState(false);
  const [batch] = useState(() => crypto.randomUUID());
  useEffect(() => {
    let active = true;
    challenge()
      .then((result) => {
        if (active) setTeams(result);
      })
      .catch(() => {
        if (active) notify("Team roster unavailable");
      });
    return () => {
      active = false;
    };
  }, []);
  async function assign(number, members) {
    if (
      !confirm(
        "Assign " +
          plan.name +
          " to " +
          members.length +
          " athletes on " +
          startDate +
          "?",
      )
    )
      return;
    setBusy(true);
    try {
      let state = await load();
      for (const person of members) {
        if (
          state.assignments.some(
            (a) =>
              a.athlete === person.id &&
              a.body.batch === batch &&
              a.body.startDate === startDate,
          )
        )
          continue;
        state = await write("assignments", {
          id: crypto.randomUUID(),
          athlete: person.id,
          body: { ...plan, startDate, batch },
        });
        store(state);
      }
      notify("Assigned to team " + number);
    } catch {
      notify(
        "Team assignment interrupted. Retry here to finish the remaining athletes.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="row">
      {[1, 2].map((n) => {
        const names =
          teams?.members?.filter((m) => m.team === n).map((m) => m.name) || [];
        const members = people.filter((person) => names.includes(person.name));
        return (
          members.length > 0 && (
            <button
              key={n}
              disabled={busy || !startDate}
              onClick={() => assign(n, members)}
            >
              Assign to {teams.challenge?.["team" + n] || "Team " + n} (
              {members.length})
            </button>
          )
        );
      })}
    </div>
  );
}

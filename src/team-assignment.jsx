import React, { useEffect, useState } from "react";
import { challenge, db, checked } from "./auth";
import { load } from "./storage";
export function TeamAssignment({ plan, startDate, people, store, notify }) {
  const [teams, setTeams] = useState(null),
    [busy, setBusy] = useState(false);
  const [batches] = useState(() => new Map());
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
          "\n" +
          members.map((m) => m.name).join(", ") +
          "?",
      )
    )
      return;
    setBusy(true);
    try {
      const key = number + ":" + startDate;
      if (!batches.has(key)) batches.set(key, crypto.randomUUID());
      const count = checked(
        await db.rpc("grit_assign_team", {
          team_number: number,
          recipients: members.map((m) => m.id),
          batch_id: batches.get(key),
          plan: { ...plan, startDate },
        }),
      );
      store(await load());
      notify("Assigned to " + count + " athletes on " + startDate);
    } catch (err) {
      notify(err?.message || "Could not confirm assignment. Retry here.");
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

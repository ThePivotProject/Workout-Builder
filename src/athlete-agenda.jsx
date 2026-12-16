import React from "react";
import { Deck } from "./deck";
import { locationOf } from "./diamond";

export function AthleteAgenda({ rows, day, open }) {
  function sessions(entries, label) {
    return (
      <Deck label={label} jump>
        {entries.map((row) => (
          <button
            className="agenda-session"
            key={row.id + row.index}
            disabled={row.hold}
            onClick={() => open(row)}
          >
            <strong>{row.name}</strong>
            <span>
              {new Date(row.date + "T12:00:00").toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}{" "}
              · {locationOf(row.session)}
            </span>
            <small>
              {row.hold
                ? "Paused for coach review"
                : row.complete.has(row.index)
                  ? "Completed"
                  : row.session.goal}
            </small>
          </button>
        ))}
      </Deck>
    );
  }
  const todays = rows.filter((row) => row.date === day);
  const groups = new Map();
  for (const row of rows) {
    const place = locationOf(row.session);
    if (!groups.has(place)) groups.set(place, []);
    groups.get(place).push(row);
  }
  return (
    <div className="ath-agenda">
      <section>
        <h2>Today’s Workout</h2>
        {todays.length ? (
          sessions(todays, "Today's session")
        ) : (
          <p>No workout scheduled today.</p>
        )}
      </section>
      <section>
        <h2>This Week’s Schedule</h2>
        {rows.length ? (
          Array.from(groups).map(([location, entries]) => (
            <div key={location}>
              <h3>{location}</h3>
              {sessions(entries, location + " session")}
            </div>
          ))
        ) : (
          <p>No workouts assigned this week.</p>
        )}
      </section>
    </div>
  );
}

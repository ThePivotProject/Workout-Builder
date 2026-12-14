import { Reply, when } from "./assessment";
import React, { useState } from "react";
import { Deck } from "./deck";
import { Field } from "./components";
import { today } from "./dates";
import { Ratings } from "./ratings";
import { schedule } from "./overview";
import { load, write } from "./storage";
import "./corner.css";
export const shared = (data) =>
  (data.notes || []).filter((n) => n.kind !== "Private");
export function Highlight({ data, go }) {
  const notes = shared(data);
  if (!notes.length) return null;
  const latest =
    notes.find((n) => n.reply || n.kind === "Progress") || notes[0];
  return (
    <button className="highlight" onClick={() => go(15)}>
      <small>
        Coach’s Corner ·{" "}
        {notes.filter((n) => n.kind === "Homework" && !n.response).length} open
        tasks ›
      </small>
      <span>{latest.reply || latest.message}</span>
    </button>
  );
}
function Feed({ notes, reply }) {
  const [filter, choose] = useState("All");
  const rows = notes.filter((n) => filter === "All" || n.kind === filter);
  return (
    <>
      <select
        aria-label="Note type"
        value={filter}
        onChange={(e) => choose(e.target.value)}
      >
        {["All", ...new Set(notes.map((n) => n.kind))].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      {!rows.length && <p>No entries here yet.</p>}
      <Deck key={filter} label="Entry" jump>
        {rows.map((n) => (
          <article key={n.id}>
            <small>
              {n.kind === "Private" ? "Coach only" : n.kind} ·{" "}
              {new Date(n.created).toLocaleDateString()}
            </small>
            <p>{n.message}</p>
            {n.reply && (
              <p>
                <b>Coach replied</b>
                <br />
                {n.reply}
              </p>
            )}
            {n.due && (
              <>
                <b>
                  Due {n.due} · {n.response || "Open"}
                </b>
                {reply && (
                  <div className="row">
                    {["Completed", "Request modification", "Declined"].map(
                      (v) => (
                        <button
                          key={v}
                          aria-pressed={n.response === v}
                          onClick={() => reply({ ...n, response: v })}
                        >
                          {v}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </>
            )}
          </article>
        ))}
      </Deck>
    </>
  );
}
function Composer({ person, save }) {
  const [kind, type] = useState("Private"),
    [message, text] = useState(""),
    [due, date] = useState(today),
    [review, show] = useState(false),
    [busy, wait] = useState(false);
  const homework = kind === "Homework",
    privateOnly = kind === "Private";
  const audience = privateOnly
    ? "Coach only"
    : person.name + " and their family";
  if (review)
    return (
      <article>
        <small>
          {kind} · {audience}
        </small>
        <p>{message}</p>
        {homework && <p>Due {due}</p>}
        <div className="row">
          <button disabled={busy} onClick={() => show(false)}>
            Edit
          </button>
          <button
            className="hot"
            disabled={busy}
            onClick={async () => {
              wait(true);
              await save({
                id: crypto.randomUUID(),
                athlete: person.id,
                kind,
                message: message.trim(),
                due: homework ? due : null,
                created: new Date().toISOString(),
              });
              wait(false);
            }}
          >
            {busy
              ? "Saving…"
              : privateOnly
                ? "Save privately"
                : "Publish to family"}
          </button>
        </div>
      </article>
    );
  return (
    <>
      <Field
        label="Entry type"
        options={["Private", "Progress", "Goal", "Homework"]}
        value={kind}
        set={type}
      />
      <small>{audience}</small>
      {kind === "Progress" && (
        <p>
          After talking with the athlete, capture the progress and next steps
          you agree on together.
        </p>
      )}
      <label>
        Note
        <textarea
          rows={3}
          maxLength={600}
          value={message}
          onChange={(e) => text(e.target.value)}
          placeholder="Type or use the microphone on your keyboard"
        />
      </label>
      {homework && (
        <Field type="date" label="Due date" value={due} set={date} />
      )}
      <button
        className="hot"
        disabled={!message.trim() || (homework && !due)}
        onClick={() => show(true)}
      >
        Review note
      </button>
    </>
  );
}
export function Corner({
  edit,
  athlete,
  preview,
  people,
  data,
  store,
  notify,
}) {
  const [target, select] = useState(""),
    [tab, change] = useState("Training"),
    [filter, choose] = useState("Today"),
    [day, pickDay] = useState(() =>
      new Date().toLocaleDateString("en-CA", { timeZone: "America/Detroit" }),
    );
  const person = people.find((p) => p.id === target);
  async function save(n) {
    try {
      store(await write("notes", n));
      change("History");
      notify(athlete ? "Response saved" : "Note saved");
    } catch {
      notify("Save failed. Check your connection or sign in again.");
    }
  }
  if (athlete)
    return (
      <section className="corner">
        <Feed notes={shared(data)} reply={preview ? null : save} />
      </section>
    );
  const tasks = (data.notes || [])
    .filter((n) => n.kind === "Homework")
    .map((n) => ({
      ...n,
      date: n.due,
      status: n.response || "Open",
      title: n.message,
      review: ["Declined", "Request modification"].includes(n.response),
    }));
  const checkins = (data.notes || [])
    .filter((n) => n.kind === "Check-in")
    .map((n) => ({
      ...n,
      date: today(new Date(n.created)),
      title: n.message,
      status: n.reply ? "Acknowledged" : "Awaiting coach",
      review: !n.reply,
      reported: true,
    }));
  const appointments = (data.appointments || []).map((a, i) => ({
    ...a,
    id: "calendar" + i,
    date: new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Detroit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(a.starts)),
    title: when(a.starts) + " ET · " + (a.place || "Location unspecified"),
    status: "Appointment",
    calendar: true,
  }));
  const all = [
    ...appointments,
    ...checkins,
    ...schedule(data),
    ...tasks,
  ].filter((r) => !target || r.athlete === target);
  const rows = all
    .filter((r) =>
      filter === "Today"
        ? r.date === day
        : filter === "Review"
          ? r.review
          : filter === "Check-ins"
            ? r.reported
            : true,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  function switchTo(id) {
    select(id);
    change("Training");
    choose(id ? "All" : "Today");
  }
  return (
    <div className="corner">
      <div className="row">
        <select
          aria-label="Roster"
          value={target}
          onChange={(e) => switchTo(e.target.value)}
        >
          <option value="">All athletes</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {tab === "Training" && (
          <button
            onClick={async () => {
              try {
                store(await load());
                notify("Updated");
              } catch {
                notify("Refresh failed");
              }
            }}
          >
            Refresh
          </button>
        )}
      </div>
      {person ? (
        <div className="row">
          {["Training", "New note", "History", "Scores"].map((t) => (
            <button
              key={t}
              aria-pressed={t === tab}
              onClick={() => {
                notify("");
                change(t);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      ) : (
        <small>Choose an athlete for notes and scores</small>
      )}
      {tab === "Training" && (
        <>
          <div className="row">
            {["Today", "Review", "Check-ins", "All"].map((t) => (
              <button
                key={t}
                aria-pressed={filter === t}
                onClick={() => {
                  choose(t);
                  if (t === "Today")
                    pickDay(
                      new Date().toLocaleDateString("en-CA", {
                        timeZone: "America/Detroit",
                      }),
                    );
                }}
              >
                {t}
              </button>
            ))}
          </div>
          {filter === "Today" && appointments.length > 0 && (
            <>
              <label>
                Schedule date · Eastern time
                <input
                  type="date"
                  value={day}
                  onChange={(e) => pickDay(e.target.value)}
                />
              </label>
              <Deck label="Appointments" size={3}>
                {rows
                  .filter((r) => r.calendar)
                  .map((r) => (
                    <button
                      key={r.id}
                      className="visit"
                      onClick={() => {
                        if (r.athlete) switchTo(r.athlete);
                        else notify("Roster match requires review");
                      }}
                    >
                      <strong>
                        {new Date(r.starts).toLocaleTimeString("en-US", {
                          timeZone: "America/Detroit",
                          hour: "numeric",
                          minute: "2-digit",
                        })}{" "}
                        · {r.label}
                      </strong>
                      <small>{r.place || "Location unspecified"}</small>
                    </button>
                  ))}
              </Deck>
            </>
          )}
          <small>
            {rows.length} entries ·{" "}
            {
              rows.filter((r) => ["Complete", "Completed"].includes(r.status))
                .length
            }{" "}
            complete · {all.filter((r) => r.review).length} for review
          </small>
          {!rows.length && (
            <p>No matching appointments, sessions or homework.</p>
          )}
          <Deck label="Training entry" key={target + filter} jump>
            {rows
              .filter((r) => filter !== "Today" || !r.calendar)
              .map((r) => (
                <article key={r.id}>
                  <small>
                    {r.date || "Undated"} · {r.status}
                  </small>
                  <h3>
                    {people.find((p) => p.id === r.athlete)?.name || r.label}
                  </h3>
                  <p>{r.title}</p>
                  {r.ready && <b>Readiness · {r.ready}</b>}
                  {r.changes?.map(([i, v]) => (
                    <p key={i}>
                      Movement {Number(i) + 1} · {v}
                    </p>
                  ))}
                  {r.feedback && <p>{String(r.feedback)}</p>}
                  {r.kind === "Check-in" && (
                    <Reply key={r.id} row={r} store={store} notify={notify} />
                  )}
                  {r.assignment && (
                    <button
                      onClick={() => {
                        const plan = structuredClone(
                          data.assignments.find((a) => a.id === r.assignment)
                            .body,
                        );
                        plan.id = crypto.randomUUID();
                        edit(plan);
                      }}
                    >
                      Adjust workout copy
                    </button>
                  )}
                  {!person && r.athlete && (
                    <button
                      onClick={() => {
                        switchTo(r.athlete);
                        if (r.due) change("History");
                      }}
                    >
                      Open athlete
                    </button>
                  )}
                </article>
              ))}
          </Deck>
        </>
      )}
      {person && tab === "New note" && (
        <Composer key={target} person={person} save={save} />
      )}
      {person && tab === "History" && (
        <Feed notes={(data.notes || []).filter((n) => n.athlete === target)} />
      )}
      {person && tab === "Scores" && <Ratings key={target} target={target} />}
    </div>
  );
}

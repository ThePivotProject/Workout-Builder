import { tests } from "./metrics";
import React, { useState, useEffect } from "react";
import { Field } from "./components";
import { db, sendCheckin, scores, checked } from "./auth";
import { load, write } from "./storage";
import { Deck } from "./deck";
const choices = [
  [
    "Where’s your head today?",
    ["Focused", "Distracted", "Nervous", "I’d like to talk"],
  ],
  [
    "How’s your body feeling?",
    [
      "Ready to train",
      "Low energy",
      "Something hurts",
      "I’d like a different movement",
    ],
  ],
  [
    "What would help?",
    [
      "Show me the first rep",
      "Give me a minute",
      "Check in with me before we start",
    ],
  ],
];
export function when(value) {
  return new Date(value).toLocaleString("en-US", {
    timeZone: "America/Detroit",
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
export function Assessment({ data, store, preview, go, notify }) {
  const [answers, set] = useState(["", "", ""]),
    [note, text] = useState(""),
    [busy, wait] = useState(false),
    [history, show] = useState([]);
  useEffect(() => {
    if (!preview)
      scores(null)
        .then((rows) => show(rows.filter((r) => r.coach && r.athlete)))
        .catch(() => notify("Scores unavailable"));
  }, []);
  const metric = [...(data.metrics || [])].sort((a, b) =>
    b.measured.localeCompare(a.measured),
  )[0];
  const comparable =
    metric &&
    (data.metrics || [])
      .filter(
        (r) =>
          r.test === metric.test &&
          r.method.toLowerCase() === metric.method.toLowerCase(),
      )
      .sort((a, b) => a.measured.localeCompare(b.measured));
  const message = answers
    .filter(Boolean)
    .concat(note.trim())
    .filter(Boolean)
    .join(" · ");
  async function send() {
    wait(true);
    try {
      const id = crypto.randomUUID(),
        pain = answers[1] === "Something hurts";
      if (db) {
        await sendCheckin(id, message, pain);
        store(await load());
      } else {
        if (pain)
          for (const a of data.assignments)
            await write("reports", {
              id: crypto.randomUUID(),
              assignment: a.id,
              body: {
                index: 0,
                ready: "Pain or injury",
                feedback: message,
                done: {},
              },
            });
        store(
          await write("notes", {
            id,
            athlete: "Demo athlete",
            kind: "Check-in",
            message,
            created: new Date().toISOString(),
          }),
        );
      }
      notify(pain ? "Training paused for coach review" : "Check-in shared");
      go(15);
    } catch {
      notify("Could not save. Your answers are still here.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="corner">
      <Deck label="Assessment">
        <div>
          <h3>What do you want Coach to know today?</h3>
          <small>
            Optional · Visible to your coach and paired family · Score-neutral
          </small>
          {choices.map(([label, opts], i) => (
            <Field
              key={label}
              label={label}
              options={["Skip", ...opts]}
              value={answers[i] || "Skip"}
              set={(v) =>
                set(
                  answers.map((a, j) =>
                    j === i ? (v === "Skip" ? "" : v) : a,
                  ),
                )
              }
            />
          ))}
          <label>
            In your words
            <textarea
              maxLength={400}
              rows={2}
              value={note}
              onChange={(e) => text(e.target.value)}
            />
          </label>
          <button
            className="hot"
            disabled={preview || busy || !message}
            onClick={send}
          >
            Share check-in
          </button>
        </div>
        <div>
          <h3>My progress</h3>
          {history.length ? (
            ["Growth", "Resilience", "Intent", "Teamwork"].map((pillar, i) => (
              <p key={pillar}>
                {pillar} ·{" "}
                {history.length === 1 ? "Baseline" : "First → latest"}
                <br />
                You {history.at(-1).athlete[i]}
                {history.length > 1 && " → " + history[0].athlete[i]} · Coach{" "}
                {history.at(-1).coach[i]}
                {history.length > 1 && " → " + history[0].coach[i]}
              </p>
            ))
          ) : (
            <p>Your first paired session establishes your mindset baseline.</p>
          )}
          {metric && (
            <p>
              {tests[metric.test]?.[0]} ·{" "}
              {comparable.length === 1
                ? "Baseline"
                : comparable[0].value + " → "}{" "}
              {metric.value} {tests[metric.test]?.[1]} · {metric.method}
            </p>
          )}
          <button onClick={() => go(13)}>Physical progress</button>
        </div>
      </Deck>
    </section>
  );
}
export function Reply({ row, store, notify }) {
  const [draft, set] = useState(row.reply || ""),
    [busy, wait] = useState(false);
  async function save() {
    wait(true);
    try {
      if (db) {
        checked(
          await db.rpc("grit_reply", { entry: row.id, message: draft.trim() }),
        );
        store(await load());
      } else store(await write("notes", { ...row, reply: draft.trim() }));
      notify("Reply shared with family");
    } catch {
      notify("Reply could not be saved");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <label>
        Reply to athlete and family
        <textarea
          maxLength={600}
          rows={2}
          value={draft}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button onClick={save} disabled={busy || !draft.trim()}>
        Share reply
      </button>
    </>
  );
}

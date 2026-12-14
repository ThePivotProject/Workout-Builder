import React, { useEffect, useState } from "react";
import { challenge } from "./auth";
import { Deck } from "./deck";
import { today } from "./dates";
const names = ["We Are Built", "We Are Bold"];
function monday() {
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return today(date);
}
export function useChallenge(target, enabled) {
  const [result, set] = useState(null),
    [error, setError] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    challenge(target)
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [target, enabled]);
  return { result, error };
}
export function AthleteChallenge({ result, error }) {
  if (error) return <p>Team challenge is unavailable right now.</p>;
  if (!result) return <p>Loading team challenge…</p>;
  const c = result.challenge,
    team = result.team;
  return (
    <section className="ath-panel challenge-card">
      <small>WEEKLY TEAM CHALLENGE</small>
      <h2>{team ? c?.["team" + team] || names[team - 1] : "Your team"}</h2>
      {!team && <p>Your coach will add you to a team.</p>}
      {c ? (
        <>
          <h3>{c.title}</h3>
          <p>{c.instructions}</p>
          <div className="team-scores">
            {[1, 2].map((n) => (
              <div key={n}>
                <span>{c["team" + n]}</span>
                <b>{c["score" + n] ?? "—"}</b>
              </div>
            ))}
          </div>
          <small>Team points · updated by your coach</small>
        </>
      ) : (
        <p>Your coach’s next challenge will appear here.</p>
      )}
    </section>
  );
}
export function CoachChallenge() {
  const [data, setData] = useState(null),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [form, set] = useState(null);
  async function load(payload) {
    wait(true);
    warn("");
    try {
      const result = await challenge(null, payload);
      setData(result);
      set({
        week: result.week || monday(),
        title: result.challenge?.title || "",
        instructions: result.challenge?.instructions || "",
        team1: result.challenge?.team1 || names[0],
        team2: result.challenge?.team2 || names[1],
        score1: result.challenge?.score1 ?? "",
        score2: result.challenge?.score2 ?? "",
      });
    } catch {
      warn(
        "Could not update the challenge. Check your connection and sign in again.",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const field = (key, label, extra = {}) => (
    <label>
      {label}
      <input
        value={form[key]}
        onChange={(e) => set({ ...form, [key]: e.target.value })}
        {...extra}
      />
    </label>
  );
  return (
    <div className="menu challenge-editor">
      <h2>Weekly team challenge</h2>
      <p>
        Choose a shared challenge and enter each team’s total. Scores are
        visible to both teams.
      </p>
      {error && <p role="alert">{error}</p>}
      {form && (
        <>
          <small>Week starting {form.week} · new week starts Monday</small>
          {field("title", "Challenge name", {
            maxLength: 100,
            placeholder: "e.g. Teamwork challenge",
          })}
          {field("instructions", "How to earn points", {
            maxLength: 400,
            placeholder: "Describe the challenge and scoring",
          })}
          {field("team1", "Team 1 name", { maxLength: 40 })}
          {field("score1", "Team 1 points", {
            type: "number",
            min: 0,
            max: 100000,
            step: 1,
          })}
          {field("team2", "Team 2 name", { maxLength: 40 })}
          {field("score2", "Team 2 points", {
            type: "number",
            min: 0,
            max: 100000,
            step: 1,
          })}
          <button
            className="hot"
            disabled={
              busy ||
              !form.title.trim() ||
              !form.instructions.trim() ||
              !form.team1.trim() ||
              !form.team2.trim()
            }
            onClick={() =>
              load({
                op: "save",
                ...form,
                score1: form.score1 === "" ? null : Number(form.score1),
                score2: form.score2 === "" ? null : Number(form.score2),
              })
            }
          >
            Save challenge and scores
          </button>
          <button disabled={busy} onClick={() => load({ op: "assign" })}>
            Add new athletes to teams
          </button>
          <p>
            New athletes are randomly assigned without changing existing teams.
          </p>
          <Deck label="Team roster" jump>
            {[1, 2].map((n) => (
              <section key={n}>
                <h3>{form["team" + n]}</h3>
                <p>
                  {(data.members || [])
                    .filter((m) => m.team === n)
                    .map((m) => m.name)
                    .join(", ") || "No athletes yet."}
                </p>
              </section>
            ))}
          </Deck>
        </>
      )}
    </div>
  );
}

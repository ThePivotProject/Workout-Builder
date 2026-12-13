import React, { useState } from "react";
import { sportAnatomy } from "./sports";
import {
  muscles,
  muscleLabels,
  muscleEngagement,
  sportMovementFigures,
} from "./anatomy";
import { Deck } from "./deck";
import { Field } from "./components";

export default function Learn({ profile }) {
  const [sport, setSport] = useState(
    { Softball: "softball", Baseball: "baseball" }[profile.sport] || "speed",
  );
  const [move, setMove] = useState(
    sport === "speed"
      ? "acceleration"
      : { Pitcher: "pitching", Catcher: "catching", Hitter: "hitting" }[
          profile.role
        ] || "fielding",
  );
  const [chosen, choose] = useState("");
  const group = sportAnatomy[sport],
    motion = group.movements[move],
    figure = sportMovementFigures[sport][move];
  const [key, role] =
    motion.roles.find(([id]) => id === chosen) || motion.roles[0];
  const [name, action, example] = muscles[key];
  return (
    <div className="ath learn">
      <div className="grid">
        <Field
          label="Sport"
          value={sport}
          options={Object.keys(sportAnatomy)}
          set={(s) => {
            setSport(s);
            setMove(Object.keys(sportAnatomy[s].movements)[0]);
            choose("");
          }}
        />
        <Field
          label="Movement"
          value={move}
          options={Object.keys(group.movements)}
          set={(m) => {
            setMove(m);
            choose("");
          }}
        />
      </div>
      <section className="atlas">
        <div
          className="figure"
          style={{ aspectRatio: figure.aspectRatio || 2 / 3 }}
        >
          <img
            src={
              "./learn/" +
              figure.image +
              (figure.image.endsWith(".jpg") ? "" : ".webp")
            }
            alt={motion.title}
          />
          {motion.roles.map(([id]) => {
            const point = figure.regions[id];
            return (
              point && (
                <button
                  key={id}
                  aria-pressed={key === id}
                  aria-label={muscles[id][0]}
                  onClick={() => choose(id)}
                  style={{ left: point[0] + "%", top: point[1] + "%" }}
                />
              )
            );
          })}
        </div>
        <div>
          <small>{motion.title}</small>
          <h3>{name}</h3>
          <p>{role}</p>
          <label>
            Muscle
            <select value={key} onChange={(e) => choose(e.target.value)}>
              {motion.roles.map(([id]) => (
                <option key={id} value={id}>
                  {muscleLabels[id] || muscles[id][0]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <Deck key={sport + move + key} label="Lesson">
        <p>
          <b>Function</b> · {action} Example · {example}.
        </p>
        <p>
          <b>Feel it</b> · {muscleEngagement[key]}
        </p>
        <p>
          <b>Watch for</b> · {motion.compensation}
        </p>
        <p>
          <b>Training load</b> · {motion.load}
        </p>
        {group.sources && (
          <div>
            {group.sources.map((x) => (
              <p key={x.url}>
                <a href={x.url} target="_blank" rel="noreferrer">
                  {x.label}
                </a>
              </p>
            ))}
          </div>
        )}
      </Deck>
    </div>
  );
}

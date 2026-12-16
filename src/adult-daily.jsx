import React, { useState, useEffect } from "react";
import { adultSession, facilityDate } from "./adult-program";
import { byId } from "./library";
import { GymTV } from "./gym-tv";
export function AdultDaily() {
  const [day, setDay] = useState(facilityDate),
    [tv, launch] = useState(false);
  useEffect(() => {
    if (tv) return;
    const id = setInterval(() => setDay(facilityDate()), 15000);
    return () => clearInterval(id);
  }, [tv]);
  const session = adultSession(day);
  if (tv) return <GymTV items={session.items} close={() => launch(false)} />;
  return (
    <main className="screen">
      <a href="./">Home</a>
      <h1>{session.name}</h1>
      <p>{day} · Bodyweight · 10 min 40 sec including transitions</p>
      <button className="hot" onClick={() => launch(true)}>
        Start Gym TV
      </button>
      {["warmup", "circuit", "cooldown"].map((block, i) => (
        <section key={block}>
          <h2>
            {["Warm-up", "Strength & conditioning · 2 rounds", "Cooldown"][i]}
          </h2>
          {session.items
            .filter((x) => x.block === block)
            .slice(0, block === "circuit" ? 4 : undefined)
            .map((x) => (
              <article key={x.id}>
                <h3>
                  {byId[x.id].name} · {x.seconds}s
                </h3>
                <p>{byId[x.id].action}</p>
                <small>Scale back · {byId[x.id].easy}</small>
              </article>
            ))}
        </section>
      ))}
    </main>
  );
}

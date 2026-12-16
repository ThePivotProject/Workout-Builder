import { GymDisplay } from "./gym-display";
import { gymAudio } from "./gym-audio";
import React, { useEffect, useState, useRef } from "react";
import { checked, db } from "./auth";
export const empty = { base: 0, since: 0, limit: 0 };
export function elapsed(clock) {
  return clock.base + (clock.since ? Math.max(0, Date.now() - clock.since) : 0);
}
export function Clock({ frame }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (frame.since) {
      const t = setInterval(() => tick(Date.now()), 70);
      return () => clearInterval(t);
    }
  }, [frame.since]);
  const n = frame.limit
    ? Math.max(0, frame.limit - elapsed(frame))
    : elapsed(frame);
  const two = (x) => String(Math.floor(x)).padStart(2, "0");
  return (
    <strong className="digits">
      {two(n / 60000)}:{two((n / 1000) % 60)}
      <em>.{two((n % 1000) / 10)}</em>
    </strong>
  );
}
export async function publish(code, frame) {
  if (!code) return;
  if (db)
    return checked(
      await db.rpc("grit_live", { op: "broadcast", payload: { code, frame } }),
    );
  localStorage.setItem(
    "screen-" + code,
    JSON.stringify({ frame, time: Date.now() }),
  );
}
export function TV() {
  const [secret] = useState(() => crypto.randomUUID()),
    [code, set] = useState(""),
    [frame, show] = useState(null);
  useEffect(() => {
    let active = true,
      t;
    async function poll() {
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(secret),
      );
      const key = Array.from(new Uint8Array(hash).slice(0, 5), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join("");
      set(key);
      while (active) {
        try {
          const local =
            !db && JSON.parse(localStorage.getItem("screen-" + key) || "null");
          const f = db
            ? checked(await db.rpc("grit_screen", { secret }))
            : local && Date.now() - local.time < 12000
              ? local.frame
              : null;
          if (!active) return;
          show(f?.gym || f?.move ? f : null);
          clearTimeout(t);
          t = setTimeout(() => show(null), 12000);
        } catch {
          show(null);
        }
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    }
    poll();
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, []);
  const speaker = useRef(null),
    lastHorn = useRef(""),
    lastInterval = useRef(null);
  const [soundEnabled, setSound] = useState(false);
  useEffect(() => () => speaker.current?.close(), []);
  useEffect(() => {
    if (!frame?.gym || !soundEnabled) return;
    if (
      frame.run === "ready" &&
      frame.attempt &&
      lastHorn.current !== frame.attempt
    ) {
      lastHorn.current = frame.attempt;
      speaker.current?.play(true);
    }
    if (
      frame.since &&
      lastInterval.current !== null &&
      lastInterval.current !== frame.end
    )
      speaker.current?.play();
    lastInterval.current = frame.end;
  }, [frame, soundEnabled]);
  async function enable() {
    try {
      speaker.current ??= gymAudio();
      await speaker.current.enable();
      setSound(true);
    } catch {
      setSound(false);
    }
  }
  if (frame?.gym)
    return (
      <GymDisplay frame={frame}>
        {!soundEnabled && <button onClick={enable}>Enable TV sound</button>}
      </GymDisplay>
    );
  return (
    <div
      className="broadcast"
      onClick={() => {
        enable();
        document.documentElement.requestFullscreen?.().catch(() => {});
      }}
    >
      <div>
        <img src="./grit.webp" alt="The GRIT" /> <b>LIVE</b>　{frame?.alias}
      </div>
      {frame ? (
        <>
          <small>{frame.phase}</small>
          <h1>{frame.move}</h1>
          <h2>
            {frame.sets}　{frame.dose}
          </h2>
          <Clock frame={frame} />
          <p>{frame.next && "Next · " + frame.next}</p>
        </>
      ) : (
        <>
          <small>Connect from The GRIT Live</small>
          <h1>
            {code.slice(0, 5)} {code.slice(5)}
          </h1>
          <p>
            Tap for full screen ·{" "}
            {db
              ? "Enter this code on the coach phone"
              : "Demo · same browser only"}
          </p>
        </>
      )}
    </div>
  );
}

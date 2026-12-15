import React, { useState, useEffect } from "react";
import { write } from "./storage";
import { today } from "./dates";
const stations = [
  [
    "PRIME",
    "Dynamic stretching",
    8,
    [
      "Flexor slow lunge forward · 6/side",
      "Lunge with thoracic rotation · 5/side",
      "Lateral lunge reach · 6/side",
      "Heel walks · 10 yd",
      "Calf/Achilles mobilization · 10/side",
    ],
    "Move smoothly; own the range.",
  ],
  [
    "REACT",
    "Speed & agility",
    10,
    [
      "Pogo hops · 2 × 10",
      "Lateral bounds with stick · 2 × 4/side",
      "First step drill · 4 × 5–10 yd",
      "Reactive cone drill · 4 reps",
    ],
    "React to the cue; brake under control.",
  ],
  [
    "BUILD",
    "Main lift",
    12,
    [
      "Single-leg dumbbell RDL · 3 × 6/side",
      "Reverse lunge to knee up · 2 × 5/side",
      "Rest 60–90 sec between sets",
    ],
    "Stable hips, controlled hinge; no maximal loading.",
  ],
  [
    "CONTROL",
    "Core & stability",
    10,
    [
      "Split-stance Pallof press · 8/side",
      "Hollow body hold · 15–25 sec",
      "Plank leg drops · 6/side",
      "Suitcase carry · 10 yd/side",
      "Complete 2 rounds",
    ],
    "Resist unwanted rotation; breathe throughout.",
  ],
];
const criteria = [
  "Ladder accuracy",
  "Reactive awareness",
  "First-step mechanics",
  "Deceleration control",
  "Sled mechanics",
];
const phases = [
  ["Warm-up", 5, "Easy movement and readiness check"],
  ...stations.map((s) => [s[0], s[2], s[3].join(" • ")]),
  ["GET GRITTY", 10, "Ladder → reaction → sprint → brake → reset → sled"],
  ["Recovery", 5, "Walk, breathe, reflect"],
];
function CircuitTimer() {
  const [step, setStep] = useState(0),
    [left, setLeft] = useState(300),
    [running, setRunning] = useState(false),
    [big, setBig] = useState(false);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(n);
      if (!n) setRunning(false);
    }, 200);
    return () => clearInterval(id);
  }, [running, step]);
  function move(i) {
    setRunning(false);
    setStep(i);
    setLeft(phases[i][1] * 60);
  }
  return (
    <section
      style={
        big
          ? {
              position: "fixed",
              inset: 0,
              zIndex: 1000,
              overflow: "auto",
              background: "#090909",
              padding: "5vw",
            }
          : {}
      }
    >
      <small>
        LIVE CIRCUIT · {step + 1} / {phases.length}
      </small>
      <h2>{phases[step][0]}</h2>
      <div
        aria-live="off"
        style={{
          font: "italic 800 clamp(70px,15vw,180px)/1 Barlow Condensed, sans-serif",
          color: "var(--accent)",
        }}
      >
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </div>
      <p style={{ fontSize: big ? 24 : 16 }}>{phases[step][2]}</p>
      {left === 0 && (
        <p role="status">Station complete. Check readiness before advancing.</p>
      )}
      <div className="row">
        <button
          className="hot"
          disabled={!left}
          onClick={() => setRunning(!running)}
        >
          {running
            ? "Pause"
            : left === phases[step][1] * 60
              ? "Start circuit / station"
              : "Resume"}
        </button>
        <button disabled={step === 0} onClick={() => move(step - 1)}>
          Previous
        </button>
        <button
          disabled={step === phases.length - 1}
          onClick={() => move(step + 1)}
        >
          Next station
        </button>
        <button onClick={() => move(step)}>Reset station</button>
        <button onClick={() => setBig(!big)}>
          {big ? "Exit presentation" : "Gym presentation"}
        </button>
      </div>
    </section>
  );
}
export function PerformanceCircuit({ people = [], data, store, notify }) {
  const [target, setTarget] = useState(""),
    [busy, setBusy] = useState(false),
    [scores, setScores] = useState(Array(5).fill("")),
    [status, setStatus] = useState("");
  const [tab, setTab] = useState("Timer");
  const total = scores.every(Boolean)
    ? scores.reduce((a, b) => a + Number(b), 0)
    : "—";
  const name = people.find((p) => p.id === target)?.name || "";
  const history = (data?.metrics || [])
    .filter((r) => r.test === "circuit" && r.athlete === target)
    .sort((a, b) => b.measured.localeCompare(a.measured));
  async function save() {
    if (!target || typeof total !== "number" || busy) return;
    setBusy(true);
    try {
      store(
        await write("metrics", {
          id: crypto.randomUUID(),
          athlete: target,
          test: "circuit",
          value: total,
          measured: today(),
          method: "Circuit v1 · " + scores.join("/"),
        }),
      );
      setStatus("Saved to athlete metrics.");
      setScores(Array(5).fill(""));
    } catch (e) {
      setStatus("Not saved: " + e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="performance-circuit">
      <section>
        <small>COACH / GROUP TRAINING</small>
        <h1 style={{ fontSize: "clamp(48px,8vw,96px)", marginBottom: 16 }}>
          GRIT <span>Performance Circuit</span>
        </h1>
        <p>
          60 minutes · Ages 11–17 · Four stations · Quality before speed or
          load.
        </p>
        <p>
          5 min warm-up → 40 min stations → 10 min GET GRITTY → 5 min recovery.
        </p>
      </section>
      <nav aria-label="Circuit sections" className="row">
        {["Timer", "Stations", "Gym setup", "Challenge"].map((label) => (
          <button
            key={label}
            aria-pressed={tab === label}
            className={tab === label ? "hot" : ""}
            onClick={() => setTab(label)}
          >
            {label}
          </button>
        ))}
      </nav>
      <div hidden={tab !== "Timer"}>
        <CircuitTimer />
      </div>
      <div hidden={tab !== "Stations"}>
        <div className="overview">
          {stations.map(([title, focus, min, items, cue], i) => (
            <section key={title}>
              <div className="phase">
                <em>0{i + 1}</em>
                <h3>{title}</h3>
                <small>{min} MIN</small>
              </div>
              <h3>{focus}</h3>
              <ul>
                {items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <p>{cue}</p>
            </section>
          ))}
        </div>
      </div>
      <section hidden={tab !== "Gym setup"}>
        <h2>Gym setup</h2>
        <div className="row">
          <a
            href="https://drive.google.com/file/d/11KTqG4OUjqccE-1VAs--nfszFhSzrnHs/view"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              style={{ width: "100%", maxWidth: 420, height: "auto" }}
              src={import.meta.env.BASE_URL + "circuit-gym-1.webp"}
              alt="Annotated gym setup, view 1"
            />
          </a>
          <a
            href="https://drive.google.com/file/d/131mucSZW1Bb75JsOAYdo0JfB9jDzVsKm/view"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              loading="lazy"
              style={{ width: "100%", maxWidth: 420, height: "auto" }}
              src={import.meta.env.BASE_URL + "circuit-gym-2.webp"}
              alt="Annotated gym setup, view 2"
            />
          </a>
        </div>
        <div className="overview">
          <section>
            <small>WEIGHT ROOM</small>
            <h3>BUILD / CONTROL</h3>
            <p>Dumbbells, bench, band anchor, mat and clear carry path.</p>
          </section>
          <section>
            <small>RUNNING AREA</small>
            <h3>PRIME / REACT</h3>
            <p>
              Clear warm-up zone, cones, ladder, sprint and braking zone.
              Separate sled lane.
            </p>
          </section>
        </div>
        <svg
          viewBox="0 0 600 210"
          style={{ width: "100%", maxWidth: 760, height: "auto" }}
          role="img"
          aria-label="Conceptual gym layout showing separate weight room and running lanes"
        >
          <rect width="600" height="210" fill="#090909" />
          <g fill="none" stroke="#ff741b" strokeWidth="2">
            <rect x="10" y="10" width="280" height="190" />
            <rect x="310" y="10" width="280" height="190" />
            <path d="M25 105H275 M325 105H575 M330 145H570 M340 130V160 M355 130V160 M370 130V160 M385 130V160 M400 130V160" />
          </g>
          <g fill="white" fontSize="14">
            <text x="25" y="35">
              WEIGHT ROOM
            </text>
            <text x="25" y="70">
              BUILD · dumbbells / bench
            </text>
            <text x="25" y="145">
              CONTROL · band / mat / carry
            </text>
            <text x="325" y="35">
              RUNNING AREA
            </text>
            <text x="325" y="65">
              PRIME / REACT · cones
            </text>
            <text x="325" y="125">
              Ladder → sprint → brake
            </text>
            <text x="325" y="185">
              Separate sled lane →
            </text>
          </g>
        </svg>
        <p>
          Conceptual layout, not to scale. Clear tire and unused gear; move
          ladder off tile. Verify sled surface, columns, stopping distance and
          clear lanes. If coaching alone, keep athletes together between rooms.
        </p>
      </section>
      <section hidden={tab !== "Challenge"}>
        <small>10 MIN / CHALLENGE</small>
        <h2>GET GRITTY</h2>
        <ol>
          <li>Ladder: two feet per square, then lateral in/out.</li>
          <li>React to coach signal; short sprint and controlled brake.</li>
          <li>Reset, then 10 yd sled push in a clear lane.</li>
          <li>
            Two attempts; rest 90–120 sec. Score mechanics, not exhaustion.
          </li>
        </ol>
        <h3>Coach scorecard</h3>
        <label>
          Athlete
          <select
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              setScores(Array(5).fill(""));
              setStatus("");
            }}
          >
            <option value="">Choose athlete</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <div className="grid">
          {criteria.map((c, i) => (
            <label key={c}>
              {c}
              <select
                value={scores[i]}
                onChange={(e) => {
                  setScores(
                    scores.map((s, j) => (i === j ? e.target.value : s)),
                  );
                  setStatus("");
                }}
              >
                <option value="">Not scored</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <h2 aria-live="polite">
          <span>{total}</span> / 25
        </h2>
        <p>
          1 = needs coaching · 3 = developing · 5 = consistent control. Save a
          completed score to the selected athlete’s metrics.
        </p>
        <div className="row">
          <button
            onClick={() => {
              setScores(Array(5).fill(""));
              setStatus("");
            }}
          >
            Reset
          </button>
          <button
            className="hot"
            disabled={!target || typeof total !== "number" || busy}
            onClick={save}
          >
            Save score
          </button>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  [
                    "GRIT Performance Circuit",
                    name,
                    ...criteria.map(
                      (c, i) => c + ": " + (scores[i] || "Not scored"),
                    ),
                    total + " / 25",
                  ].join("\n"),
                );
                setStatus("Copied.");
              } catch {
                setStatus("Clipboard unavailable.");
              }
            }}
          >
            Copy score
          </button>
        </div>
        <p role="status">{status}</p>
        <h3>Score history</h3>
        {history.length ? (
          history.map((r) => (
            <p key={r.id}>
              {r.measured} · {r.value}/25 · {r.method}
            </p>
          ))
        ) : (
          <p>No saved scores for this athlete.</p>
        )}
      </section>
      <section>
        <h2>Development levels</h2>
        <p>
          11–12 / Foundation: bodyweight or light resistance, simple cues, short
          distances.
        </p>
        <p>
          13–14 / Development: moderate resistance and reactive choices when
          ready.
        </p>
        <p>
          15–17 / Performance: progress complexity and load only with
          demonstrated control. Competency determines progression, not age
          alone. No maximal loading or training to failure. Athletes may stop or
          modify at any time.
        </p>
        <h3>Recovery · 5 min</h3>
        <p>
          Easy walk, breathing and gentle mobility. What improved today? What
          cue helped? What will you own next time?
        </p>
      </section>
    </div>
  );
}

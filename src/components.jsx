import { strength, mechanics, focusTags, prescriptionText } from "./pillars";
import { groups, diamondCategory, environment, distanceFor } from "./diamond";
import { Deck } from "./deck";
import { Photos } from "./photos";
import React, { useState, useRef, useEffect } from "react";
import { Share, ArrowRight, Bookmark, FolderOpen, X, Plus } from "lucide-react";
import {
  library,
  roles,
  sports,
  levels,
  places,
  phases,
  gearList,
  goals,
  matches,
  variations,
} from "./library";
import { weekDays } from "./program";
import { eligible } from "./rules";
import { schedule } from "./overview";
import { today } from "./dates";
export const nav = [
  "Home",
  "Workout Builder",
  "Program Builder",
  "Exercise Library",
  "Saved Workouts",
  "Saved Programs",
];
export function Home({ go, workWith, data, people }) {
  const easternToday = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Detroit",
  });
  const appointments = (data.appointments || [])
    .filter(
      (a) =>
        new Date(a.starts).toLocaleDateString("en-CA", {
          timeZone: "America/Detroit",
        }) === easternToday,
    )
    .map((a) => ({
      key: "visit:" + a.starts + ":" + a.athlete,
      person: a.athlete,
      title: a.label,
      detail:
        new Date(a.starts).toLocaleTimeString("en-US", {
          timeZone: "America/Detroit",
          hour: "numeric",
          minute: "2-digit",
        }) +
        " ET" +
        (a.place ? " · " + a.place : ""),
    }));
  const sessions = schedule(data)
    .filter((row) => row.date === today())
    .map((row) => ({
      key: "plan:" + row.id,
      person: row.athlete,
      title: row.title,
      detail: row.status,
    }));
  const rows = [...appointments, ...sessions];
  return (
    <div className="coach-home">
      <div className="section">
        <h1>Coach home</h1>
        <i />
        <HomeScreen />
      </div>
      <div className="coach-home-actions">
        <button className="hot" onClick={() => workWith()}>
          Work with athlete <ArrowRight />
        </button>
        <button onClick={() => go(14)}>The GRIT Live</button>
      </div>
      <section className="coach-today">
        <div className="coach-today-heading">
          <div>
            <small>YOUR DAY AHEAD</small>
            <h2>Today’s sessions</h2>
          </div>
          <button onClick={() => go(15)}>
            View all <ArrowRight />
          </button>
        </div>
        {!rows.length ? (
          <p>No sessions scheduled for today.</p>
        ) : (
          <Deck label="Today’s session" jump>
            {rows.map((row) => (
              <div key={row.key} className="coach-visit">
                <strong>
                  {people.find((p) => p.id === row.person)?.name || row.title}
                </strong>
                <span>
                  {people.some((p) => p.id === row.person)
                    ? row.title
                    : row.detail}
                </span>
                {people.some((p) => p.id === row.person) && (
                  <small>{row.detail}</small>
                )}
                {row.person && (
                  <button onClick={() => workWith(row.person)}>
                    Work with athlete <ArrowRight />
                  </button>
                )}
              </div>
            ))}
          </Deck>
        )}
      </section>
      <div className="section">
        <h2 className="hubTitle">Training hub</h2>
        <i />
      </div>
      <div className="coach-tools">
        <button onClick={() => go(1)}>
          Build a workout <ArrowRight />
        </button>
        <button onClick={() => go(2)}>
          Build a program <ArrowRight />
        </button>
        <button onClick={() => go(3)}>
          Exercise Library <ArrowRight />
        </button>
        <button onClick={() => go(17)}>
          GRIT Performance Circuit <ArrowRight />
        </button>
      </div>
      <div className="row saved">
        <button onClick={() => go(4)}>
          <Bookmark />
          Saved Workouts
          <ArrowRight />
        </button>
        <button onClick={() => go(5)}>
          <FolderOpen />
          Saved Programs
          <ArrowRight />
        </button>
      </div>
      <div
        className="coach-home-art"
        role="img"
        aria-label="The GRIT, a Pivot Project"
      />
    </div>
  );
}
export function Field({
  label,
  value,
  set,
  options,
  type = "text",
  emptyLabel = "All",
  ...props
}) {
  const change = (e) =>
    set(typeof value === "number" ? Number(e.target.value) : e.target.value);
  return (
    <label>
      {label}
      {options ? (
        <select value={value} onChange={change} {...props}>
          {options.map((x) => (
            <option key={x} value={x}>
              {x || emptyLabel}
            </option>
          ))}
        </select>
      ) : (
        <input type={type} value={value} onChange={change} {...props} />
      )}
    </label>
  );
}
function Chips({ label, list, value, set }) {
  return (
    <fieldset className={list === weekDays ? "days" : ""}>
      <legend>{label}</legend>
      {list.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={value.includes(v)}
          onClick={() =>
            set(
              value.includes(v) ? value.filter((x) => x !== v) : [...value, v],
            )
          }
        >
          {v}
        </button>
      ))}
    </fieldset>
  );
}
const distinct = (k) => [...new Set(library.map((e) => e[k]))].sort();
import { courtSports } from "./training-tags.js";
export function Setup({ blocks, speed, program, p, set, submit, extend }) {
  const field = (key, label, options, extra = {}) => (
    <Field
      {...{
        label,
        options,
        value: p[key],
        set: (v) =>
          set({
            ...p,
            [key]: v,
            ...(key === "sport"
              ? {
                  role: roles[v].split(" ")[0],
                  age: courtSports.includes(v) ? Math.max(12, p.age) : p.age,
                }
              : {}),
          }),
      }}
      {...extra}
    />
  );
  const [step, advance] = useState(0),
    last = program ? 3 : 2;
  const chips = (key, label, list) => (
    <Chips
      {...{ label, list, value: p[key], set: (v) => set({ ...p, [key]: v }) }}
    />
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (step < last) advance(step + 1);
        else if (p.ready !== "Pain or injury") submit(false);
      }}
      className="setup"
    >
      <Deck label="Step" page={step} onPage={advance}>
        <section>
          <h3>01 &nbsp; Athlete profile</h3>
          <div className="grid">
            {field(
              "name",
              program ? "Program name" : "Athlete or workout name",
              null,
              { placeholder: program ? "Preseason" : "New workout" },
            )}
            {field(
              "age",
              "Age",
              Array.from({ length: 10 }, (_, i) => 9 + i).filter(
                (age) => age >= 12 || !courtSports.includes(p.sport),
              ),
            )}
            {field("sport", "Sport", sports)}
            {field("role", "Position", roles[p.sport].split(" "))}
            {field("experience", "Experience", levels)}
            {field("place", "Environment", places)}
          </div>
        </section>
        <section>
          <h3>02 &nbsp; Training goals</h3>
          <div className="grid">
            {field("goal", "Primary goal", goals)}
            {field("secondary", "Secondary goal", goals)}
            {field("focus", "Training focus", phases)}
            {field(
              "minutes",
              "Duration · minutes",
              [10, 15, 20, 25, 30, 35, 45, 60],
            )}
          </div>
          {chips("gear", "Equipment & support · bodyweight included", gearList)}
        </section>
        <section>
          <h3>03 &nbsp; Readiness</h3>
          <div className="grid">
            {field("ready", "Readiness", [
              "Ready",
              "Low energy",
              "Pain or injury",
            ])}
            {field("proximity", "Practice / competition", [
              "Clear",
              "Within 24 hours",
              "Just finished",
            ])}
          </div>
          {p.place === "Home" && (
            <button
              type="button"
              aria-pressed={!!p.shortHome}
              onClick={() => set({ ...p, shortHome: !p.shortHome })}
            >
              Allow a shorter home option · up to 10 min
            </button>
          )}
          {chips("exclude", "Exclude movement patterns", distinct("pattern"))}
        </section>
        {program && (
          <section>
            <h3>04 &nbsp; Weekly schedule</h3>
            <div className="grid">
              {field("weeks", "Weeks", [2, 3, 4, 5, 6])}
              {field("days", "Sessions per week", [1, 2, 3, 4])}
              {field("recovery", "Recovery", ["Balanced", "Light"])}
            </div>
            {chips("practice", "Practice days", weekDays)}
            {chips("games", "Competition days", weekDays)}
          </section>
        )}
      </Deck>
      {extend && step === 0 && (
        <p>Session one retains your exercise edits and notes.</p>
      )}
      {step < last ? (
        <div className="row">
          <button className="hot">
            Continue <ArrowRight />
          </button>
          {step === 0 && (
            <button
              type="button"
              disabled={p.ready === "Pain or injury"}
              onClick={() => submit(false)}
            >
              Quick generate {program ? "program" : "workout"}
            </button>
          )}
          {!program && step === 0 && (
            <button type="button" onClick={speed}>
              Speed & plyos
            </button>
          )}
          {!program && step === 0 && (
            <button type="button" onClick={blocks}>
              Build by block
            </button>
          )}
        </div>
      ) : p.ready === "Pain or injury" ? (
        <p role="alert">
          Stop training and review with a coach. Do not resume through pain.
        </p>
      ) : (
        <div className="row">
          <button className="hot">
            Generate {program ? "program" : "workout"} <ArrowRight />
          </button>
          {!program && (
            <button type="button" onClick={blocks}>
              Build by block
            </button>
          )}
          {!program && (
            <button type="button" onClick={() => submit(true)}>
              Build manually
            </button>
          )}
        </div>
      )}
    </form>
  );
}
export function Modal({ close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export function Catalog({ onAdd, p, swap, used = [] }) {
  const [f, set] = useState({ query: "" }),
    [detail, show] = useState(null);
  const field = (k, label, options) => (
    <Field
      key={k}
      label={label}
      value={f[k] || ""}
      options={options && ["", ...options]}
      set={(v) => set({ ...f, [k]: v })}
    />
  );
  const [collection, choose] = useState(
    p && !["Softball", "Baseball"].includes(p.sport)
      ? "All exercises"
      : "Softball & Baseball",
  );
  const [pillar, setPillar] = useState("");
  const [focus, setFocus] = useState("");
  const [group, setGroup] = useState("");
  const [place, setPlace] = useState("");
  const diamond = collection === "Softball & Baseball";
  const [filters, filter] = useState(false);
  const list = library.filter(
    (e) =>
      (!diamond ||
        ((diamondCategory[e.name] ||
          e.pillar === strength ||
          e.sports.includes("Softball") ||
          e.category === "MOVE") &&
          (!pillar || e.pillar === pillar) &&
          (!focus || e.focus === focus) &&
          (!group || group === diamondCategory[e.name]) &&
          (!place || environment(e) === place || environment(e) === "Both"))) &&
      matches(e, f) &&
      (!swap || !used.includes(e.id)) &&
      (!swap || (eligible(e, p) && e.id !== swap)),
  );
  if (diamond)
    list.sort(
      (a, b) => Number(b.pillar === strength) - Number(a.pillar === strength),
    );
  return (
    <>
      <div className="grid">
        <Field
          label="Library"
          options={["Softball & Baseball", "All exercises"]}
          value={collection}
          set={(v) => {
            choose(v);
            set({ query: "" });
          }}
        />
        {field("query", "Search exercises")}
        {diamond ? (
          <>
            <Field
              label="Training pillar"
              options={["", strength, mechanics]}
              value={pillar}
              set={(v) => {
                setPillar(v);
                setFocus("");
                setGroup("");
              }}
            />
            <Field
              label="Movement or mechanical focus"
              options={[
                "",
                ...(pillar
                  ? focusTags[pillar]
                  : Object.values(focusTags).flat()),
              ]}
              value={focus}
              set={setFocus}
            />
            <Field
              label="Training category"
              value={group}
              set={setGroup}
              options={["", ...Object.keys(groups)]}
            />
            <Field
              label="Training space"
              value={place}
              set={setPlace}
              options={[
                "",
                "In-Facility (My Space)",
                "At-Home / Outside",
                "Both",
              ]}
            />
          </>
        ) : (
          field("category", "Category", phases)
        )}
      </div>
      <button
        className="filters"
        aria-pressed={filters}
        onClick={() => filter(!filters)}
      >
        {filters ? "Show " + list.length + " results" : "More filters"}
      </button>
      {filters ? (
        <div className="grid">
          {!diamond && field("sports", "Sport", sports)}
          {!diamond &&
            field("focus_tags", "Training focus", [
              ...new Set(library.flatMap((e) => e.focus_tags)),
            ])}
          {field("roles", "Position", [
            ...new Set(Object.values(roles).join(" ").split(" ")),
          ])}
          {field(
            "muscle",
            "Muscle",
            [
              ...new Set([...distinct("primary"), ...distinct("secondary")]),
            ].sort(),
          )}
          {field("pattern", "Pattern", distinct("pattern"))}
          {field("gear", "Equipment", distinct("gear"))}
          {field("difficulty", "Experience", levels)}
          {field("places", "Environment", places)}
          {field("objective", "Objective", goals)}
        </div>
      ) : (
        <>
          {" "}
          <p>
            {list.length} exercises {swap ? "· eligible replacements" : ""}
          </p>
          <Deck
            label="Results"
            jump
            size={
              matchMedia("(max-width:680px)").matches
                ? innerHeight < 740
                  ? 3
                  : 4
                : 6
            }
            key={JSON.stringify(f)}
            className="list"
          >
            {list.map((e) => (
              <article key={e.id}>
                <button className="grow" onClick={() => show(e)}>
                  <small>{e.category}</small>
                  {e.name}
                  <small>
                    {e.focus} · {e.gear} · {e.age}+{" "}
                    {diamond && " · " + environment(e)}
                  </small>
                </button>
                <button
                  disabled={used.includes(e.id) || (p && !eligible(e, p))}
                  aria-label={"Add " + e.name}
                  onClick={() => onAdd(e, diamond)}
                >
                  <Plus /> Add to Workout
                </button>
              </article>
            ))}
          </Deck>
        </>
      )}
      {detail && (
        <Modal close={() => show(null)}>
          <Detail e={detail} />
          <button
            className="hot"
            disabled={used.includes(detail.id) || (p && !eligible(detail, p))}
            onClick={() => {
              show(null);
              onAdd(detail, diamond);
            }}
          >
            {swap
              ? "Replace exercise"
              : p
                ? "Add to session"
                : "Start workout with exercise"}
          </button>
        </Modal>
      )}
    </>
  );
}
export function Detail({ e, level = 1, athlete = false, item }) {
  const [v, set] = useState(level);
  return (
    <>
      <small>
        {e.category} / {e.pattern}
      </small>
      <h2>{e.name}</h2>
      <p>
        {item?.sets ?? e.sets} sets ·{" "}
        {(item || e).reps
          ? (item || e).reps + " reps"
          : (item || e).seconds + " sec"}{" "}
        · {item?.distance ?? distanceFor[e.name]} · {item?.rest ?? e.rest}s rest
      </p>
      <p>
        {e.focus} · {e.places.join(" / ")} {prescriptionText(item)}
      </p>
      {item?.note && <p>{item.note}</p>}
      <Deck label="Guide">
        <div>
          <Photos exercise={e} />
          <div className="row">
            {variations.map((x, i) => (
              <button
                key={x}
                disabled={athlete && i > level}
                aria-pressed={i === v}
                onClick={() => set(i)}
              >
                {x}
              </button>
            ))}
          </div>
          <h3>How to do it</h3>
          <ol>
            <li>{e.start}</li>
            <li>{[e.easy, e.action, e.hard][v]}</li>
            <li>{e.finish}</li>
          </ol>
          <p>
            {e.cue}. Avoid {e.mistake.toLowerCase()}.
          </p>
        </div>
        {Object.entries({
          "Coaching cue": e.cue,
          "Watch for": e.mistake,
          Performance: e.benefit,
          Muscles: e.primary + " · " + e.secondary,
          "Risk reduction": e.prevention,
          Safety: e.safety,
          Setup:
            e.gear +
            (e.pattern === "read" && e.gear === "Ball" ? " + Partner" : "") +
            " · " +
            e.places.join(", ") +
            " · " +
            e.age +
            "+ · " +
            e.difficulty,
          Dose:
            e.sets +
            " × " +
            (e.reps ? e.reps + " reps" : e.seconds + "s") +
            " · " +
            e.rest +
            "s rest · " +
            e.intensity,
        })
          .reduce((pages, pair, i) => {
            if (i % 4 === 0) pages.push([]);
            pages.at(-1).push(pair);
            return pages;
          }, [])
          .map((pairs, i) => (
            <div key={i}>
              {pairs.map(([k, x]) => (
                <p key={k}>
                  <b>{k}</b> &nbsp; {x}
                </p>
              ))}
            </div>
          ))}{" "}
      </Deck>
    </>
  );
}

export function HomeScreen() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const query = new URLSearchParams(location.search);
  const url = new URL(
    query.has("family") || query.has("athlete")
      ? "./?family"
      : query.has("coach")
        ? "./?coach"
        : "./",
    location.href,
  ).href;
  const installed =
    navigator.standalone || matchMedia("(display-mode: standalone)").matches;
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "The GRIT", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch (e) {
      if (e.name !== "AbortError") setMessage(url);
    }
  }
  return (
    <>
      <button
        className="home-link"
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        <Share size={15} />
        {installed ? "Share The GRIT" : "Add to Home Screen"}
      </button>
      {open && (
        <Modal close={() => setOpen(false)}>
          <div className="install">
            <img src="./grit-180.png" width="66" height="66" alt="The GRIT" />
            <h2>{installed ? "Share The GRIT" : "Add to Home Screen"}</h2>
            <ol>
              <li>
                Open The GRIT in <b>Safari</b> on your iPhone.
              </li>
              <li>
                Tap <b>Share</b> <Share size={16} />. If hidden, tap the three
                dots first.
              </li>
              <li>
                Choose <b>Add to Home Screen</b>, then tap <b>Add</b>.
              </li>
            </ol>
            <p>
              On Android, open the browser menu and choose Install app or Add to
              Home screen.
            </p>
            <button className="hot" onClick={share}>
              <Share />
              {navigator.share ? "Share app link" : "Copy app link"}
            </button>
            <p role="status">
              {message ||
                "Only the sign-in link is shared. Athletes need a private invitation to pair a device."}
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}

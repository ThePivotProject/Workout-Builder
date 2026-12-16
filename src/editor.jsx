import { mixedSpace, prescriptionText } from "./pillars";
import { locationOf, distanceFor } from "./diamond";
import { GymTV } from "./gym-tv";
import { Guided } from "./guided";
import { Deck } from "./deck";
import React, { useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Repeat2,
  Trash2,
  Plus,
  Printer,
  Download,
  Save,
  Copy,
  Share2,
} from "lucide-react";
import { byId, variations } from "./library";
import { issue, total, gentle, budget, homeOption } from "./rules";
import { Field, Modal, Detail } from "./components";
export function exportPlan(plan) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = plan.name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const range = (n, start = 1) =>
  Array.from({ length: n - start + 1 }, (_, i) => i + start);
export function Editor({
  plan,
  set,
  index,
  select,
  pick,
  save,
  extend,
  assign,
  athlete,
  preview,
  report,
  previous,
  checkpoint,
}) {
  const [tv, launchTV] = useState(false);
  const [guided, guide] = useState(false);
  const [panel, tab] = useState(athlete ? "Session" : "Training");
  const [position, seek] = useState(0);
  const [compact, fold] = useState(!athlete);
  const [fullPreview, showFullPreview] = useState(false);
  const [detail, show] = useState(null),
    [ready, check] = useState("Check in"),
    [feedback, say] = useState(""),
    [done, mark] = useState(previous?.done || {});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [short, shorten] = useState(false);
  const s = plan.sessions[index],
    p = s.p,
    alternative = homeOption(s.items, p),
    items = short ? alternative : s.items;
  const update = (patch) =>
    set({
      ...plan,
      sessions: plan.sessions.map((a, i) =>
        i === index ? { ...a, ...patch } : a,
      ),
    });
  const edit = (j, patch) =>
    update({ items: items.map((x, i) => (i === j ? { ...x, ...patch } : x)) });
  const move = (j, d) => {
    let a = items.slice();
    a.splice(j + d, 0, ...a.splice(j, 1));
    seek(j + d);
    update({ items: a });
  };
  const blocked = ready !== "Ready";
  const warningIndex = plan.sessions.findIndex((a) => issue(a.items, a.p));
  const invalid = plan.sessions[warningIndex];
  const warn = invalid && issue(invalid.items, invalid.p);
  function completionButton(j) {
    return (
      <button
        disabled={blocked || saving || preview || done[j] === "Completed"}
        onClick={async () => {
          const next = { ...done, [j]: "Completed" };
          setSaving(true);
          try {
            await checkpoint({
              index,
              ready,
              feedback,
              done: next,
              short,
            });
            mark(next);
            setMessage("Completion saved");
          } catch {
            setMessage("Could not save. Tap to retry.");
          } finally {
            setSaving(false);
          }
        }}
      >
        {done[j] === "Completed" ? "Completed" : "Mark complete"}
      </button>
    );
  }
  if (tv) return <GymTV items={items} close={() => launchTV(false)} />;
  return (
    <>
      <div className="screen">
        <button
          disabled={!items.length || !!warn || (athlete && blocked)}
          onClick={() => launchTV(true)}
        >
          Launch Gym TV
        </button>
        <div className="tabs">
          {[
            ...(plan.program ? ["Schedule"] : []),
            "Session",
            "Training",
            athlete ? "Report" : "Actions",
          ].map((t) => (
            <button key={t} aria-pressed={t === panel} onClick={() => tab(t)}>
              {t}
            </button>
          ))}
        </div>
        {panel === "Actions" && (
          <>
            {warn && (
              <p role="alert">
                Week {invalid.week + 1} · {invalid.day} · {warn}
              </p>
            )}
            {!athlete && (
              <div className="row tools">
                <button className="hot" onClick={() => save(plan)}>
                  <Save />
                  Save
                </button>

                <button
                  onClick={() =>
                    save({
                      ...plan,
                      id: crypto.randomUUID(),
                      name: plan.name + " copy",
                    })
                  }
                >
                  <Copy />
                  Duplicate
                </button>
                <button onClick={() => window.print()}>
                  <Printer />
                  Print / PDF
                </button>
                <button onClick={() => exportPlan(plan)}>
                  <Download />
                  Export
                </button>
                {!plan.program && (
                  <button onClick={extend}>Extend to program</button>
                )}
                <button disabled={!!warn} onClick={assign}>
                  <Share2 />
                  Approve & assign
                </button>
              </div>
            )}
            {!athlete && (
              <Field
                label="Plan name"
                value={plan.name}
                set={(name) => set({ ...plan, name })}
              />
            )}
          </>
        )}
        {plan.program && panel === "Schedule" && (
          <>
            <div className="row">
              {plan.objectives.map((a, i) => (
                <button
                  key={i}
                  aria-pressed={i === s.week}
                  onClick={() =>
                    select(plan.sessions.findIndex((z) => z.week === i))
                  }
                >
                  Week {i + 1}
                </button>
              ))}
            </div>
            {athlete ? (
              <p>{plan.objectives[s.week]}</p>
            ) : (
              <Field
                label="Weekly objective"
                value={plan.objectives[s.week]}
                set={(v) =>
                  set({
                    ...plan,
                    objectives: plan.objectives.map((a, i) =>
                      i === s.week ? v : a,
                    ),
                  })
                }
              />
            )}
            <div className="row">
              {plan.sessions.map(
                (a, i) =>
                  s.week === a.week && (
                    <button
                      key={i}
                      aria-pressed={index === i}
                      onClick={() => select(i)}
                    >
                      {a.day} · {a.goal}
                    </button>
                  ),
              )}
            </div>
          </>
        )}
        {panel === "Session" && (
          <>
            <h3>
              {p.sport} / {p.role} · {Math.ceil(total(items) / 60)} of{" "}
              {budget(p) / 60} min
            </h3>
            <p>
              Includes 40s per setup and 5s per rep.{" "}
              {gentle(p)
                ? "Light session. Keep effort easy."
                : "Use comfortable effort. Repeat or scale back unless the coach confirms consistent control."}{" "}
              Check readiness before starting. Stop for pain.
            </p>
            {athlete ? (
              <>
                <Field
                  label="Readiness"
                  value={ready}
                  options={[
                    "Check in",
                    "Ready",
                    "Low energy",
                    "Pain or injury",
                  ]}
                  set={check}
                />
                {blocked && (
                  <p>
                    Hold training until ready. Report concerns for coach review.
                  </p>
                )}
                <p>{s.note}</p>
                <Deck label="Workout movements" size={3}>
                  {items.map((item, j) => (
                    <div className="row" key={j}>
                      <button
                        className="line grow"
                        onClick={() =>
                          show({
                            e: byId[item.id],
                            level: item.variation,
                            item,
                          })
                        }
                      >
                        <strong>{byId[item.id].name}</strong>
                        <small>
                          {item.sets} ×{" "}
                          {item.reps
                            ? item.reps + " reps"
                            : item.seconds + " sec"}{" "}
                          · How to
                        </small>
                      </button>
                      {!blocked && completionButton(j)}
                    </div>
                  ))}
                </Deck>
                <small role="status">{message}</small>
                {!blocked && items.length > 0 && (
                  <button className="hot" onClick={() => guide(true)}>
                    Start guided workout
                  </button>
                )}
                {guided && (
                  <Guided
                    {...{ items, done, mark, preview }}
                    close={() => guide(false)}
                    finish={(pain) => {
                      if (pain) check("Pain or injury");
                      guide(false);
                      tab("Report");
                    }}
                  />
                )}
                {!blocked && alternative.length > 0 && (
                  <button
                    aria-pressed={short}
                    disabled={Object.keys(done).length > 0}
                    onClick={() => shorten(!short)}
                  >
                    {short
                      ? "Return to full workout"
                      : "Build short home workout"}
                  </button>
                )}
              </>
            ) : (
              <>
                <Field
                  label="Training location"
                  value={locationOf(s)}
                  options={["In-Facility", "Outside / At-Home", mixedSpace]}
                  set={(location) =>
                    update({
                      location,
                      p: {
                        ...p,
                        place:
                          location === mixedSpace
                            ? mixedSpace
                            : location === "In-Facility"
                              ? "Gym"
                              : p.place === "Home"
                                ? "Home"
                                : "Field",
                      },
                    })
                  }
                />
                <Field
                  label="Session notes"
                  value={s.note}
                  set={(note) => update({ note })}
                />
                {warn && (
                  <p role="alert">
                    Assignment paused · Week {invalid.week + 1} {invalid.day} ·{" "}
                    {warn}
                  </p>
                )}
              </>
            )}
          </>
        )}
        {panel === "Training" && (
          <>
            {!athlete && (
              <div className="row quick">
                <button className="hot" onClick={() => save(plan)}>
                  <Save />
                  Save
                </button>
                <button onClick={() => fold(!compact)}>
                  {compact ? "Edit exercises" : "Overview"}
                </button>
                <button onClick={() => pick(-1)}>
                  <Plus />
                  Add exercise
                </button>
                <button onClick={() => showFullPreview(true)}>
                  Full workout preview
                </button>
              </div>
            )}
            {athlete && blocked && (
              <p>Check readiness under Session before training.</p>
            )}
            {!items.length && <p>Add an exercise to begin.</p>}
            {athlete && blocked ? null : compact ? (
              <Deck label="Phase" className="overview" jump>
                {items
                  .reduce((groups, x, j) => {
                    const name = byId[x.id].pillar;
                    if (
                      groups.at(-1)?.name !== name ||
                      groups.at(-1)?.rows.length === 4
                    )
                      groups.push({ name, rows: [] });
                    groups.at(-1).rows.push(x);
                    return groups;
                  }, [])
                  .map(({ name, rows }, i) => (
                    <section key={i}>
                      <div className="phase">
                        <em>{String(i + 1).padStart(2, "0")}</em>
                        <h3>{name}</h3>
                        {Math.ceil(total(rows) / 60)} min
                      </div>
                      {rows.map((x, j) => (
                        <button
                          key={j}
                          onClick={() =>
                            show({ e: byId[x.id], level: x.variation })
                          }
                        >
                          {byId[x.id].name}
                          <small>
                            {x.sets} × {x.reps || x.seconds + "s"}
                          </small>
                        </button>
                      ))}
                    </section>
                  ))}
              </Deck>
            ) : (
              <Deck label="Exercise" jump page={position} onPage={seek}>
                {items.map((x, j) => {
                  const e = byId[x.id];
                  const field = (k, label, options) => (
                    <Field
                      label={label}
                      options={options}
                      value={x[k]}
                      set={(v) => edit(j, { [k]: v })}
                    />
                  );
                  return (
                    <section key={j} className="exercise">
                      <div className="row">
                        <button
                          className="grow"
                          onClick={() =>
                            show({ e, item: x, level: x.variation })
                          }
                        >
                          <small>
                            {String(j + 1).padStart(2, "0")} / {e.category}
                          </small>
                          {e.name}
                        </button>
                        {!athlete && (
                          <>
                            {[
                              [ArrowUp, "Move up", () => move(j, -1), !j],
                              [
                                ArrowDown,
                                "Move down",
                                () => move(j, 1),
                                j === items.length - 1,
                              ],
                              [Repeat2, "Swap", () => pick(j)],
                              [
                                Trash2,
                                "Remove",
                                () =>
                                  update({
                                    items: items.filter((_, i) => i !== j),
                                  }),
                              ],
                            ].map(([Icon, label, click, disabled]) => (
                              <button
                                key={label}
                                aria-label={label}
                                title={label}
                                disabled={disabled}
                                onClick={click}
                              >
                                <Icon />
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                      {athlete ? (
                        <>
                          <p>
                            {variations[x.variation]} · {x.sets} ×{" "}
                            {x.reps || x.seconds + " sec"} · rest {x.rest}s ·{" "}
                            {prescriptionText(x)} {x.note}
                          </p>
                          {completionButton(j)}
                          <small role="status">{message}</small>
                          <Field
                            label="Response"
                            disabled={blocked || saving || preview}
                            value={done[j] || "Pending"}
                            options={[
                              "Pending",
                              "Completed",
                              "Declined",
                              "Request modification",
                            ]}
                            set={(v) => mark({ ...done, [j]: v })}
                          />
                        </>
                      ) : (
                        <>
                          <div className="dose">
                            {field(
                              "sets",
                              "Sets",
                              range(
                                gentle(p) ||
                                  p.age < 12 ||
                                  p.experience === "Beginner"
                                  ? 1
                                  : e.sets,
                              ),
                            )}
                            {e.reps
                              ? field("reps", "Reps", range(e.reps))
                              : field(
                                  "seconds",
                                  "Seconds",
                                  range(e.seconds, 5),
                                )}
                            {field("rest", "Rest · sec", [
                              e.rest,
                              75,
                              90,
                              120,
                              150,
                              180,
                            ])}
                            <Field
                              label="Load / weight or RPE"
                              value={x.load || ""}
                              set={(load) => edit(j, { load })}
                              placeholder="e.g. 10 lb or RPE 5/10"
                            />
                            <Field
                              label="Tempo"
                              value={x.tempo || ""}
                              set={(tempo) => edit(j, { tempo })}
                              placeholder="e.g. 3–1–1"
                            />
                            <Field
                              label="Distance per effort"
                              value={x.distance ?? distanceFor[e.name] ?? ""}
                              set={(distance) => edit(j, { distance })}
                            />
                            {field("note", "Coach note")}
                          </div>
                          <div className="row">
                            {variations.map((v, i) => (
                              <button
                                key={v}
                                aria-pressed={x.variation === i}
                                disabled={
                                  i === 2 &&
                                  (gentle(p) ||
                                    p.age < 12 ||
                                    p.experience === "Beginner")
                                }
                                onClick={() => {
                                  if (
                                    i !== 2 ||
                                    confirm(
                                      "Has this athlete demonstrated consistent control and received coach approval for this challenge?",
                                    )
                                  )
                                    edit(j, {
                                      variation: i,
                                      checked: i === 2,
                                    });
                                }}
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      <p>{[e.easy, e.action, e.hard][x.variation]}</p>
                    </section>
                  );
                })}
              </Deck>
            )}
          </>
        )}
        {athlete && panel === "Report" && (
          <>
            <Field
              label="Feedback or modification request"
              placeholder="What did you notice that Coach might have missed?"
              value={feedback}
              set={say}
            />
            <button
              className="hot"
              disabled={preview || ready === "Check in"}
              onClick={() =>
                report({
                  index,
                  ready,
                  feedback,
                  done,
                  short,
                  names: items.map((x) => byId[x.id].name),
                })
              }
            >
              Send check-in
            </button>
          </>
        )}
        {detail && (
          <Modal close={() => show(null)}>
            <Detail {...detail} athlete={athlete} />
          </Modal>
        )}
        {fullPreview && (
          <Modal close={() => showFullPreview(false)}>
            <div className="full-workout-preview">
              <h2>Full workout preview</h2>
              <p>
                {plan.name} ·{" "}
                {plan.program ? `Week ${s.week + 1} · ${s.day} · ` : ""}
                {s.goal} · about {Math.ceil(total(items) / 60)} min
              </p>
              {s.note && <p>{s.note}</p>}
              {!items.length && <p>No exercises yet.</p>}
              {items.length > 0 && items.length < 6 && (
                <p>
                  This workout has fewer than six exercises. Review the
                  athlete’s readiness, space, equipment and available time.
                </p>
              )}
              <div className="preview-groups">
                {[
                  ...new Set(
                    items.map((item) => byId[item.id]?.category || "Other"),
                  ),
                ].map((category) => (
                  <section className="preview-group" key={category}>
                    <h3>
                      {{
                        PRIME: "Stretch & prepare",
                        STABILIZE: "Core & stability",
                        BUILD: "Main lift",
                        MOVE: "Agility & movement",
                        RESET: "Recovery",
                        EXPLODE: "Power",
                        ANTICIPATE: "Reaction",
                      }[category] || category}
                    </h3>
                    <div className="preview-cards">
                      {items
                        .filter(
                          (item) =>
                            (byId[item.id]?.category || "Other") === category,
                        )
                        .map((item, i) => (
                          <article key={item.id + i}>
                            <strong>
                              {byId[item.id]?.name || "Exercise unavailable"}
                            </strong>
                            <span>
                              {item.sets} {item.sets === 1 ? "set" : "sets"} ·{" "}
                              {item.reps
                                ? `${item.reps} reps`
                                : `${item.seconds} sec`}
                            </span>
                            <small>
                              {variations[item.variation]} · {item.rest}s rest
                            </small>
                            <p>
                              {prescriptionText(item)} {item.distance}
                            </p>
                            {item.note && <p>{item.note}</p>}
                          </article>
                        ))}
                    </div>
                  </section>
                ))}
              </div>
              <button
                onClick={() => {
                  showFullPreview(false);
                  fold(false);
                }}
              >
                Edit exercise by exercise
              </button>
            </div>
          </Modal>
        )}
      </div>
      {!athlete && (
        <div className="print">
          {plan.sessions.map((a, i) => (
            <section key={i}>
              <h2>
                Week {a.week + 1} · {a.day} · {a.goal}
              </h2>
              {plan.objectives[a.week]} · {a.note}
              <p>Check readiness. Stop for pain. Review with coach.</p>
              {a.items.map((x, j) => {
                const e = byId[x.id];
                return (
                  <p key={j}>
                    <b>
                      {e.name} · {variations[x.variation]} · {x.sets} ×{" "}
                      {x.reps || x.seconds + "s"} / {x.rest}s rest
                    </b>
                    <br />
                    {e.action}. {[e.easy, "", e.hard][x.variation]}{" "}
                    {prescriptionText(x)} {x.note}
                  </p>
                );
              })}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

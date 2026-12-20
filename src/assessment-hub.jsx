import React, { useEffect, useRef, useState } from "react";
import { assessmentHub, gritProgress, quickAddAthlete } from "./auth";
import { analysisFor, protocols } from "./assessment-protocols";
import { AssessmentVideo, SavedAssessmentVideos } from "./assessment-video";
import { assessmentVideo } from "./assessment-video-data";
import { assessmentRatings, ageTier } from "./grit-attributes";
import { shownRating } from "./progress-model";
import "./assessment-hub.css";
function Clock({ seconds, fields, onUse, beep = false }) {
  const [elapsed, setElapsed] = useState(0),
    [running, setRunning] = useState(false);
  const start = useRef(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const ms = Date.now() - start.current;
      setElapsed(ms);
      if (seconds && ms >= seconds * 1000) setRunning(false);
    }, 20);
    return () => clearInterval(id);
  }, [running, seconds]);
  const time = seconds ? Math.max(0, seconds - elapsed / 1000) : elapsed / 1000;
  return (
    <div className="ah-clock">
      <strong aria-label="Timer">{time.toFixed(2)} s</strong>
      <div>
        <button
          onClick={() => {
            if (running) setRunning(false);
            else {
              if (beep) {
                try {
                  const ctx = new (
                    window.AudioContext || window.webkitAudioContext
                  )();
                  const oscillator = ctx.createOscillator(),
                    gain = ctx.createGain();
                  oscillator.connect(gain);
                  gain.connect(ctx.destination);
                  gain.gain.value = 0.12;
                  oscillator.frequency.value = 900;
                  oscillator.start();
                  oscillator.stop(ctx.currentTime + 0.15);
                  oscillator.onended = () => ctx.close();
                } catch {}
              }
              start.current = Date.now() - elapsed;
              setRunning(true);
            }
          }}
        >
          {running ? "Pause" : "Start timer"}
        </button>
        <button
          onClick={() => {
            setRunning(false);
            setElapsed(0);
          }}
        >
          Reset
        </button>
      </div>
      {!seconds &&
        !running &&
        elapsed > 0 &&
        fields.map(({ label, index }) => (
          <button
            key={index}
            type="button"
            onClick={() => onUse(index, (elapsed / 1000).toFixed(2))}
          >
            Use time for {label}
          </button>
        ))}
    </div>
  );
}
export function AssessmentHub({
  go,
  people = [],
  athlete = false,
  athleteTarget = null,
  preview = false,
  onAthleteAdded = () => {},
}) {
  const [target, setTarget] = useState(""),
    [kind, setKind] = useState(""),
    [step, setStep] = useState(0),
    [answers, setAnswers] = useState({}),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [recording, setRecording] = useState(false),
    [clips, setClips] = useState({}),
    [pending, setPending] = useState(null),
    [videoRevision, setVideoRevision] = useState(0),
    [age,setAge] = useState(""),
    [height,setHeight] = useState("");
  const [history, setHistory] = useState([]),
    [extraPeople, setExtraPeople] = useState([]),
    [adding, setAdding] = useState(false),
    [quick, setQuick] = useState({ name: "", age: "", sport: "" });
  async function addAthlete(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const person = await quickAddAthlete(quick.name, quick.age, quick.sport);
      setExtraPeople((list) => [...list, person]);
      onAthleteAdded(person);
      setTarget(person.id);
      setAdding(false);
      setQuick({ name: "", age: "", sport: "" });
      setStatus("Athlete added. Select a test to begin.");
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }
  const protocol = protocols[kind],
    test = protocol?.tests[step],
    values = answers[step] || {};
  useEffect(() => {
    let active = true;
    setHistory([]);
    if (preview || (!athlete && !target)) return;
    assessmentHub("load", athlete ? athleteTarget : target)
      .then((rows) => {
        if (active) setHistory(rows);
      })
      .catch(() => {
        if (active) setHistory([]);
      });
    return () => {
      active = false;
    };
  }, [target, athlete, athleteTarget, preview]);
  function update(index, value) {
    setAnswers((old) => ({ ...old, [step]: { ...old[step], [index]: value } }));
  }
  function choose(k) {
    setKind(k);
    setStep(0);
    setAnswers({});
    setClips({});
    setStatus("");
  }
  async function save() {
    if (preview) {
      setStatus("Saving is unavailable in preview.");
      return;
    }
    if (!athlete && !target) {
      setStatus("Choose an athlete before saving.");
      return;
    }
    const years=Number(age), inches=height===''?null:Number(height);
    if(!Number.isInteger(years)||years<5||years>100){setStatus('Enter the athlete’s age (5–100).');return;}
    if(inches!==null&&(!Number.isFinite(inches)||inches<30||inches>96)){setStatus('Enter height between 30 and 96 inches, or leave it blank.');return;}
    const missing = protocol.tests.findIndex((t, i) =>
      t.fields.some((f, j) => {
        if (f.type !== "number") return false;
        const raw = answers[i]?.[j],
          n = Number(raw);
        return (
          raw === undefined ||
          raw === "" ||
          !Number.isFinite(n) ||
          (f.min != null && n < f.min) ||
          (f.max != null && n > f.max) ||
          (f.step === 1 && !Number.isInteger(n))
        );
      }),
    );
    if (missing >= 0) {
      setStep(missing);
      setStatus("Enter valid values in all numeric fields before saving.");
      return;
    }
    setBusy(true);
    let before = null;
    try {
      before = await gritProgress("load", athlete ? athleteTarget : target);
    } catch {}
    try {
      const assessmentId = crypto.randomUUID();
      const videoTarget = athlete ? athleteTarget : target;
      const saved = await assessmentHub("save", videoTarget, {
        id: assessmentId,
        protocol: kind,
        results: protocol.tests.map((t, i) => ({
          name: t.name,
          ...(i===0 ? {context:{age:years,height:inches}} : {}),
          values: Object.fromEntries(
            t.fields.map((f, j) => [
              j,
              answers[i]?.[j] ??
                (f.type === "select"
                  ? f.options[0]
                  : f.type === "checkbox"
                    ? false
                    : ""),
            ]),
          ),
          analysis: analysisFor(t, answers[i]),
        })),
      });
      setHistory(saved);
      const failed = {};
      for (const [index, blob] of Object.entries(clips)) {
        if (!blob) continue;
        try {
          await assessmentVideo(
            "save",
            videoTarget,
            assessmentId,
            Number(index),
            blob,
          );
        } catch {
          failed[index] = blob;
        }
      }
      setVideoRevision((n)=>n+1);
      setPending(
        Object.keys(failed).length
          ? { target: videoTarget, assessmentId, clips: failed }
          : null,
      );
      let after = null;
      try {
        after = await gritProgress("load", athlete ? athleteTarget : target);
      } catch {}
      const changes=after?.attributes?.map(a=>{const old=before?.attributes?.find(x=>x.name===a.name);const now=shownRating(a);if(!old)return `${a.name} ${now} (baseline)`;const prior=shownRating(old),delta=now-prior;return delta>0?`${a.name} ${prior} → ${now} ↑`:delta<0?`${a.name} ${prior} → ${now}`:''}).filter(Boolean)||[];
      const gain=before&&after?after.total-before.total:0;const xp=gain>0?` · +${gain} XP${gain>200?' (including test PRs)':''}`:'';
      setStatus(`Assessment saved${xp}.${changes.length?' '+changes.join(' · '):!ageTier(years)?' No age-tier standard is available for this age.':' No benchmark ratings changed.'}`);
      if (Object.keys(failed).length)
        setStatus(
          "Assessment saved, but some videos could not be uploaded. Retry below before leaving this screen.",
        );
      setKind("");
      setClips({});
    } catch (e) {
      setStatus(`Could not save: ${e.message}. Your entries are still here.`);
    } finally {
      setBusy(false);
    }
  }
  async function retryVideos() {
    setBusy(true);
    const failed = {};
    for (const [index, blob] of Object.entries(pending.clips)) {
      try {
        await assessmentVideo(
          "save",
          pending.target,
          pending.assessmentId,
          Number(index),
          blob,
        );
      } catch {
        failed[index] = blob;
      }
    }
    setVideoRevision((n)=>n+1);
    setPending(
      Object.keys(failed).length ? { ...pending, clips: failed } : null,
    );
    setStatus(
      Object.keys(failed).length
        ? "Some videos still could not be saved. Retry before leaving this screen."
        : "Videos saved. Reopen the assessment to view them.",
    );
    setBusy(false);
  }
  return (
    <section className={`assessment-hub ${kind ? "is-running" : ""}`}>
      <div className="ah-top">
        <small>THE GRIT / PERFORMANCE</small>
        <h1>Assessments & Turf</h1>
        {!athlete && (
          <label>
            Athlete{" "}
            <select
              disabled={!!kind}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              <option value="">Choose athlete</option>
              {[
                ...people,
                ...extraPeople.filter(
                  (p) => !people.some((existing) => existing.id === p.id),
                ),
              ].map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!athlete && !kind && (
          <>
            <button onClick={() => setAdding(!adding)} aria-expanded={adding}>
              + Quick Add Athlete
            </button>
            {adding && (
              <form className="ah-quick" onSubmit={addAthlete}>
                <label>
                  Name
                  <input
                    required
                    maxLength={100}
                    value={quick.name}
                    onChange={(e) =>
                      setQuick({ ...quick, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  Age
                  <input
                    required
                    type="number"
                    min="5"
                    max="100"
                    step="1"
                    value={quick.age}
                    onChange={(e) =>
                      setQuick({ ...quick, age: e.target.value })
                    }
                  />
                </label>
                <label>
                  Primary sport
                  <input
                    required
                    maxLength={80}
                    value={quick.sport}
                    onChange={(e) =>
                      setQuick({ ...quick, sport: e.target.value })
                    }
                  />
                </label>
                <button disabled={busy} type="submit">
                  Add athlete
                </button>
              </form>
            )}
          </>
        )}
        {kind && <div className="ah-demographics"><label>Age at assessment<input type="number" min="5" max="100" step="1" value={age} onChange={e=>setAge(e.target.value)}/></label>{kind==='turf'&&<label>Height (inches, optional)<input type="number" min="30" max="96" step="0.1" value={height} onChange={e=>setHeight(e.target.value)}/></label>}<small>Age-tier standards cover athletes through 18; height enables bound scoring.</small></div>}
        {status && <p role="status">{status}</p>}
        {pending && (
          <button disabled={busy} onClick={retryVideos}>
            Retry saving videos
          </button>
        )}
      </div>
      {!kind ? (
        <>
          <p>Choose an assessment or open existing camera metrics.</p>
          <div className="ah-cards">
            <article>
              <small>01 / COMPLETE ATHLETE</small>
              <h2>10-Test Assessment</h2>
              <p>
                Why we test: identify movement priorities, establish a baseline
                and guide conversations about training and longevity.
              </p>
              <button className="hot" onClick={() => choose("complete")}>
                Start 10 tests
              </button>
            </article>
            <article>
              <small>02 / GRIT ON TURF</small>
              <h2>7-Test Agility & COD</h2>
              <p>
                Explore quickness, braking, hip control and movement symmetry.
              </p>
              <button className="hot" onClick={() => choose("turf")}>
                Start 7 tests
              </button>
              <button onClick={() => go(21)}>Turf drills</button>
            </article>
            <article>
              <small>03 / CAMERA & METRICS</small>
              <h2>Performance metrics</h2>
              <p>
                Open the available jump and first-step camera tools and metrics
                history.
              </p>
              <button onClick={() => go(13)}>Open app metrics</button>
              <p>
                GRIT Metrics opens separately and may require Vercel sign-in.
              </p>
              <a
                href="https://grit-metrics.vercel.app/pitching.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                Pitching Lab ↗
              </a>
              <a
                href="https://grit-metrics.vercel.app/acceleration-video.html"
                target="_blank"
                rel="noopener noreferrer"
              >
                First-Step Acceleration ↗
              </a>
              <a
                href="https://grit-metrics.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Broad jump, vertical jump & leaderboard ↗
              </a>
            </article>
          </div>
          {!athlete && target && history.length > 0 && <button className="hot" onClick={()=>go(19,{athleteId:target,assessmentDraft:true})}>Review assessment plan &amp; ratings</button>}
          {history.length > 0 && (
            <details>
              <summary>Recent saved assessments ({history.length})</summary>
              {history.map((row) => (
                <details key={row.id}>
                  <summary>
                    {protocols[row.protocol]?.title || row.protocol} ·{" "}
                    {new Date(row.recorded_at).toLocaleDateString()}
                  </summary>
                  <SavedAssessmentVideos key={`${row.id}:${videoRevision}`}
                    assessment={row.id}
                    target={athlete ? athleteTarget : target}
                    tests={protocols[row.protocol]?.tests || []}
                  />
                  {row.results.map((result, i) => (
                    <div key={i}>
                      <strong>
                        {i + 1}. {result.name}
                      </strong>
                      <p>
                        {Object.entries(result.values || {})
                          .map(
                            ([key, value]) =>
                              `${protocols[row.protocol]?.tests[i]?.fields[key]?.label || key}: ${value}`,
                          )
                          .join(" · ")}
                      </p>
                      {(result.analysis || []).map((x) => (
                        <p key={x}>{x}</p>
                      ))}
                    </div>
                  ))}
                </details>
              ))}
            </details>
          )}
        </>
      ) : (
        <div className="ah-runner">
          <div className="ah-pills" aria-label="Assessment tests">
            {protocol.tests.map((t, i) => (
              <button
                key={t.name}
                disabled={recording || busy}
                aria-current={step === i ? "step" : undefined}
                onClick={() => {
                  setStep(i);
                  setStatus("");
                }}
                aria-label={`Test ${i + 1}: ${t.name}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className="ah-content">
            <small>
              TEST {step + 1} / {protocol.tests.length} · {protocol.title}
            </small>
            <h2>{test.name}</h2>
            {(test.summary || step===protocol.tests.length-1) && ageTier(Number(age)) && <div><h3>Benchmark preview</h3>{Object.entries(assessmentRatings(kind,protocol.tests.map((t,i)=>({values:answers[i]||{}})),Number(age),height)).map(([name,rating])=><p key={name}>{name}: {rating} / 99</p>)}<small>Available test results only; review the full measurement and technique with your coach.</small></div>}
            {test.summary && (
              <div>
                <p>
                  Review the calculated side differences and observations below.
                  This summary does not create a clinical score.
                </p>
                {protocol.tests.flatMap((item, i) =>
                  analysisFor(item, answers[i]).map((line) => (
                    <p key={`${i}-${line}`}>
                      {item.name}: {line}
                    </p>
                  )),
                )}
              </div>
            )}
            <div className="ah-fields">
              <Clock
                key={`${kind}-${step}`}
                seconds={test.countdown}
                beep={kind === "turf" && step === 4}
                fields={test.fields
                  .map((f, index) => ({ label: f.label, index }))
                  .filter((f) => /time.*seconds/i.test(f.label))}
                onUse={update}
              />
              <div>
                {test.fields.map((f, i) => (
                  <label key={f.label}>
                    {f.type === "checkbox" ? (
                      <>
                        <input
                          type="checkbox"
                          checked={!!values[i]}
                          onChange={(e) => update(i, e.target.checked)}
                        />{" "}
                        {f.label}
                      </>
                    ) : (
                      <>
                        {f.label}
                        {f.type === "select" ? (
                          <select
                            value={values[i] || f.options[0]}
                            onChange={(e) => update(i, e.target.value)}
                          >
                            {f.options.map((o) => (
                              <option key={o}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <>
                            <input
                              type={f.type}
                              min={f.min}
                              max={f.max}
                              step={f.step}
                              value={values[i] ?? ""}
                              onChange={(e) => update(i, e.target.value)}
                            />
                            {f.type === "number" &&
                              f.step === 1 &&
                              f.min === 0 && (
                                <div>
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${f.label}`}
                                    onClick={() =>
                                      update(
                                        i,
                                        String(
                                          Math.max(
                                            0,
                                            Number(values[i] || 0) - 1,
                                          ),
                                        ),
                                      )
                                    }
                                  >
                                    −
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Increase ${f.label}`}
                                    onClick={() =>
                                      update(
                                        i,
                                        String(
                                          Math.min(
                                            f.max ?? 9999,
                                            Number(values[i] || 0) + 1,
                                          ),
                                        ),
                                      )
                                    }
                                  >
                                    +1
                                  </button>
                                </div>
                              )}
                          </>
                        )}
                      </>
                    )}
                  </label>
                ))}
                {analysisFor(test, values).map((a) => (
                  <p key={a}>{a}</p>
                ))}
                <AssessmentVideo
                  key={`${kind}-${step}`}
                  clip={clips[step]}
                  onRecording={setRecording}
                  onClip={(blob) =>
                    setClips((old) => ({ ...old, [step]: blob }))
                  }
                />
              </div>
            </div>
          </div>
          <footer>
            <button
              disabled={recording || busy}
              onClick={() => (step ? setStep(step - 1) : setKind(""))}
            >
              {step ? "Previous" : "Exit assessment"}
            </button>
            {step < protocol.tests.length - 1 ? (
              <button
                className="hot"
                disabled={recording || busy}
                onClick={() => {
                  setStep(step + 1);
                  setStatus("");
                }}
              >
                Next test →
              </button>
            ) : (
              <button
                className="hot"
                disabled={busy || recording}
                onClick={save}
              >
                Complete & save
              </button>
            )}
          </footer>
        </div>
      )}
    </section>
  );
}

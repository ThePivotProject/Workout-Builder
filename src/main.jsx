import {progressMessage} from "./progress-model";
import { GritBuilder } from "./grit-hub";
import { AssessmentHub } from "./assessment-hub";
import {Curated} from "./Curated";
import { locationOf } from "./diamond";
import { byId } from "./library";
import { homeOption } from "./rules";
import { TeamAssignment } from "./team-assignment";
import { PerformanceCircuit } from "./performance-circuit";
import { Assessment } from "./assessment";
import { Blocks } from "./blocks";
import { Corner } from "./corner";
import { SpeedShelf } from "./shelf";
import { Turf } from "./turf";
import {FamilyAccount} from "./family-account";
import {accountMode} from "./auth";
import { Gym } from "./gym";
import { Live } from "./live";
import { TV } from "./screen";
import { Ratings } from "./ratings";
import { today } from "./dates";
import { Picker } from "./preview";
import { CoachChallenge } from "./challenge";
import { Metrics } from "./metrics";
import { Athlete } from "./athlete";
import { Deck } from "./deck";
import { Recovery } from "./recovery";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Menu,
  UserRound,
  ChevronDown,
  ArrowLeft,
  Bookmark,
  ArrowRight,
} from "lucide-react";
import { Home, Setup, Catalog, Field, Modal, nav } from "./components";
import { Editor } from "./editor";
import { roles, sports, levels, goals } from "./library";
import { initial } from "./workout";
import { build } from "./program";
import { prescription, eligible, total, budget } from "./rules";
import { Login, Roster } from "./access";
import { PasswordRecoveryGate } from "./password-recovery";
import { identity, db, privateMode, family, signOut, hasFamilySession, clearFamilySession, gritProgress, assessmentHub, blueprint } from "./auth";
import { load, write } from "./storage";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/inter/latin-500.css";
import "./style.css";
function App({ preview, exit, restoredCoach = false }) {
  const [startDate, schedule] = useState(today);
  const [view, showView] = useState(null);
  const athleteDemo =
    !db && new URLSearchParams(location.search).has("athlete");
  const [page, route] = useState(
      preview ? preview.page || 8 : athleteDemo ? 8 : 0,
    ),
    [user, login] = useState(),
    [data, store] = useState(preview?.data),
    [popup, open] = useState(),
    [msg, notify] = useState(""),
    [plan, set] = useState(),
    [index, select] = useState(0),
    [p, configure] = useState(initial),
    [base, seed] = useState(),
    [swap, pick] = useState(-1),
    [mode, toggle] = useState(athleteDemo),
    [assignment, active] = useState(),
    [selectedAthlete, selectAthlete] = useState(null),
    [pickerId, setPickerId] = useState(""),
    [builderContext,setBuilderContext] = useState(null);
  const athlete = !!preview || mode || user?.kind === "athlete";
  useEffect(() => {
    document.querySelector("link[rel=manifest]").href =
      family || mode
        ? "./athlete.webmanifest"
        : db
          ? "./coach.webmanifest"
          : "./app.webmanifest";
  }, [mode]);
  useEffect(() => {
    if (!db || !data) return;
    let timeout;
    function lockWhenIdle() {
      // Finish a running TV session before locking an unattended coach console.
      const end = Number(document.querySelector(".gym-stage")?.dataset.sessionEnd);
      if (!family && end > Date.now()) {
        timeout = setTimeout(lockWhenIdle, Math.min(60000, end - Date.now()));
        return;
      }
      location.reload();
    }
    const scheduleLock = () => {
      clearTimeout(timeout);
      timeout = setTimeout(
        lockWhenIdle,
        family ? 55 * 60000 : 45 * 60000,
      );
    };
    scheduleLock();
    function activeCoach(e) {
      if (!family && e.isTrusted && e.target.closest?.(".remote,.ratings,.gym-stage,.gym-setup"))
        scheduleLock();
    }
    document.addEventListener("click", activeCoach);
    const restore = (e) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => {
      document.removeEventListener("click", activeCoach);
      clearTimeout(timeout);
      window.removeEventListener("pageshow", restore);
    };
  }, [!!data]);
  async function run(fn) {
    try {
      await fn();
    } catch (e) {
      notify(e.message);
    }
  }
  useEffect(() => {
    if (!preview && (restoredCoach || !privateMode))
      run(async () => {
        login(restoredCoach ? { kind: "coach" } : await identity());
        store(await load());
      });
  }, []);
  useEffect(() => {
    if (!db || !family || preview || !hasFamilySession()) return;
    let active = true;
    load().then((snapshot) => {
      if (active) { login({ kind: "athlete" }); store(snapshot); route(8); }
    }).catch(() => { if (active) clearFamilySession(); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!db || !privateMode || family || preview || restoredCoach) return;
    let active = true;
    db.auth.getSession().then(async ({ data: { session } }) => {
      if (!session || !active) return;
      try {
        const snapshot = await load();
        if (active) { login({ kind: "coach" }); store(snapshot); route(0); }
      } catch (error) {
        if (active) notify(error.message);
      }
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!db || family || !data || page !== 0 || preview) return;
    let active = true;
    const refresh = () => {
      if (!document.hidden) load().then((snapshot) => {
        if (active) store(snapshot);
      }).catch((error) => { if (active) notify(error.message); });
    };
    const timer = setInterval(refresh, 7000);
    window.addEventListener("focus", refresh);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [!!data, page, preview]);
  useEffect(() => {
    const t = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(t);
  }, [msg]);
  const toast = msg && (
    <button className="toast" role="status" onClick={() => notify("")}>
      {msg}
    </button>
  );
  if (view) return <App preview={view} exit={() => showView(null)} />;
  if (!data)
    return privateMode ? (
      <Login
        start={async (u) => {
          const snapshot = await load();
          login(u);
          store(snapshot);
          route(u.kind === "coach" ? 0 : 8);
          if (
            u.kind === "coach" &&
            new URLSearchParams(location.search).has("athleteView")
          )
            open("preview");
        }}
      />
    ) : (
      <main>{toast}Loading local library…</main>
    );
  const people = db
    ? data.people || []
    : [{ name: "Demo athlete", id: "Demo athlete" }, ...JSON.parse(localStorage.getItem("grit-quick-athletes") || "[]")];
  const display = (id) => people.find((p) => p.id === id)?.name || "Family";
  function go(n, options = null) {
    if(n===19)setBuilderContext(options);
    if (n === 1 || n === 2) selectAthlete(null);
    route(n);
    open(null);
    seed(null);
    window.scrollTo(0, 0);
    if (preview) return;
    if (n === 7 || (db && [0, 8, 10, 12, 13, 14, 15, 16].includes(n)))
      run(async () => store(await load()));
  }
  function edit(a) {
    set(a);
    select(0);
    go(6);
  }
  function add(e, diamond = false) {
    if (!plan) {
      const q = {
        ...initial,
        place: e.places[0],
        sport: diamond
          ? p.sport === "Baseball"
            ? "Baseball"
            : "Softball"
          : e.sports[0] || initial.sport,
        role: e.roles[0],
        gear: [
          ...new Set([
            ...initial.gear,
            ...(e.gear === "Bodyweight" ? [] : [e.gear]),
          ]),
        ],
      };
      if (!roles[q.sport].split(" ").includes(q.role))
        q.role = roles[q.sport].split(" ")[0];
      const a = build(q, false, null, true);
      a.sessions[0].items.push(prescription(e, q));
      edit(a);
      return;
    }
    const a = structuredClone(plan),
      s = a.sessions[index];
    if (!eligible(e, s.p))
      return notify("Exercise conflicts with session limits");
    s.items.splice(
      popup === "pick" && swap >= 0 ? swap : s.items.length,
      popup === "pick" && swap >= 0 ? 1 : 0,
      prescription(e, s.p),
    );
    set(a);
    open(null);
    route(6);
  }
  function assessmentSingle(target, items, minutes) {
    return run(async()=>{
      const results=await assessmentHub('load',target), details=await blueprint('load',target);
      const age=Number(results[0]?.results?.[0]?.context?.age ?? details.profile?.age);
      if(!Number.isInteger(age)||age<5||age>18)throw Error('Enter the athlete’s age through 18 in an assessment or profile before generating this draft.');
      const name=people.find(person=>person.id===target)?.name||'Athlete';
      const sport=sports.includes(details.profile?.sport)?details.profile.sport:p.sport;
      const role=roles[sport].split(' ').includes(p.role)?p.role:roles[sport].split(' ')[0];
      const settings={...p,name:`${name} · Assessment workout`,age,sport,role,minutes,place:'Field',gear:[]};
      const session=build(settings,false,null,true);const chosen=[];
      for(const item of items){const exercise=byId[item.id];if(!exercise||!eligible(exercise,settings))continue;const prescribed=prescription(exercise,settings);if(total([...chosen,prescribed])<=budget(settings))chosen.push(prescribed)}
      if(!chosen.length)throw Error('No suggested exercises match the current readiness and restrictions. Review the workout settings.');
      session.sessions[0].items=chosen;selectAthlete(target);configure(settings);edit(session);
      notify('Review the athlete, readiness, and every exercise before assigning.');
    });
  }
  function persist(table, row) {
    if (preview) return;
    return run(async () => {
      let before=null;
      if(table==='reports')try{before=await gritProgress('load')}catch{}
      store(await write(table, row));
      let earned='';if(table==='reports')try{earned=progressMessage(before,await gritProgress('load'))}catch{}
      open(null);
      notify(earned || (table === "plans"
          ? "Plan saved"
          : table === "reports"
            ? "Check-in recorded"
            : "Approved snapshot assigned"));
      if (table === "plans") set(row.body);
      if (table === "reports") go(7);
    });
  }
  const labels = {
    7: athlete ? "Check-ins" : "Assignments",
    8: "Your GRIT Blueprint",
    9: "Build",
    10: "Train",
    11: "Learn",
    12: "Family view",
    13: "Performance metrics",
    16: "Athlete assessment",
    17: "GRIT Performance Circuit",
    18: "Live Gym",
    19: "GRIT Builder",
    22: "Assessments & Turf",
    21: "GRIT on Turf",
    15: athlete ? "Coach’s Corner" : "Command Center",
    14: athlete ? "GRIT Score" : "The GRIT Live",
  };
  const links = athlete
    ? [8, 10, 22, 13]
    : [0, 19, 22];
  const link = (i) => (
    <button
      key={i}
      aria-current={page === i ? "page" : undefined}
      onClick={() => go(i)}
    >
      {(!athlete && ({0: "Today / Gym TV", 19: "Builder", 22: "Turf & Assessments"})[i]) || (athlete && ({8: "Today", 10: "This Week", 13: "Metrics / Progress", 22: "Metrics & Turf"})[i]) || nav[i] || labels[i]}
    </button>
  );
  if (!athlete && page === 20) return <Curated people={people} close={()=>go(0)} />;
  const title = nav[page] || (page === 6 ? plan.name : labels[page]);
  const saved = data.plans.filter((x) => x.body.program === (page === 5));
  return (
    <>
      <header>
        <div className="bar">
          <button
            aria-label="Menu"
            className="mobile"
            onClick={() => open("nav")}
          >
            <Menu />
          </button>
          {preview ? (
            <b className="viewName">Preview · {preview.name}</b>
          ) : (
            <button className="logo" onClick={() => go(athlete ? 8 : 0)}>
              <img src="./grit.webp" alt="The GRIT · Home" />
            </button>
          )}
          <nav>{links.map(link)}{!athlete && <button onClick={() => open("roster")}>Athletes / Roster</button>}</nav>
          {preview ? (
            <button className="hot" onClick={exit}>
              Exit preview
            </button>
          ) : (
            <button className="profile" onClick={() => open("profile")}>
              <UserRound />
              {athlete ? "Athlete" : "Coach"}
              <ChevronDown size={15} />
            </button>
          )}
        </div>
      </header>
      <main>
        {!db && !preview && page !== 0 && (
          <div className="local">
            Local demo · Use fictional data only. Saves stay in this browser.
          </div>
        )}
        {page !== 0 && page !== 18 && page !== 19 && page !== 21 && page !== 8 && (
          <div className="section">
            <button aria-label="Back" onClick={() => go(athlete ? 8 : 0)}>
              <ArrowLeft />
            </button>
            <h2>{title}</h2>
            {plan && !athlete && page !== 6 && (
              <button onClick={() => go(6)}>Resume session</button>
            )}
          </div>
        )}
        {athlete && page >= 8 && page <= 12 && (
          <Athlete
            live={!!db}
            preview={!!preview}
            previewTarget={preview?.id}
            saved={(profile) => store({ ...data, profile })}
            page={page}
            go={go}
            data={data}
            notify={notify}
            launch={(a, i) => {
              if (a.body.sessions[i]?.turf) {
                go(8);
                notify("Open this Turf workout from Today.");
                return;
              }
              active(a.id);
              edit(a.body);
              select(i);
            }}
          />
        )}
        {page === 16 && athlete && (
          <Assessment {...{ data, store, preview, go, notify }} />
        )}
        {page === 15 && (
          <Corner
            edit={edit}
            {...{ athlete, preview, people, data, store, notify }}
          />
        )}
        {page === 21 && <Turf athlete={athlete} people={people} onBuilder={()=>go(19)} target={preview?.id||null} preview={!!preview} />}
        {page === 19 && !athlete && <GritBuilder people={people} notify={notify} go={go} onSingle={assessmentSingle} context={builderContext} extendedSetup={{blocks:()=>open('blocks'),speed:()=>open('speed'),p,set:configure,extend:base,submit:(manual)=>run(()=>edit(build(p,true,base,manual)))}} singleSetup={{blocks:()=>open("blocks"),speed:()=>open("speed"),p,set:configure,submit:(manual)=>run(()=>edit(build(p,false,null,manual)))}}/>}
        {page === 22 && <AssessmentHub go={go} people={people} athlete={athlete} preview={!!preview} onAthleteAdded={person=>store(current=>({...current,people:[...(current.people||[]),person]}))}/>}
        {page === 18 && !athlete && <Gym openPrograms={()=>go(19)} openHub={()=>go(0)} {...{people,data,notify}}/>}
        {page === 14 &&
          !preview &&
          (athlete ? <Ratings /> : <Live {...{ people, data, notify }} />)}
        {page === 13 && (
          <Metrics
            athlete={athlete}
            people={people}
            rows={data.metrics}
            ageBoard={data.ageBoard}
            store={store}
            notify={notify}
          />
        )}
        {page === 17 && !athlete && (
          <PerformanceCircuit {...{ people, data, store, notify }} />
        )}

        {page === 0 && (
          <Home
            go={go}
            data={data}
            people={people}
            workWith={(id = "") => {
              setPickerId(id);
              open("preview");
            }}
          />
        )}
        {[1, 2].includes(page) && (
          <Setup
            blocks={() => open("blocks")}
            speed={() => open("speed")}
            key={page}
            program={page === 2}
            extend={base}
            p={p}
            set={configure}
            submit={(manual) =>
              run(() => edit(build(p, page === 2, base, manual)))
            }
          />
        )}
        {page === 3 && (
          <>
            <p>
              {plan
                ? "Add to " +
                  plan.name +
                  " · " +
                  plan.sessions[index].day +
                  " · unavailable choices conflict with session limits."
                : "Choose + to create a session with this exercise."}
            </p>
            <Catalog
              used={plan?.sessions[index].items.map((x) => x.id)}
              p={plan?.sessions[index].p}
              onAdd={add}
            />
          </>
        )}
        {[4, 5].includes(page) && (
          <>
            {page === 4 && (
              <button className="hot" onClick={() => open("speed")}>
                Speed & plyos
              </button>
            )}
            {!saved.length && <p>No plans saved here yet.</p>}
            <Deck size={5} jump>
              {saved.map(({ body: a }) => (
                <button className="entry" key={a.id} onClick={() => edit(a)}>
                  <Bookmark />
                  {a.name} · {a.sessions.length} sessions <ArrowRight />
                </button>
              ))}
            </Deck>
            <button className="hot" onClick={() => go(19,{mode:page===4?"single":"program"})}>
              New {page === 4 ? "workout" : "program"}
            </button>
          </>
        )}
        {page === 6 && (
          <Editor
            preview={!!preview}
            key={plan.id + index}
            {...{ plan, set, index, select, athlete }}
            pick={(i) => {
              pick(i);
              open("pick");
            }}
            save={(a) => persist("plans", { id: a.id, body: a })}
            extend={() => {
              setBuilderContext({mode:"program",legacyProgram:true});
              route(19);
              open(null);
              window.scrollTo(0, 0);
              seed(plan.sessions[0]);
              configure({ ...plan.p, name: plan.name + " program" });
            }}
            assign={() => {
              schedule(today());
              open("assign");
            }}
            previous={
              data.reports.find(
                (r) =>
                  r.assignment === assignment &&
                  r.body.index === index &&
                  !r.body.short,
              )?.body
            }
            checkpoint={async (body) => {
              if (preview) return;
              store(
                await write("reports", {
                  id: crypto.randomUUID(),
                  assignment,
                  body,
                }),
              );
            }}
            report={(body) =>
              persist("reports", { id: crypto.randomUUID(), assignment, body })
            }
          />
        )}
        {page === 7 && (
          <>
            {!data.assignments.length && <p>No approved assignments yet.</p>}
            <Deck label="Assignment" jump>
              {data.assignments.map((a) => (
                <section key={a.id}>
                  <h3>{a.body.name}</h3>
                  <p>{display(a.athlete)}</p>
                  {athlete &&
                    (data.reports.some(
                      (r) =>
                        r.assignment === a.id &&
                        r.body.ready === "Pain or injury",
                    ) ? (
                      <p>Paused for coach review. Wait for a new assignment.</p>
                    ) : (
                      <button
                        onClick={() => {
                          active(a.id);
                          edit(a.body);
                        }}
                      >
                        View training
                      </button>
                    ))}
                  <Deck label="Report" jump>
                    {data.reports
                      .filter((r) => r.assignment === a.id)
                      .map(({ id, body: r }) => (
                        <div key={id}>
                          Session {Number(r.index) + 1} · {String(r.ready)}{" "}
                          {r.short ? " · Short home session" : ""} ·{" "}
                          {a.body.sessions[r.index] &&
                            locationOf(a.body.sessions[r.index])}{" "}
                          · {String(r.feedback || "")}{" "}
                          <Deck label="Responses" size={4} jump>
                            {Object.entries(r.done || {}).map(([k, v]) => (
                              <p key={k}>
                                {String(
                                  r.names?.[k] ||
                                    byId[
                                      (r.short
                                        ? homeOption(
                                            a.body.sessions[r.index].items,
                                            a.body.sessions[r.index].p,
                                          )
                                        : a.body.sessions[r.index]?.items)?.[k]
                                        ?.id
                                    ]?.name ||
                                    "#" + (+k + 1),
                                ) +
                                  " " +
                                  String(v)}
                              </p>
                            ))}
                          </Deck>
                        </div>
                      ))}
                  </Deck>
                </section>
              ))}
            </Deck>
          </>
        )}
        {page === 0 && (
          <footer>
            {!db && "Local demo · fictional data only"}{" "}
            {!db && !athlete && <a href="./prototype.html">Legacy saves</a>}
            {plan && page === 0 && !athlete && (
              <button onClick={() => go(6)}>Resume {plan.name}</button>
            )}
          </footer>
        )}
      </main>
      {popup && (
        <Modal close={() => open(null)}>
          {popup === "blocks" && !athlete && (
            <Blocks p={p} setProfile={configure} edit={edit} />
          )}
          {popup === "challenge" && !athlete && <CoachChallenge />}
          {popup === "speed" && !athlete && <SpeedShelf edit={edit} />}
          {popup === "preview" && !athlete && (
            <Picker
              people={people}
              initialId={pickerId}
              build={(person, profile = {}, action = "workout") => {
                const sport = sports.includes(profile?.sport)
                  ? profile.sport
                  : initial.sport;
                configure({
                  ...initial,
                  name: person.name,
                  sport,
                  role: roles[sport].split(" ").includes(profile?.role)
                    ? profile.role
                    : roles[sport].split(" ")[0],
                  experience: levels.includes(profile?.experience)
                    ? profile.experience
                    : initial.experience,
                  goal: goals.includes(profile?.goal)
                    ? profile.goal
                    : initial.goal,
                });
                selectAthlete(person.id);
                seed(null);
                open(action === "blocks" ? "blocks" : null);
                setBuilderContext({mode:action === "program" ? "program" : "single",athleteId:person.id});
                route(19);
                window.scrollTo(0, 0);
              }}
              start={(v) => {
                open(null);
                showView(v);
                window.scrollTo(0, 0);
              }}
            />
          )}
          {popup === "nav" && (
            <div className="menu">
              {links.map(link)}
              {!athlete && <><button onClick={() => open("roster")}>Athletes / Roster</button>{[18, 3, 4, 5].map(link)}</>}
              {athlete && [9, 11, 12, 7].map(link)}
              {link(15)}
            </div>
          )}
          {popup === "profile" && (
            <div className="menu">
              <h2>{athlete ? "Athlete" : "Coach"}</h2>
              {link(15)}
              {!athlete && (
                <button
                  onClick={() => {
                    setPickerId("");
                    open("preview");
                  }}
                >
                  Work with athlete
                </button>
              )}
              {!athlete && link(17)}
              {!athlete && (
                <button onClick={() => open("challenge")}>
                  Team challenge
                </button>
              )}
              {!athlete && (
                <button onClick={() => open("speed")}>Speed & plyos</button>
              )}
              {link(7)}
              {link(13)}
              {!preview && link(14)}
              {!db && (
                <>
                  <a href="./?coach">Coach sign in</a>
                  <a href="./?family">Family PIN</a>
                </>
              )}
              {db && !family && (
                <button onClick={() => open("roster")}>Family links</button>
              )}
              {!db ? (
                <button
                  onClick={() => {
                    toggle(!mode);
                    set(null);
                    history.replaceState(
                      null,
                      "",
                      mode ? "./?demo" : "./?demo&athlete",
                    );
                    go(mode ? 18 : 8);
                  }}
                >
                  Switch to {mode ? "coach" : "athlete"} demo
                </button>
              ) : (
                <button
                  onClick={async () => {
                    await signOut();
                  }}
                >
                  Sign out
                </button>
              )}
            </div>
          )}
          {popup === "pick" && (
            <>
              <h2>{swap >= 0 ? "Swap" : "Add"} exercise</h2>
              <Catalog
                used={plan.sessions[index].items.map((x) => x.id)}
                onAdd={add}
                swap={plan.sessions[index].items[swap]?.id}
                p={plan.sessions[index].p}
              />
            </>
          )}
          {popup === "roster" && db && !family && (
            <Roster people={people} refresh={async () => store(await load())} />
          )}
          {popup === "assign" && (
            <>
              <h2>Approve & assign</h2>
              <p>
                Confirm readiness, technique and coach review. All plan notes
                are shared. Later edits require reassignment.
              </p>
              {selectedAthlete && (
                <p>Selected athlete: {display(selectedAthlete)}</p>
              )}
              <label>
                {plan.program ? "Start on or after" : "Workout date"}
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => schedule(e.target.value)}
                />
              </label>
              {!selectedAthlete && (
                <TeamAssignment
                  {...{ plan, startDate, people, store, notify }}
                />
              )}
              {!people.length && "No athletes linked."}
              <Deck label="Roster" size={4} jump>
                {people
                  .filter(
                    ({ id }) => !selectedAthlete || id === selectedAthlete,
                  )
                  .map(({ id, name, review }) => (
                    <button
                      key={id}
                      disabled={!startDate}
                      onClick={() =>
                        (!db ||
                          confirm(
                            "Confirm assignment and all notes for " +
                              name +
                              "?",
                          )) &&
                        persist("assignments", {
                          id: crypto.randomUUID(),
                          athlete: id,
                          body: { ...plan, startDate },
                        })
                      }
                    >
                      Approve for {name} {review && " · " + review}
                    </button>
                  ))}
              </Deck>
            </>
          )}
        </Modal>
      )}
      {toast}
    </>
  );
}
function Entry() {
  const [workspace, setWorkspace] = useState("");
  if (workspace) return <App restoredCoach={workspace === "coach"} />;
  return <FamilyAccount onCoach={() => setWorkspace("coach")} onPaired={() => setWorkspace("athlete")} />;
}
createRoot(document.getElementById("root")).render(
  <Recovery>
    <PasswordRecoveryGate>
    {new URLSearchParams(location.search).has("tv") ||
    new URLSearchParams(location.search).has("demoTV") ? (
      <TV />
    ) : (
      (accountMode || family) ? <Entry /> : <App />
    )}
    </PasswordRecoveryGate>
  </Recovery>,
);

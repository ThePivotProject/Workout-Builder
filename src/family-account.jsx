import React, { useEffect, useState } from "react";
import { db, checked, startPairedSession, restorePairedSession, family, invite } from "./auth";
import { Login } from "./access";
import { ForgotPassword } from "./password-recovery";
import { householdAction } from "./focus-data";
import { FocusToday } from "./focus-ui";
import { BlueprintHome } from "./blueprint";
import { AssessmentHub } from "./assessment-hub";
import { Metrics } from "./metrics";
import { Turf } from "./turf";
import { blueprint } from "./auth";
export function FamilyAccount({ onCoach, onPaired }) {
  const [session, setSession] = useState(null),
    [view,setView] = useState("home"),
    [metricRows,setMetricRows] = useState([]),
    [ready, loaded] = useState(false),
    [routing, setRouting] = useState(false),
    [pinMode, setPinMode] = useState(family),
    [forgot, setForgot] = useState(false),
    [checkingPaired, setCheckingPaired] = useState(true),
    [children, setChildren] = useState([]),
    [child, pick] = useState(""),
    [email, address] = useState(""),
    [password, secret] = useState(""),
    [code, setCode] = useState(
      () => sessionStorage.getItem("grit-pending-code") || "",
    ),
    [message, say] = useState(""),
    [mode, choose] = useState("Sign in"),
    [busy, wait] = useState(false);
  useEffect(() => {
    if (!db) {
      loaded(true);
      return;
    }
    const { data } = db.auth.onAuthStateChange((_, s) => {
      setSession(s);
      loaded(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    if (session || invite) {
      setCheckingPaired(false);
    } else {
      restorePairedSession().then((restored) => {
        if (active && restored) onPaired();
      }).catch((error) => {
        if (active) say(error.message);
      }).finally(() => {
        if (active) setCheckingPaired(false);
      });
    }
    return () => { active = false; };
  }, [ready, !!session]);
  async function claim() {
    const rows = await householdAction("claim", { code });
    if (rows.error) throw Error(rows.error);
    sessionStorage.removeItem("grit-pending-code");
    setCode("");
    setChildren(rows);
    pick(rows.at(-1)?.id || "");
  }
  const uid = session?.user.id;
  useEffect(() => {
    let alive = true;
    setChildren([]);
    pick("");
    if (uid)
      (async () => {
        setRouting(true);
        const coach = await db.rpc("grit_coach", { op: "load" });
        if (!coach.error && coach.data) {
          if (alive) onCoach();
          return null;
        }
        if (coach.error && !/Verified coach access required/.test(coach.error.message))
          throw coach.error;
        const pending = sessionStorage.getItem("grit-pending-code");
        if (pending) {
          const linked = await householdAction("claim", { code: pending });
          if (alive) {
            sessionStorage.removeItem("grit-pending-code");
            if (linked.error) say(linked.error);
            else setCode("");
          }
        }
        return householdAction("children");
      })()
        .then((rows) => {
          if (alive && rows) {
            setChildren(rows);
            pick(rows[0]?.id || "");
          }
        })
        .catch((e) => alive && say(e.message))
        .finally(() => { if (alive) setRouting(false); });
    return () => {
      alive = false;
    };
  }, [uid]);
  useEffect(()=>{let active=true;if(!child)return;blueprint('load',child).then(d=>{if(active)setMetricRows(d.metrics||[])}).catch(()=>{if(active)setMetricRows([])});return()=>{active=false}},[child,view]);
  async function act(fn) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  async function login() {
    const redirect = new URL("?account", location.href).href;
    if (code.trim()) sessionStorage.setItem("grit-pending-code", code.trim());
    if (mode === "Email link") {
      checked(
        await db.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirect },
        }),
      );
      say("Open the sign-in link in this browser.");
    } else if (mode === "Create account") {
      checked(
        await db.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirect },
        }),
      );
      say("Check your email to confirm your account.");
    } else checked(await db.auth.signInWithPassword({ email, password }));
  }
  if (forgot && !session) return <main className="focus-shell"><img width="120" src="./grit.webp" alt="The GRIT"/><ForgotPassword onBack={() => setForgot(false)} /></main>;
  return (
    <main className={session && child ? "focus-shell athlete-workspace" : "focus-shell"}>
      <img width="120" src="./grit.webp" alt="The GRIT" />
      <h1>{session ? "Your training" : "Sign in to The GRIT"}</h1>
      {!db ? (
        <p>Private services unavailable.</p>
      ) : !ready || checkingPaired ? (
        <p>Checking your session…</p>
      ) : !session && pinMode ? (
        <>
          <Login embedded pinMode unlockPin={startPairedSession} start={onPaired} />
          {family ? <a href="?account">Use email sign in</a> :
            <button type="button" onClick={() => setPinMode(false)}>Use email sign in</button>}
        </>
      ) : !session ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(login);
          }}
        >
          <div className="focus-actions">
            {["Sign in", "Create account", "Email link"].map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={mode === m}
                onClick={() => choose(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => address(e.target.value)}
            />
          </label>
          {mode !== "Email link" && (
            <label>
              Password
              <input
                type="password"
                autoComplete={
                  mode === "Create account"
                    ? "new-password"
                    : "current-password"
                }
                required
                value={password}
                onChange={(e) => secret(e.target.value)}
              />
            </label>
          )}
          {mode !== "Sign in" && (
            <label>
              Team join code
              <input
                autoCapitalize="characters"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </label>
          )}
          <button disabled={busy} className="hot">
            {mode === "Email link" ? "Send sign-in link" : mode}
          </button>
          {mode === "Sign in" && <button type="button" onClick={() => setForgot(true)}>Forgot password?</button>}
        </form>
      ) : routing ? (
        <p>Opening your workspace…</p>
      ) : (
        <>
          {children.length > 0 && (
            <label>
              Active athlete
              <select value={child} onChange={(e) => pick(e.target.value)}>
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {child && <><nav className="focus-actions" aria-label="Athlete navigation"><button onClick={()=>setView('home')} aria-current={view==='home'?'page':undefined}>Today</button><button onClick={()=>setView('assessments')} aria-current={view==='assessments'?'page':undefined}>Metrics &amp; Turf</button></nav>{view==='home'&&<><BlueprintHome key={uid + child} target={child} profile={{name: children.find(c => c.id === child)?.name}} go={n=>setView(n===13?'metrics':'home')}/><FocusToday key={uid + child} target={child}/></>}{view==='assessments'&&<AssessmentHub key={child} athlete athleteTarget={child} go={n=>setView(n===21?'turf':'metrics')}/>}{view==='turf'&&<><button onClick={()=>setView('assessments')}>← Assessments &amp; Turf</button><Turf athlete target={child}/></>}{view==='metrics'&&<><button onClick={()=>setView('assessments')}>← Assessments &amp; Turf</button><Metrics athlete people={children} rows={metricRows} notify={say}/></>}</>}
          <details key={children.length} open={!children.length || undefined}>
            <summary>Link an athlete</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act(claim);
              }}
            >
              <label>
                Team join code
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>
              <button disabled={busy}>Join team</button>
            </form>
          </details>
          <button
            onClick={() =>
              act(async () => {
                checked(await db.auth.signOut());
                setChildren([]);
                pick("");
                secret("");
              })
            }
          >
            Sign out
          </button>
        </>
      )}
      <p role="status">{message}</p>
      {!session && !pinMode && <button type="button" onClick={() => setPinMode(true)}>Use paired-device PIN</button>}
    </main>
  );
}

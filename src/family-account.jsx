import React, { useEffect, useState } from "react";
import { db, checked } from "./auth";
import { householdAction } from "./focus-data";
import { FocusToday } from "./focus-ui";
export function FamilyAccount() {
  const [session, setSession] = useState(null),
    [ready, loaded] = useState(false),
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
          if (alive) {
            setChildren(rows);
            pick(rows[0]?.id || "");
          }
        })
        .catch((e) => alive && say(e.message));
    return () => {
      alive = false;
    };
  }, [uid]);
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
  return (
    <main className="focus-shell">
      <img width="120" src="./grit.webp" alt="The GRIT" />
      <h1>Athlete &amp; family</h1>
      {!db ? (
        <p>Private services unavailable.</p>
      ) : !ready ? (
        <p>Checking your session…</p>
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
        </form>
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
          {child && <FocusToday key={uid + child} target={child} />}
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
      {!session && <a href="?family">Use paired-device PIN</a>}
    </main>
  );
}

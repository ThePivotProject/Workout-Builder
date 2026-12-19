import React, { useEffect, useState } from "react";
import { db, checked } from "./auth";

const storageKey = "grit-password-recovery";
const genericMessage = "If an account exists for that email, a reset link has been sent. Open it in this same browser and device.";

export function ForgotPassword({ onBack }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      // Use the same account callback already configured for email sign-in.
      const redirectTo = new URL("./?account", location.href).href;
      checked(await db.auth.resetPasswordForEmail(email.trim(), { redirectTo }));
      sessionStorage.setItem(storageKey, "pending");
      setMessage(genericMessage);
    } catch (error) {
      setMessage(error.message || "Could not send the reset link. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return <section><h2>Reset your password</h2><p>Enter your account email to receive a reset link.</p>
    <form onSubmit={submit}><label>Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <button className="hot" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form>
    <p role="status">{message}</p><button type="button" onClick={onBack}>Back to sign in</button></section>;
}

// Delay account routing for recovery callbacks, so the reset session is not
// mistaken for an ordinary sign-in. Supabase verifies and exchanges the code.
export function PasswordRecoveryGate({ children }) {
  const params = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  const pending = sessionStorage.getItem(storageKey) === "pending";
  const initial = db && (params.has("code") || (pending && (params.has("error") || hash.has("error"))) || sessionStorage.getItem(storageKey) === "active" || hash.get("type") === "recovery");
  const [state, setState] = useState(initial ? "checking" : "normal");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        sessionStorage.setItem(storageKey, "active");
        setState("active");
      } else if (event === "INITIAL_SESSION" && sessionStorage.getItem(storageKey) === "active") {
        setState(session ? "active" : "invalid");
      }
    });
    const timeout = initial ? setTimeout(() => {
      if (alive) setState(current => current === "checking" ? (pending || hash.get("type") === "recovery" ? "invalid" : "normal") : current);
    }, 5000) : null;
    return () => { alive = false; clearTimeout(timeout); data.subscription.unsubscribe(); };
  }, []);
  async function submit(event) {
    event.preventDefault();
    if (password !== repeat) { setMessage("Passwords do not match."); return; }
    setBusy(true); setMessage("");
    try {
      checked(await db.auth.updateUser({ password }));
      // Do not keep a recovery session signed in on a shared device.
      const result = await db.auth.signOut({ scope: "local" });
      sessionStorage.removeItem(storageKey);
      setPassword(""); setRepeat("");
      history.replaceState(null, "", new URL("./?account", location.href).href);
      setMessage(result.error ? "Password updated. Please close this browser and sign in again." : "Password updated. You can now sign in with your new password.");
      setState("done");
    } catch (error) { setMessage(error.message || "Password could not be updated. Request a new reset link."); }
    finally { setBusy(false); }
  }
  if (state === "normal") return children;
  return <main className="focus-shell"><img width="120" src="./grit.webp" alt="The GRIT" />
    {state === "checking" && <p>Checking your reset link…</p>}
    {state === "invalid" && <><h1>Reset link unavailable</h1><p>This link may be expired, already used, or opened in a different browser. Request another link and open it in the same browser and device.</p><a href="./?account" onClick={() => sessionStorage.removeItem(storageKey)}>Back to sign in</a></>}
    {state === "active" && <><h1>Choose a new password</h1><form onSubmit={submit}>
      <label>New password<input type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={12} required value={repeat} onChange={e=>setRepeat(e.target.value)} /></label>
      <p>Use at least 12 characters.</p><button className="hot" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button></form></>}
    <p role="status">{message}</p>{state === "done" && <a href="./?account">Return to sign in</a>}
  </main>;
}

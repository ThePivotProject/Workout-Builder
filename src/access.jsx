import React, { useState } from "react";
import { db, coach, family, invite, identity, unlock, checked } from "./auth";
import { Deck } from "./deck";
import { ForgotPassword } from "./password-recovery";
export function Login({ start, pinMode = family, embedded = false, unlockPin = unlock }) {
  const [register, toggle] = useState(false),
    [forgot, setForgot] = useState(false),
    [pairing, setPairing] = useState(false),
    [busy, wait] = useState(false),
    [message, say] = useState("");
  async function submit(e) {
    e.preventDefault();
    const f = new FormData(e.target),
      email = f.get("email"),
      password = f.get("password");
    wait(true);
    say("");
    try {
      if ((register || invite || pairing) && password !== f.get("repeat"))
        throw Error("Entries must match.");
      if (register) {
        checked(await db.auth.signUp({ email, password }));
        say(
          "Check your inbox to confirm the email, then return here to sign in.",
        );
        toggle(false);
      } else {
        let invitation = invite;
        if (pinMode && pairing && !invite) {
          const entered = String(f.get("invitation") || "").trim();
          try {
            invitation = new URLSearchParams(
              new URL(entered).hash.slice(1),
            ).get("invite");
          } catch {
            invitation = entered;
          }
          if (!/^[0-9a-f]{64}$/.test(invitation || ""))
            throw Error("Enter the private invitation link from your coach.");
        }
        await start(
          await (pinMode
            ? unlockPin(password, invitation)
            : identity(email, password)),
        );
      }
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }
  if (forgot && !pinMode) return <div className="focus-shell"><ForgotPassword onBack={() => setForgot(false)} /></div>;
  return (
    <div className={embedded ? "" : "focus-shell"}>
      <section>
        {!embedded && <img src="./grit.webp" alt="The GRIT" width="130" />}
        <h3>
          {pinMode
            ? invite || pairing
              ? "Family setup"
              : "Family access"
            : register
              ? "Activate coach account"
              : "Coach sign in"}
        </h3>
        {pinMode && !embedded && <a href="?account">Sign in with email or team join code</a>}
        {!db ? (
          <p>Private services are unavailable.</p>
        ) : (
          <form onSubmit={submit}>
            {pinMode ? (
              <p>
                {invite || pairing
                  ? "For the verified parent or guardian only. Use a private device. Setting a PIN replaces the previous device."
                  : "Use the same browser and device you paired. Ask your coach for a replacement link if needed."}
              </p>
            ) : (
              <label>
                Coach email
                <input
                  required
                  type="email"
                  autoComplete="email"
                  name="email"
                />
              </label>
            )}
            {pinMode && pairing && !invite && (
              <label>
                Private invitation link
                <input
                  name="invitation"
                  type="text"
                  required
                  autoComplete="off"
                />
              </label>
            )}
            <label>
              {pinMode ? "Six-digit PIN" : "Password"}
              <input
                name="password"
                required
                type="password"
                minLength={pinMode ? 6 : 12}
                pattern={pinMode ? "[0-9]{6}" : undefined}
                inputMode={pinMode ? "numeric" : undefined}
                autoComplete={
                  pinMode
                    ? "off"
                    : register
                      ? "new-password"
                      : "current-password"
                }
              />
            </label>
            {(register || invite || pairing) && (
              <label>
                Confirm {pinMode ? "PIN" : "password"}
                <input
                  required
                  name="repeat"
                  type="password"
                  inputMode={pinMode ? "numeric" : undefined}
                  autoComplete={pinMode ? "off" : "new-password"}
                />
              </label>
            )}
            {(invite || pairing) && (
              <label>
                <input
                  style={{ display: "inline", width: 20, minHeight: 18 }}
                  type="checkbox"
                  required
                />{" "}
                I am the intended guardian and agree to access this training
                plan.
              </label>
            )}
            <button disabled={busy} className="hot">
              {busy
                ? "Please wait…"
                : register
                  ? "Send confirmation"
                  : invite || pairing
                    ? "Set PIN"
                    : "Sign in"}
            </button>
            {!pinMode && !register && <button type="button" onClick={() => setForgot(true)}>Forgot password?</button>}
            {!pinMode && (
              <p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggle(!register)}
                >
                  {register
                    ? "Back to sign in"
                    : "First visit · Create account"}
                </button>
              </p>
            )}
            {pinMode && !invite && (
              <p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPairing(!pairing)}
                >
                  {pairing
                    ? "Back to sign in"
                    : "Pair this device with an invitation"}
                </button>
              </p>
            )}
            <p role="status">{message}</p>
          </form>
        )}
        {!embedded && <a href="./">Choose another sign-in</a>}
      </section>
    </div>
  );
}
export function Roster({ people, refresh }) {
  const [link, set] = useState(null),
    [message, say] = useState(""),
    [query, search] = useState(""),
    [busy, wait] = useState(false);
  async function act(op, p) {
    if (
      !confirm(
        op === "invite"
          ? "Confirm the name and guardian for " +
              p.name +
              ". Replace any pending link?"
          : "Revoke all links and device access for " + p.name + "?",
      )
    )
      return;
    set(null);
    say("");
    wait(true);
    try {
      const result = await coach(op, p.id);
      if (op === "invite")
        set({
          name: p.name,
          url: new URL("./?family#invite=" + result, location.href).href,
        });
      else say("Access revoked.");
      await refresh();
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h2>Family links</h2>
      {link ? (
        <>
          <h3>{link.name}</h3>
          <p>
            One use · expires in 48 hours. Text only to the verified guardian.
            You cannot retrieve this link after closing.
          </p>
          <input
            aria-label="Private invitation"
            value={link.url}
            readOnly
            onFocus={(e) => e.target.select()}
          />
          <div className="row">
            <button
              className="hot"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link.url);
                  say("Copied");
                } catch {
                  say("Select and copy the link above.");
                }
              }}
            >
              Copy link
            </button>
            {navigator.share && (
              <button
                onClick={() =>
                  navigator
                    .share({
                      title: "Private invitation to The GRIT",
                      url: link.url,
                    })
                    .catch(() => {})
                }
              >
                Share
              </button>
            )}
            <button
              onClick={() => {
                set(null);
                say("");
              }}
            >
              Done
            </button>
          </div>
        </>
      ) : (
        <>
          <input
            aria-label="Search roster"
            placeholder="Find athlete"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <Deck label="Roster" jump size={2} key={query}>
            {people
              .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
              .map((p) => (
                <section key={p.id}>
                  <strong>{p.name}</strong>
                  <p>
                    {p.review} · {p.linked ? "Paired" : "Unpaired"}{" "}
                    {p.pending ? "· Pending" : ""}
                  </p>
                  <div className="row">
                    <button disabled={busy} onClick={() => act("invite", p)}>
                      Create link
                    </button>
                    {(p.linked || p.pending) && (
                      <button disabled={busy} onClick={() => act("revoke", p)}>
                        Revoke
                      </button>
                    )}
                  </div>
                </section>
              ))}
          </Deck>
        </>
      )}
      <p role="status">{message}</p>
    </>
  );
}

import {Picker} from "./Picker"
import React, { useEffect, useState } from "react";
import { L, go } from "./main";
import { auth } from "./session";

export function Security({ unlock = null }: any) {
  const [loading, H] = useState(true),
    [busy, B] = useState(false),
    [session, S] = useState(null),
    [factors, F] = useState([]),
    [elevated, A] = useState(false),
    [pending, P] = useState(null),
    [code, C] = useState(""),
    [notice, N] = useState(""),
    [devices, D] = useState(null),
    [confirm, Q] = useState(""),
    [choice, T] = useState("");
  const api = auth?.auth;
  const verified = factors.filter(
    (f) => f.status === "verified" && f.factor_type === "totp",
  );
  const locked = !!verified.length && !elevated;
  async function run(task) {
    if (busy) return;
    B(true);
    N("");
    try {
      await task();
    } catch (e) {
      N(
        e?.status === 429
          ? "Too many attempts. Wait before trying again."
          : e?.code === "mfa_challenge_expired" ||
              e?.code === "mfa_verification_failed"
            ? "Use the newest six digits in your authenticator and check your device clock."
            : "Couldn’t finish this security request. Check your connection and retry.",
      );
    } finally {
      B(false);
      H(false);
    }
  }
  const check = async (p) => {
    const { data, error } = await p;
    if (error) throw error;
    return data;
  };
  async function load() {
    const { session } = await check(api.getSession());
    S(session);
    D(null);
    if (!session) return;
    const { user } = await check(api.getUser());
    const { currentLevel } = await check(
      api.mfa.getAuthenticatorAssuranceLevel(),
    );
    F(user.factors || []);
    A(currentLevel === "aal2");
    if (
      !unlock &&
      (!(user.factors || []).some((f) => f.status === "verified") ||
        currentLevel === "aal2")
    ) {
      try {
        D(await check(auth.rpc("my_studio_sessions")));
      } catch {
        D(null);
      }
    }
  }
  useEffect(() => {
    if (api) run(load);
    else H(false);
  }, []);
  const action = (key, title, fn) => (
    <button
      className="ink"
      disabled={busy}
      onClick={() =>
        confirm === key
          ? run(async () => {
              Q("");
              await fn();
            })
          : Q(key)
      }
    >
      {confirm === key ? "Tap again to confirm" : title}
    </button>
  );
  const id = pending?.id || choice || verified[0]?.id;
  return (
    <main className="wrap portal">
      <small>DoubleG Studio</small>
      <h2>{locked ? "Verify sign-in" : "Account security"}</h2>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {loading ? (
        <p>Checking security settings…</p>
      ) : !session ? (
        <L c="btn primary" to="/login">
          Sign in
        </L>
      ) : (
        <>
          <article>
            <h3>Authenticator app</h3>
            {locked || pending ? (
              <>
                {pending ? (
                  <>
                    <p>
                      Scan this QR code in your authenticator or enter the setup
                      key manually. Keep it private.
                    </p>
                    <img
                      width="200"
                      style={{ maxWidth: "100%", background: "white" }}
                      alt="Authenticator QR code"
                      src={pending.totp.qr_code}
                    />
                    <details>
                      <summary>Setup key</summary>
                      <code>{pending.totp.secret}</code>
                    </details>
                  </>
                ) : (
                  <p>Enter your current authenticator code to continue.</p>
                )}
                {!pending && verified.length > 1 && (
                  <label>
                    Authenticator
                    <Picker value={id} onChange={(e) => T(e.target.value)}>
                      {verified.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.friendly_name || f.id.slice(0, 8)}
                        </option>
                      ))}
                    </Picker>
                  </label>
                )}
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!/^\d{6}$/.test(code)) return N("Enter all 6 digits.");
                    run(async () => {
                      await check(
                        api.mfa.challengeAndVerify({ factorId: id, code }),
                      );
                      C("");
                      P(null);
                      if (unlock) {
                        unlock();
                        return;
                      }
                      await load();
                      N("Authenticator verified.");
                    });
                  }}
                >
                  <label>
                    6-digit code
                    <input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={code}
                      onChange={(e) => C(e.target.value.trim())}
                    />
                  </label>
                  <button className="btn primary" disabled={busy}>
                    Verify
                  </button>
                </form>
                {pending && (
                  <button
                    className="ink"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await check(api.mfa.unenroll({ factorId: id }));
                        P(null);
                        C("");
                        await load();
                      })
                    }
                  >
                    Cancel setup
                  </button>
                )}
              </>
            ) : unlock ? (
              <button className="btn" onClick={unlock}>
                Continue
              </button>
            ) : (
              <>
                <p>
                  {verified.length
                    ? "Two-factor authentication is on."
                    : "Protect your dashboard with a second sign-in step. Back up your authenticator before enabling it."}
                </p>
                {factors
                  .filter((f) => f.factor_type === "totp")
                  .map((f) => (
                    <div className="entry" key={f.id}>
                      {f.friendly_name || "Authenticator"} · {f.status}
                      {action(f.id, "Remove", async () => {
                        await check(api.mfa.unenroll({ factorId: f.id }));
                        await check(api.refreshSession());
                        await load();
                        N("Authenticator removed.");
                      })}
                    </div>
                  ))}
                {!verified.length && (
                  <button
                    className="btn primary"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        P(
                          await check(
                            api.mfa.enroll({
                              factorType: "totp",
                              issuer: "DoubleG Studio",
                              friendlyName: "DoubleG " + Date.now(),
                            }),
                          ),
                        );
                      })
                    }
                  >
                    Set up authenticator
                  </button>
                )}
              </>
            )}
          </article>
          {!locked && !unlock && !pending && (
            <article>
              <h3>Signed-in devices</h3>
              <p>{session.user.email} · Current browser</p>
              {devices?.length ? (
                devices.map((row, i) => (
                  <div key={i} className="entry">
                    {row.here ? "This session" : "Other session"} · {row.device}{" "}
                    · {new Date(row.started).toLocaleString()}
                  </div>
                ))
              ) : (
                <p>
                  Device history is unavailable. You can still sign out other
                  devices.
                </p>
              )}
              <p>
                Signing out other devices prevents future refreshes. Existing
                access tokens may work until they expire.
              </p>
              {action("others", "Sign out all other devices", async () => {
                await check(api.signOut({ scope: "others" }));
                await load();
                N("Other sessions signed out.");
              })}
            </article>
          )}
          <div className="row">
            {!unlock && (
              <L c="ink" to="/account">
                My account
              </L>
            )}
            {action("local", "Sign out here", async () => {
              await check(api.signOut({ scope: "local" }));
              go("/");
            })}
          </div>
        </>
      )}
    </main>
  );
}

import { Dashboard, Playtest, Challenges, Inbox } from "./Dashboard";
import { Security } from "./Security";
import { validate, FormIssue, authIssue } from "./authFields.mjs";
import { InlineForm } from "./InlineForm";
import "./auth.css";
import { requestCode, verifyCode, changePassword } from "./emailCode.mjs";
import { Game } from "./Game";
import { Hub, Manage, Ticket, Request } from "./Hub";
import React, { useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { ArrowUpRight, RefreshCw, Eye, EyeOff } from "lucide-react";
import { crew, Discord, go, L, Page } from "./main";
import "./portal.css";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const auth =
  url && key
    ? createClient(url, key, {
        global: {
          fetch: (input, init) =>
            fetch(input, {
              ...init,
              signal: init?.signal ?? AbortSignal.timeout?.(25000),
            }),
        },
        auth: {
          flowType: "pkce",
          detectSessionInUrl: false,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;
const back = location.origin + "/account";
const usd = (n) => "$" + (n / 1e6).toFixed(4);
function Field({
  name,
  label,
  values,
  update,
  blur,
  error,
  hint = "",
  matched = false,
  autoComplete,
  busy,
}) {
  const [visible, show] = useState(false);
  const secret = name === "password" || name === "repeat";
  const token = name === "token";
  const id = "auth-" + name;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-control">
        <input
          id={id}
          name={name}
          type={
            secret && !visible
              ? "password"
              : name === "email"
                ? "email"
                : "text"
          }
          required
          readOnly={busy}
          value={values[name]}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          inputMode={token ? "numeric" : undefined}
          className={token ? "otp8" : secret ? "password-input" : undefined}
          placeholder={token ? "000000" : undefined}
          autoFocus={token}
          aria-invalid={!!error}
          aria-describedby={id + "-help"}
          onChange={(e) => update(name, e.target.value)}
          onBlur={() => blur(name)}
        />
        {secret && (
          <button
            type="button"
            className="auth-eye"
            aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      <span
        id={id + "-help"}
        aria-live="polite"
        className={error ? "form-error" : matched ? "auth-match" : "auth-hint"}
      >
        {error || (matched ? "Passwords match." : hint)}
      </span>
    </div>
  );
}
const initial = { email: "", password: "", repeat: "", token: "" };
function Login({ path, user }) {
  const register = path === "/register",
    recovery = path === "/forgot-password" || path === "/reset-password";
  const [stage, S] = useState("start"),
    [busy, W] = useState(false),
    [seconds, T] = useState(0);
  const [values, setValues] = useState(initial),
    [seen, touch] = useState({}),
    [problem, report] = useState(null),
    [notice, notify] = useState("");
  const [stepUp, needCode] = useState(false);
  const verified = useRef(null),
    signupId = useRef(null),
    form = useRef<HTMLFormElement>(null);
  const mode =
    stage !== "start"
      ? stage
      : register
        ? "register"
        : recovery
          ? "recover"
          : "login";
  const errors = validate(mode, values);
  const email = values.email;
  const api = auth?.auth;
  const link = user && stage === "start" && !recovery;
  useEffect(() => {
    if (seconds > 0) {
      const t = setTimeout(() => T(seconds - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [seconds]);
  function advance(next, address = email) {
    S(next);
    setValues({ ...initial, email: address });
    touch({});
    report(null);
    notify("");
  }
  function update(name, value) {
    setValues((v) => ({
      ...v,
      [name]: name === "token" ? value.replace(/\s/g, "") : value,
    }));
    report(null);
    notify("");
  }
  function field(name, label, autoComplete, hint = "") {
    const live =
      (name === "repeat" && values.repeat) ||
      (name === "password" && mode !== "login" && values.password);
    const error =
      problem?.field === name
        ? problem.message
        : seen[name] || live
          ? errors[name]
          : undefined;
    return (
      <Field
        {...{ name, label, autoComplete, values, update, busy, error, hint }}
        blur={(key) => touch((old) => ({ ...old, [key]: true }))}
        matched={name === "repeat" && !errors.repeat && !errors.password}
      />
    );
  }
  function focus(key) {
    const target = form.current?.elements.namedItem(key);
    if (target instanceof HTMLElement) target.focus();
  }
  async function run(fn, action = mode) {
    if (busy || !api) return;
    W(true);
    report(null);
    notify("");
    try {
      await fn();
    } catch (err) {
      const issue = authIssue(err, action);
      if (issue.field && !form.current?.elements.namedItem(issue.field))
        report(new FormIssue(issue.message));
      else report(issue);
      if (issue.field) focus(issue.field);
    } finally {
      W(false);
    }
  }
  function oauth() {
    run(async () => {
      try {
        localStorage.setItem("doubleg-storage-test", "1");
        localStorage.removeItem("doubleg-storage-test");
        sessionStorage.setItem("doubleg-discord-start", String(Date.now()));
      } catch {
        throw new FormIssue(
          "Allow site storage in this browser to sign in with Discord.",
        );
      }
      try {
        const opts = { provider: "discord", options: { redirectTo: back } };
        const { error } = await (user
          ? api.linkIdentity(opts)
          : api.signInWithOAuth(opts));
        if (error) throw error;
      } catch (err) {
        try {
          sessionStorage.removeItem("doubleg-discord-start");
        } catch {}
        throw err;
      }
    }, "discord");
  }
  function submit(e) {
    e.preventDefault();
    if (busy) return;
    // Read the actual fields too, including autofill from password managers.
    const current = {
      ...values,
      ...Object.fromEntries(new FormData(e.currentTarget)),
    };
    const { password, repeat, token } = current;
    const address = current.email.trim().toLowerCase();
    setValues(current);
    const invalid = validate(mode, current);
    const first = Object.keys(invalid)[0];
    if (first) {
      report(null);
      touch(invalid);
      focus(first);
      return;
    }
    run(async () => {
      if (stage === "code") {
        verified.current = await verifyCode(
          api,
          recovery,
          address,
          token,
          signupId.current,
        );
        if (recovery) {
          const {
            data: { session },
          } = await api.getSession();
          if (session?.user.factors?.some((f) => f.status === "verified"))
            needCode(true);
          advance("new");
        } else go("/account");
      } else if (stage === "new") {
        await changePassword(api, verified.current, password, repeat);
        verified.current = null;
        advance("done");
      } else if (recovery || register) {
        signupId.current = await requestCode(api, recovery, address, password);
        T(60);
        advance("code", address);
      } else {
        const { error, data } = await api.signInWithPassword({
          email: address,
          password,
        });
        if (error) throw error;
        if (!data?.session)
          throw new FormIssue("Sign-in did not finish. Please try again.");
        go("/account");
      }
    });
  }
  if (stepUp) return <Security unlock={() => needCode(false)} />;
  return (
    <main className="login">
      <section className="panel">
        <small>DoubleG Studio</small>
        {stage === "start" &&
          !busy &&
          !problem &&
          !email &&
          history.state?.authNotice && (
            <p role="alert" className="notice">
              {history.state.authNotice}
            </p>
          )}
        <h2>
          {stage === "code"
            ? "Check your email"
            : stage === "new"
              ? "New password"
              : stage === "done"
                ? "Password updated"
                : link
                  ? "Link Discord"
                  : register
                    ? "Join the crew"
                    : recovery
                      ? "Reset password"
                      : "Sign in"}
        </h2>
        {!auth ? (
          <>
            <p>This preview uses sample data.</p>
            <L c="btn primary" to="/dashboard">
              Explore dashboard
            </L>
          </>
        ) : stage === "done" ? (
          <L c="btn primary" to="/account">
            Continue to my account
          </L>
        ) : (
          <>
            {stage === "start" && !recovery && (
              <button disabled={busy} className="btn primary" onClick={oauth}>
                {link ? "Link Discord" : "Continue with Discord"}
                <ArrowUpRight />
              </button>
            )}
            {!link && (
              <form
                noValidate
                ref={form}
                key={stage}
                onSubmit={submit}
                aria-busy={busy}
              >
                {stage === "code" ? (
                  <>
                    <p>
                      {recovery ? (
                        <>
                          If <strong>{email}</strong> is registered, check your
                          inbox for a six-digit recovery code. New here?{" "}
                          <L c="ink" to="/register">
                            Register instead
                          </L>
                          .
                        </>
                      ) : (
                        <>
                          Enter the six-digit registration code sent to{" "}
                          <strong>{email}</strong>.
                        </>
                      )}{" "}
                      Check your spam folder too.
                    </p>
                    {field("token", "Verification code", "one-time-code")}
                  </>
                ) : (
                  <>
                    {stage === "start" && field("email", "Email", "email")}
                    {(!recovery || stage === "new") &&
                      field(
                        "password",
                        stage === "new" ? "New password" : "Password",
                        mode === "login" ? "current-password" : "new-password",
                        mode === "login" ? "" : "Use at least 8 characters.",
                      )}
                    {(register || stage === "new") &&
                      field(
                        "repeat",
                        register ? "Confirm password" : "Confirm new password",
                        "new-password",
                      )}
                  </>
                )}
                {problem && !problem.field && (
                  <div role="alert" className="form-error auth-error">
                    {problem.message}
                  </div>
                )}
                {notice && <div role="status">{notice}</div>}
                <button disabled={busy} className="btn primary">
                  {busy
                    ? "Please wait…"
                    : stage === "new"
                      ? "Save password"
                      : stage === "code"
                        ? recovery
                          ? "Verify recovery code"
                          : "Verify and register"
                        : register
                          ? "Send registration code"
                          : recovery
                            ? "Send recovery code"
                            : "Sign in with email"}
                </button>
                {stage === "new" && (
                  <button
                    className="ink"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      verified.current = null;
                      advance("start");
                    }}
                  >
                    Start recovery again
                  </button>
                )}
                {stage === "code" ? (
                  <div className="row">
                    <button
                      type="button"
                      className="ink"
                      disabled={busy || seconds > 0}
                      onClick={() =>
                        run(async () => {
                          await requestCode(
                            api,
                            recovery,
                            email,
                            undefined,
                            true,
                          );
                          T(60);
                          update("token", "");
                          touch({});
                          notify("Use the newest code if you receive one.");
                        }, "resend")
                      }
                    >
                      Resend code {seconds > 0 ? "(" + seconds + "s)" : ""}
                    </button>
                    <button
                      className="ink"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        advance("start");
                      }}
                    >
                      Change email
                    </button>
                  </div>
                ) : (
                  stage === "start" && (
                    <div className="row">
                      <L
                        c="ink"
                        to={register || recovery ? "/login" : "/register"}
                      >
                        {register || recovery ? "Sign in" : "Register"}
                      </L>
                      {!recovery && (
                        <L c="ink" to="/forgot-password">
                          Forgot password?
                        </L>
                      )}
                    </div>
                  )
                )}
              </form>
            )}
          </>
        )}
        {link && problem && (
          <p role="alert" className="form-error">
            {problem.message}
          </p>
        )}
        <p>
          <L c="ink" to="/privacy">
            How we use your data
          </L>
        </p>
      </section>
    </main>
  );
}
function demo() {
  return {
    guild: "preview",
    server: "DoubleG Studio",
    members: 124,
    uid: "sample",
    name: "Demo founder",
    founder: true,
    moderator: true,
    support: true,
    level: 2,
    xp: 109,
    start: 100,
    target: 223,
    rank: "Intern",
    badges: [],
    tickets: [{ id: 8, kind: "bug", stage: "open" }],
    ideas: [
      { state: "pending", body: "A shopping cart that follows loud noises" },
    ],
    polls: [
      {
        n: 1,
        summary: "A shopping cart that follows loud noises",
        ups: 12,
        downs: 1,
      },
    ],
    leaders: [{ name: "Demo founder", xp: 109, level: 2 }],
    settings: {
      xp: "1",
      weekly: "0",
      limit: "2",
      cooldown: "60",
      idle: "48",
      mode: "observe",
    },
    models: ["Light", "Standard", "Advanced"],
    pins: {},
    engine: "openai",
    configured: true,
    cap: 95000000,
    period: [1, null, 100000000, 0],
    usage: [
      {
        role: "nova",
        model: "Advanced",
        status: "ok",
        calls: 12,
        inputs: 12300,
        outputs: 7800,
        amount: 2840000,
      },
    ],
    daily: [1, 4, 3, 2, 5, 6, 3, 7, 6, 4].map((n, i) => ({
      day: "Day " + (i + 1),
      calls: n,
      amount: n * 60000,
    })),
    queue: [
      { id: 8, kind: "bug", stage: "open" },
      { id: 7, kind: "general", stage: "waiting" },
    ],
    cases: [
      {
        id: 1,
        action: "Warning",
        target: "Example employee",
        status: "Reviewed",
      },
    ],
    approvals: [
      {
        id: 1,
        kind: "Playtest announcement",
        body: "Invite testers to the supermarket floor.",
      },
    ],
    tasks: [
      {
        id: 1,
        kind: "enemy",
        body: "A shopping cart that follows loud noises",
      },
    ],
    audit: [],
  };
}
function List({ title, items, render }) {
  return (
    <article>
      <h3>{title}</h3>
      {items?.length ? (
        items.map((x, i) => (
          <div key={i} className="entry">
            {render(x, i)}
          </div>
        ))
      ) : (
        <p>Nothing here yet.</p>
      )}
    </article>
  );
}
function SettingsPanel({ data: d, send, bot }) {
  let keys =
    bot === "Yuki"
      ? ["xp", "weekly", "limit", "cooldown", "idle"]
      : bot === "Isla"
        ? ["mode"]
        : [];
  let k = bot.toLowerCase();
  return (
    <article>
      <img className="avatar" src={"/" + bot + ".webp"} />
      <h3>
        {bot} · {crew.find((c) => c[0] === bot)[1]}
      </h3>
      <p>{crew.find((c) => c[0] === bot)[2]}</p>
      {keys.map((key) => (
        <InlineForm
          key={key}
          className="entry"
          onSubmit={(e) => {
            e.preventDefault();
            send({
              action: "setting",
              key,
              value: new FormData(e.currentTarget).get("setting"),
            });
          }}
        >
          <label>
            {
              {
                xp: "Chat XP",
                weekly: "Weekly voting",
                limit: "Open tickets per user (1–5)",
                cooldown: "Ticket cooldown in seconds (15–3600)",
                idle: "Idle reminder in hours (12–720)",
                mode: "Auto moderation",
              }[key]
            }
            {key === "mode" ? (
              <select name="setting" defaultValue={d.settings[key]}>
                <option>off</option>
                <option>observe</option>
                <option>enforce</option>
              </select>
            ) : ["xp", "weekly"].includes(key) ? (
              <select name="setting" defaultValue={d.settings[key]}>
                <option value="1">Enabled</option>
                <option value="0">Disabled</option>
              </select>
            ) : (
              <input
                type="number"
                required
                name="setting"
                min={{ limit: 1, cooldown: 15, idle: 12 }[key]}
                max={{ limit: 5, cooldown: 3600, idle: 720 }[key]}
                defaultValue={d.settings[key]}
              />
            )}
          </label>
          <button className="btn">Save</button>
        </InlineForm>
      ))}
      {bot !== "Isla" && (
        <>
          <p>
            Auto selects a model by task. A pinned model can increase costs.
            Special workflows may override this choice.
          </p>
          <label>
            Model
            <select
              value={d.pins[k] || "auto"}
              onChange={(e) =>
                send({ action: "model", key: k, value: e.target.value })
              }
            >
              {["auto", ...d.models].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        </>
      )}
      {bot === "Isla" && (
        <p>
          Observe logs detections. Enforce may remove messages, warn and time
          out members.
        </p>
      )}
    </article>
  );
}
export function Portal({ path }) {
  const isAuthPage = [
    "/register",
    "/login",
    "/forgot-password",
    "/reset-password",
  ].includes(path);
  let [user, U] = useState<any>(null),
    [d, D] = useState<any>(null),
    [msg, N] = useState(""),
    [busy, W] = useState(false),
    [loading, H] = useState(!!auth),
    [bot, B] = useState("Yuki");
  const active = useRef(null);
  const [verify, setVerify] = useState(false),
    [query, search] = useState(""),
    [filter, setFilter] = useState("");
  let [servers, setServers] = useState([]),
    [serverIndex, selectServer] = useState(() => {
      try {
        return Number(sessionStorage.getItem("studio-index")) || 0;
      } catch {
        return 0;
      }
    });
  const chooser =
    servers.length > 1 || serverIndex !== 0 ? (
      <label>
        Server
        <select
          disabled={busy}
          value={serverIndex}
          onChange={(e) => {
            let i = Number(e.target.value);
            try {
              sessionStorage.setItem("studio-index", String(i));
            } catch {}
            selectServer(i);
            D(null);
            H(true);
            send({}, i);
          }}
        >
          {(servers.length ? servers : ["DoubleG Studio"]).map((s, i) => (
            <option value={i} key={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
    ) : null;
  // Only update readouts. Never replace the form or discard local edits.
  useEffect(() => {
    if (
      !auth ||
      !d?.guild ||
      busy ||
      !["/dashboard", "/hub", "/contracts"].includes(path)
    )
      return;
    const controller = new AbortController();
    const timer = setInterval(async () => {
      if (document.hidden || document.querySelector(".playing")) return;
      try {
        const {
          data: { session },
        } = await auth.auth.getSession();
        if (!session || controller.signal.aborted) return;
        const res = await fetch("/.netlify/functions/studio", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + session.access_token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ serverIndex, guild: d.guild, clockIn: false }),
          signal: controller.signal,
        });
        if (controller.signal.aborted || active.current !== session.user.id)
          return;
        if ([401, 403].includes(res.status)) {
          D(null);
          N("Access changed. Reload to check your pass.");
          return;
        }
        if (!res.ok) return;
        const info = await res.json();
        if (controller.signal.aborted || info.guild !== d.guild) return;
        D((old) =>
          !old || old.guild !== d.guild
            ? old
            : {
                ...old,
                beats: info.beats,
                serverTime: info.serverTime,
                usage9: info.usage9,
                arc:
                  old.arc && info.arc
                    ? {
                        ...old.arc,
                        raid: info.arc.raid,
                        balance: info.arc.balance,
                        races: info.arc.races,
                        personal: info.arc.personal,
                      }
                    : old.arc,
              },
        );
      } catch {}
    }, 60000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [d?.guild, busy, path, serverIndex, user?.id]);
  async function send(body: any = {}, index = serverIndex) {
    if (busy) return;
    if (!auth) {
      N("Sample data only. Changes require the live Discord connection.");
      return;
    }
    if (
      ["setting", "model", "budget", "approval", "review"].includes(
        body.action,
      ) &&
      !confirm(
        "Apply " +
          body.action +
          " change to " +
          d.server +
          "? " +
          (body.key || body.id) +
          " → " +
          String(body.value),
      )
    )
      return;
    W(true);
    N("");
    try {
      let {
        data: { session },
      } = await auth.auth.getSession();
      if (!session) throw new FormIssue("Sign in again to continue.");
      let res = await fetch("/.netlify/functions/studio", {
        method: "POST",
        signal: AbortSignal.timeout?.(22000),
        headers: {
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...body,
          serverIndex: index,
          guild: d?.guild,
          clockIn: !body.action && ["/account", "/hub"].includes(path),
        }),
      });
      const info = await res.json().catch(() => null);
      if (active.current !== session.user.id) return;
      if (Array.isArray(info?.servers)) setServers(info.servers);
      if (res.status === 403 && info?.mfa) {
        D(null);
        setVerify(true);
        return;
      }
      if (res.status === 401)
        throw new FormIssue("Your session expired. Sign in again.");
      if (res.status === 429)
        throw new FormIssue("Too many requests. Wait a minute and try again.");
      if (
        !info ||
        typeof info !== "object" ||
        Array.isArray(info) ||
        res.status >= 500
      )
        throw new FormIssue(
          "The studio didn’t respond as expected. Refresh before retrying a change.",
        );
      if (!res.ok)
        throw new FormIssue(
          typeof info.error === "string" && info.error.length <= 240
            ? info.error
            : "The studio couldn’t complete your request. Check the details and try again.",
        );
      D(info);
      if (index !== serverIndex)
        go(path.startsWith("/dashboard") ? "/dashboard" : "/account");
      if (body.action)
        N(
          body.action === "bot9"
            ? "Saved. Worker settings apply on the next cycle."
            : body.action === "retry9"
              ? "Role sync queued."
              : body.action === "apply9"
                ? "Application submitted. Look for a decision in your inbox."
                : body.action === "open"
                  ? "Private ticket opened. Follow the ticket link to continue in Discord."
                  : body.action === "comment"
                    ? "Comment awaiting founder review."
                    : body.action === "moderate"
                      ? "Queued for founder approval."
                      : body.action === "clock"
                        ? "Available rewards collected."
                        : ["launch", "finish", "next", "bank"].includes(
                              body.action,
                            )
                          ? ""
                          : body.action === "pitch"
                            ? "Idea sent to Yuki."
                            : "Saved. Discord and the website share this change.",
        );
      return info;
    } catch (e) {
      N(
        e instanceof FormIssue
          ? e.message
          : e?.name === "TimeoutError"
            ? "The studio took too long to respond. Refresh before retrying."
            : "Couldn’t reach the studio. Check your connection and refresh before retrying.",
      );
      if (!body.action) D(null);
    } finally {
      W(false);
      H(false);
    }
  }
  useEffect(() => {
    if (!auth) {
      if (!url) D(demo());
      else N("Missing Supabase key.");
      return;
    }
    let prev = "";
    let {
      data: { subscription },
    } = auth.auth.onAuthStateChange((event, s) => {
      active.current = s?.user.id;
      U(s?.user);
      if (isAuthPage) return;
      if (s && prev !== s.user.id) {
        D(null);
        H(true);
        prev = s.user.id;
        setTimeout(() => {
          if (active.current === s.user.id) send();
        }, 0);
      } else if (!s) {
        D(null);
        setVerify(false);
        H(false);
        prev = "";
      }
    });
    return () => {
      active.current = null;
      subscription.unsubscribe();
    };
  }, []);
  if (verify)
    return (
      <Security
        unlock={() => {
          setVerify(false);
          H(true);
          send();
        }}
      />
    );
  if (isAuthPage) return <Login path={path} user={user} />;
  let community = path === "/community",
    admin = path.startsWith("/admin"),
    dash = path.startsWith("/dashboard"),
    board = path === "/leaderboard";
  const game = ["/workshop", "/contracts"].includes(path);
  if (
    !game &&
    ![
      "/hub",
      "/ideas",
      "/inbox",
      "/playtest",
      "/challenges",
      "/admin/settings",
    ].includes(path) &&
    !community &&
    !admin &&
    !dash &&
    !board &&
    !path.startsWith("/account")
  )
    return (
      <Page title="Floor not found" label="404">
        <L c="btn" to="/">
          Return to the lobby
        </L>
      </Page>
    );
  if (loading)
    return (
      <Page label="DoubleG" title="Checking your pass…">
        <p>Loading your employee record.</p>
      </Page>
    );
  if (game)
    return (
      <Game
        d={d}
        send={send}
        busy={busy}
        msg={msg}
        work={path === "/workshop"}
      />
    );
  const signout = (
    <button
      className="ink"
      onClick={async () => {
        try {
          const result = await auth?.auth.signOut();
          if (result?.error) throw result.error;
          go("/");
        } catch {
          N("Couldn’t sign out. Check your connection and try again.");
        }
      }}
    >
      Sign out
    </button>
  );
  const notes = msg && (
    <p role="status" className="notice">
      {msg}
    </p>
  );
  const pitch = (
    <>
      <p>
        What should come out of the lift next? Pitch one idea in 250 characters.
        Leave out links and personal details.
      </p>
      {user && d ? (
        <InlineForm
          onSubmit={(e) => {
            e.preventDefault();
            let f = new FormData(e.currentTarget);
            send({ action: "pitch", kind: f.get("kind"), body: f.get("body") });
          }}
        >
          <label>
            Category
            <select name="kind">
              {[
                "idea",
                "enemy",
                "location",
                "modifier",
                "objective",
                "bug",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Your idea
            <textarea
              name="body"
              maxLength={250}
              required
              placeholder="A runaway shopping cart that follows footsteps…"
            />
          </label>
          <button disabled={busy} className="btn primary">
            Send to Yuki
          </button>
        </InlineForm>
      ) : (
        <div className="row">
          <L c="btn primary" to="/login">
            {user ? "Link Discord" : "Sign in to contribute"}
          </L>
          <Discord />
        </div>
      )}
    </>
  );
  if (!d)
    return (
      <Page
        label="DoubleG Studio"
        title={
          community
            ? "Pitch an idea"
            : user
              ? "Connect Discord"
              : "Employee portal"
        }
      >
        {chooser}
        {user && (
          <L c="ink" to="/security">
            Account security →
          </L>
        )}
        {notes}
        {community ? (
          pitch
        ) : (
          <>
            <p>
              Sign in and link your Discord membership to see your level, ideas
              and tickets.
            </p>
            <div className="row">
              <L to="/login" c="btn primary">
                {user ? "Link Discord" : "Sign in"}
              </L>
              <Discord />
            </div>
          </>
        )}
        {user && (
          <div className="row">
            <button onClick={() => send()} className="ink">
              Refresh
            </button>
            {signout}
          </div>
        )}
      </Page>
    );
  const base = "/dashboard/" + d.guild;
  const ticket = (x) => (
    <>
      <b>
        #{x.id} · {x.kind}
      </b>{" "}
      {x.stage} <Ticket x={x} send={send} staff={dash} />
      {x.channel && (
        <a
          className="ink"
          href={"https://discord.com/channels/" + d.guild + "/" + x.channel}
        >
          Open in Discord
        </a>
      )}
    </>
  );
  let page = path.split("/").pop();
  const canEdit = Object.keys(d.botConfig || {}).length > 0;
  const staff = d.support || d.moderator || d.founder;
  const sections = [
    ["/inbox", "Inbox"],
    ["/playtest", "Playtests"],
    ["/challenges", "Challenges"],
  ];
  const title = sections.find(([p]) => p === path)?.[1];
  const matches = (x) =>
    Object.values(x)
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const finder = (
    <label>
      Search
      <input
        type="search"
        value={query}
        onChange={(e) => search(e.target.value)}
        placeholder="Enter a keyword or ID"
      />
    </label>
  );
  return (
    <main className="wrap portal">
      <div className="row">
        <small>
          {d.server} · {d.name}
        </small>
        {!auth && <b className="notice">Preview · Sample data</b>}
        <button
          onClick={() => send()}
          disabled={busy}
          aria-label="Refresh"
          className="ink"
        >
          <RefreshCw size={18} />
        </button>
        {chooser}
        {user && signout}
      </div>
      <h2>
        {title ||
          (path === "/hub"
            ? "Employee hub"
            : path === "/ideas"
              ? "Idea tracker"
              : community
                ? "Pitch an idea"
                : board
                  ? "Leaderboard"
                  : admin
                    ? "Control centre"
                    : dash
                      ? "Server dashboard"
                      : "Employee pass")}
      </h2>
      <div className="tabs">
        {[
          ["/account", "My pass"],
          ...(staff ? [["/dashboard", "Dashboard"]] : []),
          ["/security", "Security"],
          ...(d.v9
            ? [
                ["/inbox", "Inbox" + (d.inbox.some((x) => !x[3]) ? " •" : "")],
                ...sections.slice(1),
              ]
            : []),
          ["/hub", "Rewards"],
          ["/workshop", "Workshop"],
          ["/ideas", "Ideas"],
          ["/community", "Community"],
          ["/leaderboard", "Rankings"],
          ...(staff
            ? [
                [base + "/overview", "Overview"],
                [base + "/tickets", "Tickets"],
              ]
            : []),
          ...(d.moderator ? [[base + "/moderation", "Moderation"]] : []),
          ...(canEdit || d.founder ? [[base + "/bots", "Bot settings"]] : []),
          ...(d.founder
            ? [
                ["/admin", "AI usage"],
                ["/admin/settings", "Studio controls"],
                ["/admin/approvals", "Approvals"],
                ["/admin/history", "Audit log"],
              ]
            : []),
        ].map(([p, t]) => (
          <L key={p} c={p === path ? "chosen" : ""} to={p}>
            {t}
          </L>
        ))}
      </div>
      {notes}
      {busy && <p>Syncing with Yuki…</p>}
      {title && !d.v9 ? (
        <p>
          Waiting for the V9 Railway deployment. Refresh after Yuki reconnects.
        </p>
      ) : path === "/inbox" ? (
        <Inbox {...{ d, send, busy }} />
      ) : path === "/playtest" ? (
        <Playtest {...{ d, send, busy }} />
      ) : path === "/challenges" ? (
        <Challenges a={d.arc} />
      ) : path === "/hub" ? (
        <Hub a={d.arc} send={send} index={serverIndex} />
      ) : path === "/ideas" ? (
        <>
          <p>
            Only ideas approved for public discussion appear here. Comments are
            reviewed before publication.
          </p>
          {!d.road?.length && (
            <L to="/community" c="ink">
              No published ideas yet. Pitch one ↗
            </L>
          )}
          {finder}
          <label>
            Stage
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All stages</option>
              {Array.from(new Set((d.road || []).map((x) => x.stage))).map(
                (t: string) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
          {d.road
            ?.filter((x) => matches(x) && (!filter || x.stage === filter))
            .map((r) => (
              <article key={r.n}>
                <small>
                  #{r.n} · {r.stage}
                </small>
                <h3>{r.summary}</h3>
                {d.discussion
                  .filter((c) => c.n === r.n)
                  .map((c) => (
                    <p key={c.id}>{c.body}</p>
                  ))}
                <InlineForm
                  onSubmit={(e) => {
                    e.preventDefault();
                    send({
                      action: "comment",
                      id: r.n,
                      body: new FormData(e.currentTarget).get("body"),
                    });
                  }}
                >
                  <input
                    name="body"
                    required
                    minLength={2}
                    maxLength={200}
                    placeholder="Suggest a change"
                  />
                  <button className="btn">Submit comment</button>
                </InlineForm>
              </article>
            ))}
        </>
      ) : community ? (
        <div className="cols">
          <article>{pitch}</article>
          <List
            title="Community votes"
            items={d.polls}
            render={(x) => (
              <>
                <b>{x.summary}</b>
                <div className="row">
                  {[true, false].map((a) => (
                    <button
                      className="ink"
                      key={String(a)}
                      onClick={() =>
                        send({ action: "vote", id: x.n, value: a })
                      }
                    >
                      {a ? "Support " + x.ups : "Oppose " + x.downs}
                    </button>
                  ))}
                </div>
              </>
            )}
          />
        </div>
      ) : board ? (
        <List
          title="Top employees"
          items={d.leaders}
          render={(x, i) => (
            <>
              <strong>
                #{i + 1} {x.name}
              </strong>{" "}
              Level {x.level} · {x.xp} XP
            </>
          )}
        />
      ) : (admin && !d.founder) || (dash && !staff) ? (
        <p>
          You don’t have access to these tools. Ask a founder to check your
          Discord role.
        </p>
      ) : admin ? (
        page === "settings" ? (
          <Manage d={d} send={send} key={JSON.stringify(d.config8)} />
        ) : page === "approvals" ? (
          <List
            title="Awaiting founder decision"
            items={d.approvals}
            render={(x) => (
              <>
                <b>
                  #{x.id} · {x.kind}
                </b>
                <pre>{x.body}</pre>
                <div className="row">
                  {[true, false].map((a) => (
                    <button
                      key={String(a)}
                      className="btn"
                      onClick={() =>
                        send({ action: "approval", id: x.id, value: a })
                      }
                    >
                      {a ? "Approve" : "Deny"}
                    </button>
                  ))}
                </div>
              </>
            )}
          />
        ) : page === "history" ? (
          <List
            title="Website changes · 30 days"
            items={d.audit}
            render={(x) => (
              <>
                {new Date(x.at * 1000).toLocaleString()} · {x.who} · {x.action}
              </>
            )}
          />
        ) : (
          <>
            <div className="cols">
              <article>
                <small>Budget period</small>
                <h3>
                  {usd(d.usage.reduce((s, x) => s + x.amount, 0))} /{" "}
                  {usd(d.cap)}
                </h3>
                <p>
                  {d.engine === "openai"
                    ? d.configured
                      ? "OpenAI"
                      : "No API key"
                    : "Ledger inactive"}{" "}
                  · Estimated usage including reservations, with 5% of the grant
                  held back. Check your provider for final charges.
                </p>
                {d.period?.[1] && d.period[1] * 1000 < Date.now() ? (
                  <p>Budget expired.</p>
                ) : d.period && d.engine === "openai" ? (
                  <button
                    className="btn"
                    onClick={() =>
                      send({
                        action: "budget",
                        id: d.period[0],
                        value: !d.period[3],
                      })
                    }
                  >
                    {d.period[3] ? "Resume" : "Pause"} AI budget
                  </button>
                ) : (
                  <p>Start a budget with /budget_start in Discord.</p>
                )}
              </article>
              <article>
                <small>Activity · 30 days</small>
                <div className="chart">
                  {d.daily.map((x) => (
                    <button
                      key={x.day}
                      title={x.day + " · " + usd(x.amount)}
                      onClick={() =>
                        N(x.day + " · " + x.calls + " calls · " + usd(x.amount))
                      }
                      style={{
                        height:
                          Math.max(
                            5,
                            (x.amount /
                              Math.max(1, ...d.daily.map((y) => y.amount))) *
                              100,
                          ) + "%",
                      }}
                    />
                  ))}
                  {!d.daily.length && "No calls recorded."}
                </div>
              </article>
            </div>
            <List
              title="Usage by employee"
              items={d.usage}
              render={(x) => (
                <>
                  <b>
                    {x.role} · {x.model}
                  </b>
                  {x.calls} calls · {x.inputs || 0} in / {x.outputs || 0} out ·{" "}
                  {x.status} · {usd(x.amount)}
                </>
              )}
            />
          </>
        )
      ) : dash ? (
        path.split("/")[2] && path.split("/")[2] !== d.guild ? (
          <L c="btn" to={base + "/overview"}>
            Manage {d.server}
          </L>
        ) : (page === "dashboard" || page === "bots") && canEdit ? (
          <Dashboard {...{ d, busy, send }} />
        ) : page === "bots" && d.founder ? (
          <>
            <div className="tabs">
              {crew.map(([n]) => (
                <button
                  key={n}
                  className={n === bot ? "chosen" : ""}
                  onClick={() => B(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <SettingsPanel
              key={bot + JSON.stringify(d.settings)}
              data={d}
              bot={bot}
              send={send}
            />
          </>
        ) : page === "moderation" && d.moderator ? (
          <>
            <Request send={send} mod />
            {finder}
            <List
              title="Recent moderation cases"
              items={d.cases.filter(matches)}
              render={(x) => (
                <>
                  #{x.id} · {x.action} · {x.target} · {x.status}
                </>
              )}
            />
          </>
        ) : page === "tickets" ? (
          <>
            {finder}
            <List
              title="Staff queue"
              items={d.queue.filter(matches)}
              render={ticket}
            />
          </>
        ) : (
          <>
            <article>
              <small>Connected Discord server</small>
              <h3>{d.server}</h3>
              <p>
                {d.members} members · {d.queue?.length || 0} visible tickets ·{" "}
                {d.founder ? "Founder" : d.moderator ? "Moderator" : "Support"}
              </p>
              <Discord />
            </article>
            {d.founder && (
              <List
                title="Development inbox"
                items={d.tasks}
                render={(x) => (
                  <>
                    <b>
                      #{x.id} · {x.kind}
                    </b>
                    {x.body}
                    <div className="row">
                      {["accepted", "declined"].map((value) => (
                        <button
                          className="ink"
                          key={value}
                          onClick={() =>
                            send({ action: "review", id: x.id, value })
                          }
                        >
                          {value === "accepted" ? "Accept" : "Decline"}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              />
            )}
          </>
        )
      ) : (
        <>
          {d.arc && (
            <article>
              <h3>
                {d.arc.balance} GG · Contractor level{" "}
                {1 + Math.floor((d.arc.stats.wins || 0) / 5)}
              </h3>
              <div className="row">
                <L c="btn primary" to="/hub">
                  Open locker
                </L>
                <button
                  className="btn"
                  onClick={() => send({ action: "clock" })}
                >
                  Clock in · Claim GG
                </button>
              </div>
            </article>
          )}
          <div className="panel pass">
            {d.avatar && <img className="avatar" src={d.avatar} />}
            <h3>
              {d.name} · {d.rank}
            </h3>
            Level {d.level} · {d.xp} XP
            <progress max={d.target - d.start} value={d.xp - d.start} />
            {d.target - d.xp} XP to level {d.level + 1}
            <p>{d.badges.map((b) => b.badge).join(" · ")}</p>
          </div>
          <div className="cols">
            <List
              title="My ideas"
              items={d.ideas}
              render={(x) => (
                <>
                  <b>{x.state}</b>
                  {x.body}
                </>
              )}
            />
            <Request send={send} />
            <List
              title="My support tickets"
              items={d.tickets}
              render={ticket}
            />
          </div>
        </>
      )}
    </main>
  );
}

import React, { useEffect, useState, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { crew, Discord, go, L, Page } from "./main";
import "./portal.css";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const auth =
  url && key
    ? createClient(url, key, {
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
function Login({ path, user }) {
  let [msg, set] = useState(""),
    [busy, wait] = useState(false);
  const register = path === "/register",
    reset = path === "/reset-password",
    forgot = path === "/forgot-password";
  async function run(f, success = "") {
    if (!auth) {
      set("Connect Supabase in Netlify to enable sign-in.");
      return;
    }
    wait(true);
    try {
      let { error, data } = await f();
      if (error) throw error;
      if (data?.session || (reset && !success)) go("/account");
      else set(success);
    } catch (e) {
      set(e.message);
    } finally {
      wait(false);
    }
  }
  const oauth = () => {
    try {
      const k = "doubleg-storage-test";
      localStorage.setItem(k, "1");
      localStorage.removeItem(k);
      sessionStorage.setItem("doubleg-discord-start", String(Date.now()));
    } catch {
      set("Allow site storage in this browser to sign in with Discord.");
      return;
    }
    return run(() =>
      user
        ? auth.auth.linkIdentity({
            provider: "discord",
            options: { redirectTo: back },
          })
        : auth.auth.signInWithOAuth({
            provider: "discord",
            options: { redirectTo: back },
          }),
    );
  };
  return (
    <main className="login">
      <section className="panel">
        <small>DoubleG Studio</small>
        {history.state?.authNotice && (
          <p role="alert" className="notice">
            {history.state.authNotice}
          </p>
        )}
        <h2>
          {user && !reset
            ? "Link Discord"
            : register
              ? "Join the crew"
              : forgot || reset
                ? "Reset password"
                : "Sign in"}
        </h2>
        {!auth ? (
          <>
            <p>
              This private preview uses sample data. Your Discord account stays
              separate.
            </p>
            <L c="btn primary" to="/dashboard">
              Explore dashboard
            </L>
          </>
        ) : (
          <>
            {!reset && !forgot && (
              <button disabled={busy} className="btn primary" onClick={oauth}>
                {user ? "Link Discord" : "Continue with Discord"}{" "}
                <ArrowUpRight />
              </button>
            )}
            {(!user || reset) && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  let f = new FormData(e.currentTarget),
                    email = String(f.get("email")),
                    password = String(f.get("password"));
                  if (reset) run(() => auth.auth.updateUser({ password }));
                  else if (forgot)
                    run(
                      () =>
                        auth.auth.resetPasswordForEmail(email, {
                          redirectTo: location.origin + "/reset-password",
                        }),
                      "Check your inbox for a reset link.",
                    );
                  else if (register)
                    run(
                      () =>
                        auth.auth.signUp({
                          email,
                          password,
                          options: { emailRedirectTo: back },
                        }),
                      "Check your inbox to verify your account.",
                    );
                  else
                    run(() =>
                      auth.auth.signInWithPassword({ email, password }),
                    );
                }}
              >
                {!reset && (
                  <label>
                    Email
                    <input
                      required
                      type="email"
                      name="email"
                      autoComplete="email"
                    />
                  </label>
                )}
                {!forgot && (
                  <label>
                    {reset ? "New password" : "Password"}
                    <input
                      required
                      minLength={8}
                      type="password"
                      name="password"
                      autoComplete={
                        register || reset ? "new-password" : "current-password"
                      }
                    />
                  </label>
                )}
                <button disabled={busy} className="btn">
                  {register
                    ? "Create account"
                    : forgot
                      ? "Email recovery link"
                      : reset
                        ? "Update password"
                        : "Sign in with email"}
                </button>
                <div className="row">
                  <L c="ink" to={register ? "/login" : "/register"}>
                    {register ? "Sign in" : "Register"}
                  </L>
                  <L c="ink" to="/forgot-password">
                    Forgot password?
                  </L>
                </div>
              </form>
            )}
          </>
        )}
        {msg && <p role="status">{msg}</p>}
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
        <form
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
                defaultValue={d.settings[key]}
              />
            )}
          </label>
          <button className="btn">Save</button>
        </form>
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
  let [user, U] = useState<any>(null),
    [d, D] = useState<any>(null),
    [msg, N] = useState(""),
    [busy, W] = useState(false),
    [loading, H] = useState(!!auth),
    [bot, B] = useState("Yuki");
  const active = useRef(null);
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
      if (!session) throw Error("Sign in to continue.");
      let res = await fetch("/.netlify/functions/studio", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + session.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...body, serverIndex: index, guild: d?.guild }),
      });
      let info = await res.json();
      if (active.current !== session.user.id) return;
      if (info.servers) setServers(info.servers);
      if (!res.ok) throw Error(info.error);
      D(info);
      if (index !== serverIndex) go("/account");
      if (body.action)
        N(
          body.action === "pitch"
            ? "Idea sent to Yuki."
            : "Saved. Discord and the website share this change.",
        );
    } catch (e) {
      N(e.message);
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
      if (s && prev !== s.user.id) {
        D(null);
        H(true);
        prev = s.user.id;
        setTimeout(() => {
          if (active.current === s.user.id) send();
        }, 0);
      } else if (!s) {
        D(null);
        H(false);
        prev = "";
      }
    });
    return () => {
      active.current = null;
      subscription.unsubscribe();
    };
  }, []);
  if (
    ["/register", "/login", "/forgot-password", "/reset-password"].includes(
      path,
    )
  )
    return <Login path={path} user={user} />;
  let community = path === "/community",
    admin = path.startsWith("/admin"),
    dash = path.startsWith("/dashboard"),
    board = path === "/leaderboard";
  if (!community && !admin && !dash && !board && !path.startsWith("/account"))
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
  const signout = (
    <button
      className="ink"
      onClick={async () => {
        await auth?.auth.signOut();
        go("/");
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
        <form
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
        </form>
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
      {x.stage}{" "}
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
        {community
          ? "Pitch an idea"
          : board
            ? "Leaderboard"
            : admin
              ? "Control centre"
              : dash
                ? "Server dashboard"
                : "Employee pass"}
      </h2>
      <div className="tabs">
        {[
          ["/account", "My pass"],
          ["/community", "Community"],
          ["/leaderboard", "Rankings"],
          ...(d.support || d.moderator
            ? [
                [base + "/overview", "Dashboard"],
                [base + "/tickets", "Tickets"],
              ]
            : []),
          ...(d.moderator ? [[base + "/moderation", "Moderation"]] : []),
          ...(d.founder
            ? [
                [base + "/bots", "Bot settings"],
                ["/admin", "AI usage"],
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
      {community ? (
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
      ) : (admin && !d.founder) || (dash && !d.support && !d.moderator) ? (
        <p>
          You don’t have access to these tools. Ask a founder to check your
          Discord role.
        </p>
      ) : admin ? (
        page === "approvals" ? (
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
          <List
            title="Recent moderation cases"
            items={d.cases}
            render={(x) => (
              <>
                #{x.id} · {x.action} · {x.target} · {x.status}
              </>
            )}
          />
        ) : page === "tickets" ? (
          <List title="Staff queue" items={d.queue} render={ticket} />
        ) : (
          <>
            <article>
              <small>Connected Discord server</small>
              <h3>{d.server}</h3>
              <p>
                {d.members} members · {d.queue.length} visible tickets ·{" "}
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

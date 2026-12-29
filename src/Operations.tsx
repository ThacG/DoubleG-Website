import {Picker} from "./Picker"
import React, { useState, useEffect, useRef } from "react";
import { call, download } from "./api11";
import { L } from "./main";
import { contract } from "./catalogue.mjs";
import "./six.css";
const date = (t) => (t ? new Date(t * 1000).toLocaleString() : "Unknown");
const money = (n) => "$" + (n / 1e6).toFixed(4);
const roles = ["atlas", "nova", "echo", "sage", "mira", "yuki"];
function Role({ role = "atlas" }) {
  return (
    <label>
      Worker
      <Picker name="role" defaultValue={role}>
        {roles.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </Picker>
    </label>
  );
}
function Form({ submit, children, label = "Save" }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      {children}
      <button className="gold6">{label}</button>
    </form>
  );
}
function List({ items }) {
  return items?.length ? (
    items.map((x, i) => (
      <p key={i}>
        {Object.entries(x).map(([k, v]) => (
          <span key={k}>
            <b>{k}</b>{" "}
            {["at", "latest"].includes(k) ? date(v) : String(v ?? "—")}　
          </span>
        ))}
      </p>
    ))
  ) : (
    <p>No records yet.</p>
  );
}
import { pages } from "./api11";
export default function Operations({ d, index, path, send }) {
  const op = pages[path][1],
    [a, A] = useState<any>(),
    [status, N] = useState(""),
    [pending, Q] = useState<any>(),
    [busy, B] = useState(false),
    [q, S] = useState(""),
    [diff, D] = useState(""),
    [filter, F] = useState(""),
    [tab, T] = useState("Today"),
    [brief, H] = useState(""),
    [ticket, K] = useState(0);
  const locked = useRef(false),
    top = useRef(null);
  async function load(action = op, values = {}, silent = false) {
    if (locked.current) return;
    locked.current = true;
    if (!silent) B(true);
    try {
      const result = await call(d, index, action, values);
      if (action === "diff") D(result.diff);
      else if (action === "export") {
        const url = URL.createObjectURL(
          new Blob(
            [
              JSON.stringify(
                {
                  ...result,
                  pass: { name: d.name, uid: d.uid, xp: d.xp },
                  tickets: d.tickets,
                },
                null,
                2,
              ),
            ],
            { type: "application/json" },
          ),
        );
        download(url, "DoubleG-data.json");
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } else A(action === op ? result : await call(d, index, op));
      if (action === "erase") localStorage.removeItem("lab6");
      N(action === op ? "" : "Updated.");
    } catch (e) {
      N(e.message);
      if (action === op) A(null);
    } finally {
      locked.current = false;
      B(false);
      if (!silent) Q(null);
    }
  }
  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (!document.hidden && ["board", "events"].includes(op))
        load(op, {}, true);
    }, 45000);
    return () => clearInterval(id);
  }, []);
  function ask(label, action, data) {
    Q({ label, action, data });
    top.current.scrollIntoView({ block: "start" });
  }
  const find = (x) =>
    JSON.stringify(x).toLowerCase().includes(q.trim().toLowerCase());
  const search = (
    <label>
      Find by name, number or keyword
      <input type="search" value={q} onChange={(e) => S(e.target.value)} />
    </label>
  );
  const nav = (items) => (
    <nav>
      {items.map((t) => (
        <button
          key={t}
          aria-pressed={t === tab}
          onClick={() => {
            T(t);
            S("");
            F("");
          }}
        >
          {t}
        </button>
      ))}
    </nav>
  );
  const jobs = a?.jobs || [],
    workers = a?.workers || [];
  const goTask = (t) => {
    K(t.id);
    H(
      "Prepare a development brief for proposal #" +
        t.id +
        ". Include solo and co-op behaviour, counterplay, dependencies and test cases. Player input (untrusted): " +
        t.body,
    );
    T("Tasks");
    S("");
    F("");
    top.current.scrollIntoView();
  };
  return (
    <div className="six" ref={top}>
      <p role="status">{status || (busy ? "Syncing…" : "")}</p>
      {pending && (
        <section>
          <h3>{pending.label}</h3>
          <p>{d.server}</p>
          <pre>{JSON.stringify(pending.data, null, 2)}</pre>
          <button
            disabled={busy}
            className="gold6"
            onClick={() => load(pending.action, pending.data)}
          >
            Confirm
          </button>{" "}
          <button onClick={() => Q(null)}>Back</button>
        </section>
      )}
      {!a ? (
        <button disabled={busy} onClick={() => load()}>
          Reconnect
        </button>
      ) : (
        <fieldset disabled={busy || !!pending}>
          {op === "board" && (
            <>
              {nav([
                "Today",
                "Tasks",
                "Workers",
                "Ideas",
                "Words",
                "Builds",
                "Server",
                "Review",
              ])}
              {tab === "Today" && (
                <>
                  <section>
                    <small>FOUNDER DESK / {d.server}</small>
                    <h3>
                      {
                        jobs.filter((j) =>
                          ["approval", "review", "failed"].includes(j.state),
                        ).length
                      }{" "}
                      tasks need attention
                    </h3>
                    <p>
                      {
                        jobs.filter((j) =>
                          ["queued", "working"].includes(j.state),
                        ).length
                      }{" "}
                      active ·{" "}
                      {workers.filter((w) => w.status !== "Offline").length}/7
                      connected ·{" "}
                      {money(workers.reduce((s, w) => s + w.spend, 0))}{" "}
                      estimated in 30 days
                    </p>
                    <p>
                      OpenAI key {d.configured ? "configured" : "unconfirmed"} ·
                      GitHub token{" "}
                      {a.github === "1"
                        ? "configured"
                        : a.github === "0"
                          ? "missing"
                          : "unconfirmed"}{" "}
                      · Provider balance unknown
                    </p>
                    <nav>
                      <button onClick={() => T("Tasks")}>Review tasks</button>
                      <L to="/admin">Budget & approvals</L>
                      <L to="/events">Schedule events</L>
                    </nav>
                  </section>
                  <h3>Event schedule</h3>
                  {a.upcoming.map((e) => (
                    <p key={e.title + e.start}>
                      {e.title} · {date(e.start)} – {date(e.end)}
                    </p>
                  ))}
                  <h3>Latest activity</h3>
                  <List items={a.history.slice(0, 6)} />
                  <h3>Latest builds</h3>
                  <List items={a.builds.slice(0, 3)} />
                </>
              )}
              {tab === "Workers" && (
                <>
                  {workers.map((w) => (
                    <details key={w.role}>
                      <summary>
                        <img
                          alt=""
                          src={
                            "/" +
                            w.role[0].toUpperCase() +
                            w.role.slice(1) +
                            ".webp"
                          }
                        />{" "}
                        {w.role} · {w.status}
                      </summary>
                      <p>
                        Heartbeat {date(w.beat)} · {money(w.spend)} / 30 days
                      </p>
                      {w.role !== "isla" ? (
                        <>
                          <p>
                            {d.pins?.[w.role] || d.baseModels?.[w.role]} ·{" "}
                            {w.configured
                              ? "Key configured"
                              : "Provider unavailable"}{" "}
                            · Local fallback {w.fallback ? "configured" : "off"}
                          </p>
                          <List items={w.last} />
                          <p>Last successful AI reply {date(w.success)}</p>Last
                          failed or incomplete call
                          <List items={w.failure} />
                          <button
                            onClick={() =>
                              ask("Change AI availability?", "pause", {
                                role: w.role,
                                paused: !w.paused,
                              })
                            }
                          >
                            {w.paused ? "Resume" : "Pause"} new AI calls
                          </button>
                          <List
                            items={jobs
                              .filter((j) => j.role === w.role)
                              .map(({ id, state, brief }) => ({
                                id,
                                state,
                                brief,
                              }))}
                          />
                        </>
                      ) : (
                        <p>Rule-based safety and moderation.</p>
                      )}
                      <L to={"/dashboard/" + d.guild + "/bots"}>
                        {" "}
                        Bot settings ↗
                      </L>
                    </details>
                  ))}
                </>
              )}
              {tab === "Tasks" && (
                <>
                  <details open={!!brief}>
                    <summary>+ Assign a draft</summary>
                    <Form
                      label="Queue for approval"
                      submit={(x) => ask("Add this task?", "draft", x)}
                    >
                      <Role />
                      <label>
                        Instructions
                        <textarea
                          required
                          name="brief"
                          maxLength={1000}
                          value={brief}
                          onChange={(e) => H(e.target.value)}
                        />
                      </label>
                      <label>
                        Idea ID (optional)
                        <input
                          name="ticket"
                          type="number"
                          min="0"
                          value={ticket || ""}
                          onChange={(e) => K(+e.target.value)}
                        />
                      </label>
                      <label>
                        Depends on completed task
                        <input type="number" name="depends" min="1" />
                      </label>
                      <label>
                        Priority
                        <Picker name="priority">
                          <option value="2">Normal</option>
                          <option value="3">Urgent</option>
                          <option value="1">Low</option>
                        </Picker>
                      </label>
                    </Form>
                  </details>
                  {search}
                  <Picker
                    aria-label="Filter status"
                    onChange={(e) => F(e.target.value)}
                    value={filter}
                  >
                    <option value="">All stages</option>
                    {[
                      "approval",
                      "queued",
                      "working",
                      "review",
                      "failed",
                      "done",
                      "cancelled",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </Picker>
                  {jobs
                    .filter((j) => find(j) && (!filter || filter === j.state))
                    .map((j) => {
                      const act = (step, extra = {}) =>
                        ask(
                          step === "approve"
                            ? "Authorise one budgeted AI draft? Up to US$0.20."
                            : step + " task #" + j.id + "?",
                          "job",
                          { id: j.id, rev: j.rev, step, ...extra },
                        );
                      return (
                        <details key={j.id}>
                          <summary>
                            #{j.id} · {j.role} / {j.state} —{" "}
                            {j.brief.slice(0, 64)}
                          </summary>
                          <p>{j.brief}</p>
                          <p>
                            Current route · {j.model} · Estimated reservation{" "}
                            {money(j.estimate)} before studio instructions.
                            Final limits apply at execution.
                          </p>
                          <p>
                            Priority {j.priority} · {j.tries}/3 attempts · Idea{" "}
                            {j.ticket || "—"} · Depends on {j.depends || "—"}
                          </p>
                          {j.result && <pre>{j.result}</pre>}
                          <nav>
                            {j.state === "approval" && (
                              <button onClick={() => act("approve")}>
                                Approve by {date(j.until)}
                              </button>
                            )}
                            {j.state === "review" && (
                              <button onClick={() => act("done")}>
                                Accept draft
                              </button>
                            )}
                            {!["done", "cancelled"].includes(j.state) && (
                              <button onClick={() => act("cancel")}>
                                Cancel
                              </button>
                            )}
                          </nav>
                          {j.tries < 3 &&
                            !["working", "done", "cancelled"].includes(
                              j.state,
                            ) && (
                              <Form
                                label="Reassign / retry with fresh approval"
                                submit={(x) => act("retry", x)}
                              >
                                <Role role={j.role} />
                              </Form>
                            )}
                          <List
                            items={a.history.filter((h) => h.job === j.id)}
                          />
                          <Form
                            label="Add note"
                            submit={(x) => act("comment", x)}
                          >
                            <input
                              required
                              name="note"
                              aria-label="Task note"
                              maxLength={240}
                            />
                          </Form>
                        </details>
                      );
                    })}
                </>
              )}
              {tab === "Ideas" && (
                <>
                  {search}
                  {a.tickets.filter(find).map((t) => (
                    <details key={t.id}>
                      <summary>
                        #{t.id} · {t.state} — {t.body.slice(0, 65)}
                      </summary>
                      <p>{t.body}</p>
                      <p>
                        Possible related IDs · {t.similar.join(", ") || "None"}
                      </p>
                      {t.proposal && (
                        <>
                          <p>
                            Atlas · {t.proposal[0]} · {t.proposal[2].join(", ")}
                          </p>
                          <nav>
                            {(
                              {
                                proposed: ["assign", "return", "reject"],
                                changes: ["reopen"],
                                assigned: ["return"],
                                review: ["clear", "return"],
                              }[t.proposal[0]] || []
                            ).map((step) => (
                              <button
                                key={step}
                                onClick={() =>
                                  ask(
                                    step + " proposal #" + t.id + "?",
                                    "decision",
                                    {
                                      step,
                                      id: t.id,
                                      state: t.proposal[0],
                                      revision: t.proposal[1],
                                    },
                                  )
                                }
                              >
                                {step}
                              </button>
                            ))}
                          </nav>
                        </>
                      )}
                      <button onClick={() => goTask(t)}>Prepare brief</button>
                      <Form
                        label="Preview public milestone"
                        submit={(x) =>
                          ask(
                            "Publish update on a published idea?",
                            "milestone",
                            { ...x, id: t.id },
                          )
                        }
                      >
                        <label>
                          Update or decision reason
                          <textarea name="note" maxLength={240} required />
                        </label>
                        <label>
                          Related published idea
                          <input name="related" type="number" />
                        </label>
                      </Form>
                    </details>
                  ))}
                  <L to="/admin">Review pending submissions →</L>
                  <h3>Most entered concepts</h3>
                  {a.requests.map((x) => (
                    <p key={x.card}>
                      {contract(x.card).title} · {x.card} × {x.entries}
                    </p>
                  ))}
                </>
              )}
              {tab === "Builds" && (
                <>
                  <h3>GitHub patches</h3>
                  {a.patches.map((p) => (
                    <details key={p.id}>
                      <summary>
                        #{p.id} · {p.stage} / {p.path}
                      </summary>
                      <p>{p.review}</p>
                      {p.pr && (
                        <a
                          href={
                            "https://github.com/ThacG/You-Asked-For-This/pull/" +
                            p.pr
                          }
                        >
                          PR #{p.pr} ↗{" "}
                        </a>
                      )}
                      <button onClick={() => load("diff", { id: p.id })}>
                        Inspect diff below
                      </button>
                    </details>
                  ))}
                  {diff && <pre>{diff}</pre>}
                  <p>
                    Use /patch in Discord for PR and merge approval. Test the
                    exact build in Studio first.
                  </p>
                  <h3>Builds</h3>
                  <List items={a.builds} />
                  <h3>Test evidence</h3>
                  <List items={a.checks} />
                </>
              )}
              {tab === "Server" && (
                <>
                  <nav>
                    <L to={"/dashboard/" + d.guild + "/bots"}>
                      Welcome, XP & bot limits
                    </L>
                    <L to="/admin/settings">Rules & backups</L>
                    <L to="/dashboard/desk">Case history</L>
                  </nav>
                  <h3>Alert roles</h3>
                  <p>Members can always opt out.</p>
                  {Object.entries(a.alerts).map(([name, enabled]) => (
                    <button
                      key={name}
                      onClick={() =>
                        ask("Change self-role opt-ins?", "alert", {
                          name,
                          enabled: !enabled,
                        })
                      }
                    >
                      {name} · {enabled ? "Enabled" : "Paused"}
                    </button>
                  ))}
                  <details>
                    <summary>Rebind cosmetic reward</summary>
                    <p>
                      Only matching, zero-permission cosmetic roles qualify.
                      Check that other bots grant no access through this role.
                    </p>
                    <Form
                      label="Check binding"
                      submit={(x) =>
                        ask("Rebind and requeue eligible members?", "bind", x)
                      }
                    >
                      <label>
                        Reward
                        <Picker name="badge">
                          {Object.entries(d.arc?.roles || {}).map(([k, n]) => (
                            <option key={k} value={k}>
                              {String(n)}
                            </option>
                          ))}
                        </Picker>
                      </label>
                      <label>
                        Existing role
                        <Picker name="id">
                          {d.roles8.map(([id, n]) => (
                            <option value={id} key={id}>
                              {n}
                            </option>
                          ))}
                        </Picker>
                      </label>
                    </Form>
                  </details>
                  <h3>Log counters</h3>
                  <List items={a.logs} />
                  <Form
                    label="Review settings"
                    submit={(x) =>
                      ask("Update server policy?", "config", {
                        ...x,
                        before: a.settings,
                      })
                    }
                  >
                    {Object.entries({
                      exclude11:
                        "Excluded chat XP channel IDs (comma separated)",
                      warnings11: "Warnings before staff review (1–9)",
                      milestone11: "Notify every N levels (1–99)",
                    }).map(([k, n]) => (
                      <label key={k}>
                        {n}
                        <input name={k} defaultValue={a.settings[k]} />
                      </label>
                    ))}
                    <label>
                      Case history access
                      <Picker name="desk11" defaultValue={a.settings.desk11}>
                        <option value="founder">Founders</option>
                        <option value="staff">
                          Include moderators for moderation cases
                        </option>
                      </Picker>
                    </label>
                    <label>
                      Additional log counters
                      <Picker name="log11" defaultValue={a.settings.log11}>
                        <option value="">Off</option>
                        <option value="mod">Moderation</option>
                        <option value="support">Support</option>
                        <option value="both">Both</option>
                      </Picker>
                    </label>
                  </Form>
                </>
              )}
              {tab === "Words" && (
                <>
                  <h3>Written in the game, not built yet</h3>
                  <p>
                    What players put in a contract that the game does not know.
                    Planned makes a ticket. Planned and Built show on the public
                    Lab page, everything else stays here.
                  </p>
                  {search}
                  {(a.words || []).filter(find).map((w) => (
                    <div className="rail6" key={w.blank + w.word}>
                      <b>{w.n}×</b> {w.word}
                      <small>
                        {w.blank} · {w.week} this week · last {date(w.last)} ·{" "}
                        {w.state}
                        {w.ticket ? " · #" + w.ticket : ""}
                      </small>
                      {["planned", "built", "hidden", "new"]
                        .filter((s) => s !== w.state)
                        .map((s) => (
                          <button
                            key={s}
                            onClick={() =>
                              ask("Mark “" + w.word + "” as " + s + "?", "word", {
                                blank: w.blank,
                                word: w.word,
                                state: s,
                              })
                            }
                          >
                            {{ planned: "Plan", built: "Built", hidden: "Hide", new: "Reset" }[s]}
                          </button>
                        ))}
                    </div>
                  ))}
                  {!a.words?.length && <p>No words yet.</p>}
                </>
              )}
              {tab === "Review" && (
                <>
                  <h3>High activity · manual review</h3>
                  <p>
                    150+ verified clears in one UTC day. No automatic penalty.
                  </p>
                  {a.flags.map((f) => (
                    <p key={f.member + f.day}>
                      {f.member} · {f.n} clears · {date(f.day * 86400)}{" "}
                      <button
                        onClick={() => ask("Mark reviewed?", "reviewFlag", f)}
                      >
                        Reviewed
                      </button>
                    </p>
                  ))}
                  <h3>Erasure requests</h3>
                  <List items={a.privacy} />
                </>
              )}
            </>
          )}
          {op === "desk" && (
            <>
              {search}
              <h3>Warning thresholds</h3>
              <List items={a.escalations.filter(find)} />
              <h3>Moderation timeline</h3>
              <List items={a.timeline.filter(find)} />
              {d.founder && (
                <>
                  <h3>Tickets · seconds to first claim</h3>
                  <List items={a.response.filter(find)} />
                </>
              )}
            </>
          )}
          {op === "feed" && (
            <>
              {search}
              <L to="/community">Vote on open proposals →</L>
              {a.stories
                .map((t) => ({
                  ...t,
                  updates: a.notes.filter((n) => n.ticket === t.n),
                }))
                .filter(find)
                .map((t) => (
                  <section key={t.n}>
                    <small>
                      #{t.n} / {t.state} · {t.votes} votes
                    </small>
                    <h3>{t.summary}</h3>
                    {t.credit && <p>Contributed by {t.credit}</p>}
                    {t.updates.map((n) => (
                      <p key={n.id}>
                        {date(n.at)} · {n.note}{" "}
                        {n.related ? " · Related #" + n.related : ""}
                      </p>
                    ))}
                  </section>
                ))}
              {!a.stories.length && "No published proposals yet."}
            </>
          )}
          {op === "events" && (
            <>
              {d.founder && (
                <details>
                  <summary>+ Schedule event</summary>
                  <Form
                    label="Preview event"
                    submit={(x) =>
                      ask("Schedule in Discord and on the website?", "event", {
                        ...x,
                        start: Date.parse(x.start) / 1000,
                        end: Date.parse(x.end) / 1000,
                      })
                    }
                  >
                    <label>
                      Title
                      <input name="title" required maxLength={60} />
                    </label>
                    <label>
                      Objective
                      <Picker name="kind">
                        <option value="clear">Team clears</option>
                        <option value="solo">Personal clears</option>
                        <option value="chat">Eligible Discord messages</option>
                        <option value="xp">
                          Double chat XP + team message goal
                        </option>
                        <option value="season">
                          Seasonal collectible + personal clears
                        </option>
                        <option value="playtest">
                          Open playtest applications + team goal
                        </option>
                        <option value="poll">
                          Team votes on active proposals
                        </option>
                      </Picker>
                    </label>
                    {["start", "end"].map((k) => (
                      <label key={k}>
                        {k} · local time
                        <input name={k} type="datetime-local" required />
                      </label>
                    ))}
                    <label>
                      Target
                      <input
                        name="goal"
                        type="number"
                        min="1"
                        max="100000"
                        required
                      />
                    </label>
                    <label>
                      GG per contributor
                      <input
                        name="reward"
                        type="number"
                        min="1"
                        max="1000"
                        required
                      />
                    </label>
                  </Form>
                </details>
              )}
              {a.awards?.length > 0 && (
                <section>
                  <small>SEASONAL COLLECTION</small>
                  {a.awards.map((x, i) => (
                    <h3 key={i}>★ {x.title}</h3>
                  ))}
                </section>
              )}
              {!a.events.length && (
                <p>
                  No scheduled events.{" "}
                  <L to="/challenges">See weekly challenges →</L>
                </p>
              )}
              {a.events.map((e) => {
                const n = ["season", "solo"].includes(e.kind)
                    ? e.mine
                    : e.total,
                  t = Date.now() / 1000;
                return (
                  <section key={e.id}>
                    <small>
                      {e.closed
                        ? "Cancelled"
                        : t < e.start
                          ? "Upcoming"
                          : t >= e.end
                            ? "Ended"
                            : "Live"}{" "}
                      · {e.reward} GG
                    </small>
                    <h3>{e.title}</h3>
                    <p>
                      {date(e.start)} – {date(e.end)}
                    </p>
                    <progress value={Math.min(n, e.goal)} max={e.goal} />
                    <p>
                      {n} / {e.goal}{" "}
                      {
                        {
                          chat: "eligible messages",
                          xp: "messages · double XP",
                          season: "personal clears · seasonal collectible",
                          solo: "personal clears",
                          poll: "votes",
                          playtest: "applications",
                          clear: "team clears",
                        }[e.kind]
                      }{" "}
                      · You contributed {e.mine}
                    </p>
                    {d.founder && !e.closed && t < e.end && (
                      <button
                        onClick={() =>
                          ask(
                            "End event? Earned GG stays credited.",
                            "cancelEvent",
                            { id: e.id },
                          )
                        }
                      >
                        Cancel event
                      </button>
                    )}
                  </section>
                );
              })}
            </>
          )}
          {op === "privacy" && (
            <>
              <h3>Inbox topics</h3>
              <p>
                Turning off a topic skips future inbox entries and their DM
                reminders.
              </p>
              {["Rewards", "Ideas", "Tickets", "Events", "Social"].map(
                (topic) => (
                  <label key={topic}>
                    <input
                      type="checkbox"
                      checked={!a.muted.includes(topic)}
                      onChange={(e) =>
                        load("topic", { topic, enabled: e.target.checked })
                      }
                    />
                    {topic}
                  </label>
                ),
              )}
              <h3>Friend blocks</h3>
              <Form
                submit={(x) =>
                  ask("Remove friendship and block new requests?", "block", x)
                }
                label="Block"
              >
                <label>
                  Public pass tag
                  <input required name="tag" />
                </label>
              </Form>
              {a.blocked.map((tag) => (
                <button key={tag} onClick={() => load("unblock", { tag })}>
                  Unblock {tag}
                </button>
              ))}
              <h3>My data</h3>
              <button onClick={() => load("export")}>
                Export Discord-linked data
              </button>
              <p>
                Deletion hides your pass, clears friends, inbox, applications
                and Lab entries immediately and requests founder review for
                remaining records and Supabase sign-in. Reward and safety
                history may be retained.
              </p>
              {a.erasure ? (
                "Requested " + date(a.erasure)
              ) : (
                <Form
                  label="Request deletion"
                  submit={(x) =>
                    ask("Remove these records permanently?", "erase", x)
                  }
                >
                  <label>
                    Type DELETE
                    <input required name="confirm" pattern="DELETE" />
                  </label>
                </Form>
              )}
            </>
          )}
        </fieldset>
      )}
    </div>
  );
}

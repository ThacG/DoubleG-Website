import {Picker} from "./Picker"
import React, { useState, useEffect } from "react";
import { crew, L } from "./main";
import {
  ChevronRight,
  Undo2,
  Save,
  MessagesSquare,
  ShieldCheck,
} from "lucide-react";
import "./v4.css";
const date = (t) => new Date(t * 1000).toLocaleString();
const titles = {
  alias: "Extra prefix",
  chat: "Message commands",
  activity: "Playing status",
  delay: "Reply cooldown (seconds)",
  ai: "OpenAI requests",
  limitAI: "Daily request cap",
  model: "Model routing",
  effort: "Reasoning",
  quota: "Budget share (%)",
  xp: "Chat XP",
  weekly: "Weekly voting",
  early: "Day Zero badge",
  cool: "XP cooldown (seconds)",
  minxp: "Minimum XP",
  maxxp: "Maximum XP",
  limit: "Open tickets per person",
  idle: "Idle reminder (hours)",
  cooldown: "New ticket cooldown (seconds)",
  mode: "Auto moderation",
  filter: "Blocked terms",
  watch: "Monitored channels",
  welcome8: "Welcome",
  farewell8: "Farewell",
  intake8: "Support panel",
};
const ranges = {
  delay: [1, 120],
  limitAI: [0, 10000],
  quota: [0, 100],
  minxp: [1, 10],
  maxxp: [1, 10],
  cool: [15, 600],
  limit: [1, 5],
  cooldown: [15, 3600],
  idle: [12, 720],
};
function Diff({ before, after }) {
  return (
    <div className="diff9">
      {Object.keys(after).map((k) => (
        <div key={k}>
          <b>{titles[k]}</b>
          <del>{before[k] || "Default"}</del>
          <span>→ {after[k] || "Default"}</span>
        </div>
      ))}
    </div>
  );
}
function BotForm({ bot, d, send, busy }) {
  const original = d.botConfig[bot];
  const [cfg, set] = useState(original),
    [review, R] = useState(false),
    [error, E] = useState(""),
    [period, P] = useState(7),
    [access, A] = useState(d.delegates?.[bot]);
  const changed = Object.keys(cfg).filter((k) => cfg[k] !== original[k]);
  const pick = (obj) => Object.fromEntries(changed.map((k) => [k, obj[k]]));
  const change = (key, value) => {
    set((v) => ({ ...v, [key]: value }));
    R(false);
    E("");
  };
  const options = {
    alias: ["!", "?", "."],
    model: ["auto", ...(d.models || [])],
    effort: ["auto", "low", "medium", "high"],
    mode: ["off", "observe", "enforce"],
  };
  function field(k) {
    const id = "option-" + bot + "-" + k,
      val = cfg[k],
      update = (e) => change(k, e.target.value);
    const choices = options[k];
    if (!(k in cfg)) return null;
    if (k === "watch")
      return (
        <details key={k}>
          <summary>
            {titles[k]} · {val.split(" ").filter(Boolean).length}
          </summary>
          {d.rooms.map(([id, name]) => (
            <label className="check8" key={id}>
              <input
                type="checkbox"
                checked={val.split(" ").includes(id)}
                onChange={(e) =>
                  change(
                    k,
                    [
                      ...val.split(" ").filter((x) => x && x !== id),
                      ...(e.target.checked ? [id] : []),
                    ].join(" "),
                  )
                }
              />
              #{name}
            </label>
          ))}
        </details>
      );
    if (k === "filter")
      return (
        <label key={k}>
          {titles[k]} · one per line
          <textarea
            value={JSON.parse(val).join("\n")}
            onChange={(e) =>
              change(k, JSON.stringify(e.target.value.split("\n")))
            }
          />
        </label>
      );
    if (k.endsWith("8"))
      return (
        <div key={k}>
          <label>
            {titles[k]}
            <textarea
              maxLength={650}
              placeholder={
                k === "intake8"
                  ? "Use default introduction"
                  : "Welcome {user} to {server}!"
              }
              value={val}
              onChange={update}
            />
          </label>
          <div className="embed8">
            {val
              .replaceAll("{user}", d.name)
              .replaceAll("{server}", d.server) || "Default Discord message"}
          </div>
        </div>
      );
    if (choices)
      return (
        <label key={k}>
          {titles[k]}
          <Picker value={val} onChange={update}>
            {choices.map((t) => (
              <option key={t} value={t}>
                {t === "auto" ? "Automatic" : t === "!" ? "! only" : t}
              </option>
            ))}
          </Picker>
        </label>
      );
    if (k === "activity")
      return (
        <label key={k}>
          {titles[k]}
          <input
            maxLength={80}
            placeholder="Leave blank to clear"
            value={val}
            onChange={update}
          />
        </label>
      );
    if (ranges[k])
      return (
        <label key={k}>
          {titles[k]} · {ranges[k].join("–")}
          <input
            type="number"
            min={ranges[k][0]}
            max={ranges[k][1]}
            value={val}
            onChange={update}
          />
        </label>
      );
    return (
      <label key={k} className="switch9" htmlFor={id}>
        {titles[k]}
        <input
          type="checkbox"
          role="switch"
          id={id}
          checked={val === "1"}
          onChange={(e) => change(k, e.target.checked ? "1" : "0")}
        />
      </label>
    );
  }
  const usage = (d.usage9 || []).filter(
    ([role, day]) =>
      role === bot &&
      Date.parse(day) >=
        Math.floor(Date.now() / 86400000) * 86400000 - (period - 1) * 86400000,
  );
  const series = Array.from({ length: period }, (_, i) => {
    const day = new Date(Date.now() - (period - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    return {
      day,
      count: usage.filter((r) => r[1] === day).reduce((n, r) => n + r[2], 0),
    };
  });
  const sum = (index) => usage.reduce((s, row) => s + row[index], 0);
  function preview() {
    for (const k of changed) {
      const limit = ranges[k];
      if (
        limit &&
        (!/^\d+$/.test(cfg[k]) || +cfg[k] < limit[0] || +cfg[k] > limit[1])
      )
        return E(titles[k] + " must be between " + limit.join(" and ") + ".");
    }
    if (+cfg.minxp > +cfg.maxxp)
      return E("Minimum XP must be at most the maximum.");
    if (changed.includes("filter")) {
      const list = JSON.parse(cfg.filter)
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.some((s) => s.length < 3 || s.length > 70) || list.length > 100)
        return E("Enter up to 100 terms of 3–70 characters.");
      change("filter", JSON.stringify(list));
    }
    R(true);
  }
  return (
    <>
      <fieldset disabled={busy} className="botFields">
        <section>
          <h3>
            <MessagesSquare /> Discord
          </h3>
          <p>
            {bot === "isla"
              ? "Control staff text commands. Safety checks and slash commands stay active."
              : "! remains available while message commands are on. Slash commands are separate."}
          </p>
          {d.founder && !d.chatEnabled && bot !== "isla" && (
            <p>Studio chat is disabled in Railway. Check STUDIO_CHAT.</p>
          )}
          {["chat", "alias", "delay", "activity"].map(field)}
        </section>
        {d.founder && bot === "yuki" && (
          <>
            <section>
              <h3>Community</h3>
              {["xp", "minxp", "maxxp", "cool", "weekly", "early"].map(field)}
            </section>
            <section>
              <h3>Tickets</h3>
              {["limit", "cooldown", "idle", "intake8"].map(field)}
              <p>Run /onboard to publish a changed introduction.</p>
            </section>
            <section>
              <h3>Greetings</h3>
              <p>
                Use {"{user}"} and {"{server}"}. Clear either field to restore
                the default.
              </p>
              {["welcome8", "farewell8"].map(field)}
              {["welcome8", "farewell8"].map(
                (k) =>
                  cfg[k] && (
                    <blockquote key={k}>
                      {cfg[k]
                        .replaceAll("{user}", "@Employee")
                        .replaceAll("{server}", d.server)}
                    </blockquote>
                  ),
              )}
            </section>
          </>
        )}
        {d.founder && bot === "isla" && (
          <section>
            <h3>
              <ShieldCheck /> Safety
            </h3>
            <p>
              Observe first. Enforce can delete messages and time out members.
              These channels and terms also affect XP.
            </p>
            {["mode", "filter", "watch"].map(field)}
          </section>
        )}
        {d.founder && bot !== "isla" && (
          <section>
            <h3>AI and spending</h3>
            <p>
              Automatic routing matches the model to the task. Zero uses the
              Railway daily limit. The global cap still applies.
            </p>
            {["ai", "model", "effort", "quota", "limitAI"].map(field)}
            <label>
              Usage
              <Picker value={period} onChange={(e) => P(+e.target.value)}>
                {[1, 7, 30].map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? "Today" : n + " days"} · UTC
                  </option>
                ))}
              </Picker>
            </label>
            <div
              className="bars5"
              key={period}
              role="img"
              aria-label={series
                .map((v) => v.day + " · " + v.count + " requests")
                .join(", ")}
            >
              {series.map(({ day, count }) => (
                <i
                  key={day}
                  title={day + " · " + count + " requests"}
                  style={{
                    height:
                      Math.max(
                        3,
                        (100 * count) /
                          Math.max(1, ...series.map((v) => v.count)),
                      ) + "%",
                    opacity: count ? 1 : 0.3,
                  }}
                />
              ))}
            </div>
            <strong>
              {sum(2)} requests · {sum(4)} tokens · ${(sum(3) / 1e6).toFixed(4)}{" "}
              estimated
            </strong>
          </section>
        )}
      </fieldset>
      {changed.length > 0 && (
        <div className="save9">
          {review && (
            <>
              <b>
                Review changes for {bot} on {d.server}
              </b>
              <Diff before={pick(original)} after={pick(cfg)} />
            </>
          )}
          {error && (
            <div role="alert" className="form-error">
              {error}
            </div>
          )}
          <div className="row">
            <button
              className="btn primary"
              disabled={busy}
              onClick={
                review
                  ? () =>
                      send({
                        action: "bot9",
                        bot,
                        previous: pick(original),
                        changes: pick(cfg),
                      })
                  : preview
              }
            >
              <Save />
              {review
                ? "Apply changes"
                : "Review " + changed.length + " changes"}
            </button>
            <button
              className="ink"
              disabled={busy}
              onClick={() => {
                set(original);
                R(false);
                E("");
              }}
            >
              Discard
            </button>
          </div>
        </div>
      )}
      {d.founder && (
        <details>
          <summary>Delegate chat controls</summary>
          <p>
            Staff with this role may edit message commands, prefix and reply
            cooldown for {bot}. They cannot change costs or moderation rules.
          </p>
          <label>
            Who can edit
            <Picker value={access} onChange={(e) => A(e.target.value)}>
              <option value="off">Founders only</option>
              {["mod", "support"].map((k) => (
                <option key={k} disabled={!d.links[k]} value={k}>
                  {d.roles8.find(([id]) => id === d.links[k])?.[1] ||
                    k + " (unbound)"}
                </option>
              ))}
            </Picker>
          </label>
          <button
            className="btn"
            disabled={busy || access === d.delegates[bot] || !!changed.length}
            onClick={() => send({ action: "delegate9", bot, value: access })}
          >
            Update access
          </button>
        </details>
      )}
    </>
  );
}
export function Dashboard({ d, busy, send }) {
  const [selected, S] = useState(""),
    [undo, U] = useState(null);
  const all = crew.filter(([n]) => d.botConfig?.[n.toLowerCase()]);
  const chosen = all.find(([n]) => n === selected) || all[0];
  if (!chosen)
    return (
      <article>
        <h3>Staff tools</h3>Use the navigation menu above. A founder can grant
        chat controls for individual bots.
      </article>
    );
  const bot = chosen[0].toLowerCase();
  return (
    <div className="console9">
      <label className="botPicker">
        Choose a bot
        <Picker value={chosen[0]} onChange={(e) => S(e.target.value)}>
          {all.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
        </Picker>
      </label>
      <div className="rail9">
        <strong>Bot settings</strong>
        {all.map(([n, title]) => {
          const k = n.toLowerCase(),
            t = d.beats[k],
            online = t && d.serverTime - t < 150;
          return (
            <button key={n} aria-pressed={bot === k} onClick={() => S(n)}>
              <img alt="" src={"/" + n + ".webp"} />
              <span>
                {n}
                <em className={online ? "live5" : ""}>
                  {online ? "Connected" : t ? "Delayed" : "No signal"}
                </em>
              </span>
              <ChevronRight size={16} />
            </button>
          );
        })}
      </div>
      <div className="desk9">
        <div className="hero9" key={bot}>
          <img src={"/" + chosen[0] + ".webp"} alt="" />
          <div>
            <h3>{chosen[0]}</h3>
            {chosen[1]}
            <div>
              Last signal ·{" "}
              {d.beats[bot] ? date(d.beats[bot]) : "Waiting for bot"}
            </div>
          </div>
        </div>
        {all.map(([name]) => {
          const k = name.toLowerCase();
          return (
            <div key={k} hidden={k !== bot}>
              <BotForm
                key={
                  d.guild +
                  k +
                  JSON.stringify(d.botConfig[k]) +
                  d.delegates?.[k]
                }
                bot={k}
                d={d}
                busy={busy}
                send={send}
              />
            </div>
          );
        })}
        {d.founder && (
          <details>
            <summary>Recent bot changes</summary>
            {!d.history9.length && <p>No changes yet.</p>}
            {d.history9.map((h) => (
              <div key={h.id} className="entry">
                <b>
                  {h.bot} · {date(h.at)} · {h.who}
                </b>
                <Diff before={h.before} after={h.after} />
                <button
                  className="ink"
                  disabled={busy}
                  onClick={async () => {
                    if (undo !== h.id) return U(h.id);
                    await send({
                      action: "bot9",
                      bot: h.bot,
                      changes: h.before,
                      previous: h.after,
                    });
                    U(null);
                  }}
                >
                  <Undo2 size={16} />
                  {undo === h.id ? "Confirm undo" : "Undo this edit"}
                </button>
              </div>
            ))}
          </details>
        )}
        {d.founder && (
          <details>
            <summary>Reward role sync · {d.retries.length} queued</summary>
            <p>
              Check Yuki’s role order and permissions first. A retry moves an
              existing job to the front of the queue.
            </p>
            {d.retries.map(([uid, t]) => (
              <div key={uid} className="entry">
                {uid} · {t <= d.serverTime ? "Due" : date(t)}
                <button
                  className="ink"
                  disabled={busy || t <= d.serverTime}
                  onClick={() => send({ action: "retry9", id: uid })}
                >
                  Retry
                </button>
              </div>
            ))}
          </details>
        )}
      </div>
    </div>
  );
}
export function Status() {
  const [info, I] = useState(null),
    [attempt, A] = useState(0);
  useEffect(() => {
    const ac = new AbortController();
    async function refresh() {
      try {
        const res = await fetch("/.netlify/functions/studio?status=1", {
          signal: ac.signal,
        });
        const data = await res.json();
        if (!data.status) throw Error();
        I(data);
      } catch {
        if (!ac.signal.aborted) I(false);
      }
    }
    refresh();
    const t = setInterval(refresh, 60000);
    return () => {
      clearInterval(t);
      ac.abort();
    };
  }, [attempt]);
  return (
    <main className="wrap portal">
      <small>DoubleG Studio</small>
      <h2>Service status</h2>
      <p role="status">
        {info === null
          ? "Checking…"
          : info
            ? "Last checked " +
              date(info.at) +
              " · Website V6 · "+(info.release===11?"AI Studio V11":"Bridge version unconfirmed")+" · Refreshes every minute."
            : "Status unavailable. The bridge may be reconnecting."}
      </p>
      <div className="cols">
        {crew.map(([n, role]) => {
          const signal = info?.status?.[n.toLowerCase()];
          return (
            <article key={n}>
              <img className="avatar" src={"/" + n + ".webp"} alt="" />
              <h3>{n}</h3>
              {role} ·{" "}
              <b>
                {signal == null
                  ? "Unknown"
                  : signal
                    ? "Connected"
                    : "Signal delayed"}
              </b>
            </article>
          );
        })}
      </div>
      <button className="btn" onClick={() => A(attempt + 1)}>
        Refresh status
      </button>
    </main>
  );
}
export function Inbox({ d, send, busy }) {
  return (
    <article>
      <h3>Private inbox</h3>
      <p>
        Rewards, challenges, ticket changes, idea decisions and playtest updates
        from {d.server}. Your last 50 updates appear here for up to 30 days.
      </p>
      <label className="check8">
        <input
          type="checkbox"
          checked={d.notify}
          disabled={busy}
          onChange={(e) => send({ action: "notify9", value: e.target.checked })}
        />
        Send future alerts by Discord DM too
      </label>
      {!d.inbox.length ? (
        <p>You’re caught up.</p>
      ) : (
        <button
          className="ink"
          disabled={busy}
          onClick={() => send({ action: "read9", id: d.inbox[0][0] })}
        >
          Mark all read
        </button>
      )}
      {d.inbox.map(([id, note, t, seen]) => (
        <div className="entry" key={id}>
          <b>
            {seen ? "" : "● "}
            {note}
          </b>
          {date(t)}
        </div>
      ))}
    </article>
  );
}
export function Playtest({ d, send, busy }) {
  const [device, D] = useState("Android"),
    [note, N] = useState("");
  return (
    <div className="cols">
      <article>
        <h3>Private playtests</h3>
        <p>
          Try unreleased changes and tell us where you got stuck. Decisions
          appear in your inbox. Invitations are arranged separately in Discord.
        </p>
        {d.application ? (
          <b>Your application · {d.application}</b>
        ) : !d.applying ? (
          <p>Applications are closed.</p>
        ) : (
          <>
            <label>
              Device
              <Picker value={device} onChange={(e) => D(e.target.value)}>
                {["Android", "iOS", "PC", "Console"].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </Picker>
            </label>
            <label>
              What would you like to test?
              <textarea
                placeholder="10–350 characters. Leave out personal details."
                maxLength={350}
                value={note}
                onChange={(e) => N(e.target.value)}
              />
            </label>
            <button
              className="btn primary"
              disabled={busy || note.trim().length < 10}
              onClick={() => send({ action: "apply9", device, note })}
            >
              Apply once
            </button>
          </>
        )}
      </article>
      {d.founder && (
        <article>
          <h3>Founder review</h3>
          <button
            disabled={busy}
            className="btn"
            onClick={() =>
              send({ action: "applications9", value: !d.applying })
            }
          >
            {d.applying ? "Close" : "Open"} applications
          </button>
          {d.applicants.map(([id, dev, body, state, t]) => (
            <div className="entry" key={id}>
              <b>
                {dev} · {id}
              </b>
              {body}
              <span>
                {date(t)} · {state}
              </span>
              {state === "pending" &&
                ["accepted", "declined"].map((value) => (
                  <button
                    disabled={busy}
                    className="ink"
                    key={value}
                    onClick={() => send({ action: "review9", value, id })}
                  >
                    {value === "accepted" ? "Accept" : "Decline"}
                  </button>
                ))}
            </div>
          ))}
        </article>
      )}
    </div>
  );
}
export function Challenges({ a }) {
  return (
    <article>
      <h3>Shift challenges</h3>
      {[
        ["daily", a.day, 3, 150],
        ["week", a.week, 20, 500],
      ].map(([k, period, target, reward]: any) => {
        const value = a.stats[k]?.[0] === period ? a.stats[k][1] : 0;
        return (
          <label key={k}>
            {k === "daily" ? "Today" : "This week"} · {Math.min(value, target)}/
            {target} clears · {reward} GG {value >= target ? "✓ Earned" : ""}
            <progress max={target} value={value} />
          </label>
        );
      })}
      <p>Resets at midnight UTC. The weekly challenge starts on Monday.</p>
      <L c="ink" to="/contracts">
        Play a shift →
      </L>
    </article>
  );
}
export function PublicRoad() {
  const [items, I] = useState(null),
    [q, Q] = useState(""),
    [stage, S] = useState("");
  useEffect(() => {
    fetch("/.netlify/functions/studio?status=road")
      .then((r) => r.json())
      .then((d) => I(d.items || []))
      .catch(() => I([]));
  }, []);
  return (
    <>
      <div className="row">
        <L c="btn primary" to="/community">
          Vote on open ideas
        </L>
        <L c="ink" to="/playtest">
          Apply to playtest
        </L>
      </div>
      {!!items?.length && (
        <article>
          <h3>Published ideas</h3>
          <label>
            Search
            <input
              type="search"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <label>
            Stage
            <Picker value={stage} onChange={(e) => S(e.target.value)}>
              <option value="">All stages</option>
              {Array.from(new Set(items.map((x) => x.stage))).map(
                (s: string) => (
                  <option key={s}>{s}</option>
                ),
              )}
            </Picker>
          </label>
          {items
            .filter(
              (x) =>
                (!stage || x.stage === stage) &&
                x.summary.toLowerCase().includes(q.toLowerCase()),
            )
            .map((x) => (
              <div className="entry" key={x.n}>
                <b>
                  #{x.n} · {x.summary}
                </b>
                {x.stage}
                {!!x.voting && (
                  <L c="ink" to="/community">
                    Vote →
                  </L>
                )}
              </div>
            ))}
        </article>
      )}
      <h3>Game development</h3>
    </>
  );
}

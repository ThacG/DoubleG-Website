import {Picker} from "./Picker"
import { Raid } from "./Extras";
import { InlineForm } from "./InlineForm";
import React, { useState, useEffect } from "react";
import { L, crew } from "./main";
import { names } from "./Game";
const shop = {
  cyan: "Ice blue accent",
  banner: "Studio backdrop",
  violet: "Violet Shift role",
  frame: "Yuki frame",
  title: "Lift operator title",
  skin: "Pink arcade uniform",
  motion: "Animated pass",
  gold: "Golden Shift role",
  legend: "Legendary pass",
  plate: "Gold nameplate",
};
const goals = {
  raid: "Deal 10 weekly raid hits",
  streak: "Clear a floor on 3 consecutive UTC days",
  first: "Win a shift floor",
  chicken: "Collect 100 chickens",
  rex: "Survive 50 T-Rex floors",
  century: "Clear 100 floors",
  oops: "Lose 100 runs",
  fast: "Daily floor in 10 seconds",
  perfect: "5 clean floors in a row",
  rare: "Clear a mythical floor",
  weekly: "Win the weekly competition",
  ceo: "Clear floor 50",
  early: "Claim during early access",
};
function Badge({ p }) {
  const o = p.outfit || [],
    i = crew.reduce((a, [n]) => ((p[n] || 0) > (p[a] || 0) ? n : a), "Yuki");
  function download() {
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 540;
    const ctx = c.getContext("2d"),
      pic = new Image();
    pic.onload = () => {
      ctx.fillStyle = "#101e42";
      ctx.fillRect(0, 0, 1000, 540);
      ctx.drawImage(pic, 600, 95, 345, 345);
      ctx.fillStyle = "#8adfff";
      ctx.font = "800 35px sans-serif";
      ctx.fillText("DOUBLEG   /   EMPLOYEE " + p.num, 55, 92);
      ctx.fillStyle = o.includes("plate") ? "#ffcf53" : "white";
      ctx.font = "900 65px sans-serif";
      ctx.fillText(p.tag, 55, 212);
      ctx.font = "600 33px sans-serif";
      ctx.fillText(
        "Contractor level " + (1 + Math.floor((p.wins || 0) / 5)),
        55,
        294,
      );
      ctx.fillText(
        (p.wins || 0) + " clears   •   Floor " + (p.best || 0),
        55,
        355,
      );
      ctx.fillText("Partner   /   " + i, 55, 430);
      let a = document.createElement("a");
      a.download = "doubleg-pass.png";
      a.href = c.toDataURL();
      a.click();
    };
    pic.src = "/" + i + ".webp";
  }
  return (
    <article
      className={"badge8 " + o.join(" ")}
      style={
        o.includes("banner")
          ? {
              backgroundImage:
                "linear-gradient(90deg,#091733,#091733aa),url(/" +
                i +
                "-room.webp)",
            }
          : {}
      }
    >
      <img className="avatar" src={"/" + i + ".webp"} alt={i} />
      {p.badges?.includes("raid") && (
        <div className="medal5">✦ Lift Defender</div>
      )}
      {p.badges?.includes("streak") && (
        <div className="medal5">⚡ On a Roll</div>
      )}
      <small>DoubleG Studio · No. {p.num}</small>
      <h3>{p.tag}</h3>
      <strong>
        {o.includes("title") ? "Lift operator · " : ""}Contractor level{" "}
        {1 + Math.floor((p.wins || 0) / 5)}
      </strong>
      <p>
        {p.wins || 0} clears · Floor {p.best || 0} best · {p.bosses || 0} bosses
      </p>
      <p>
        {p.chickens || 0} chickens · {p.rex || 0} T-Rex escapes ·{" "}
        {p.losses || 0} losses
      </p>
      <button onClick={download}>Download ID ↓</button>
    </article>
  );
}
export function Public({ tag }) {
  const [p, P] = useState(undefined);
  useEffect(() => {
    fetch(
      "/.netlify/functions/studio?card=" +
        encodeURIComponent(tag) +
        "&server=" +
        Number(new URLSearchParams(location.search).get("server") || 0),
    )
      .then((r) => r.json())
      .then((j) => P(j.card || null))
      .catch(() => P(null));
  }, [tag]);
  return (
    <main className="wrap">
      {p ? (
        <Badge p={p} />
      ) : (
        <p>
          {p === undefined
            ? "Finding employee…"
            : "This pass is unavailable or private."}
        </p>
      )}
      <L c="btn" to="/contracts">
        Try a shift
      </L>
    </main>
  );
}
export function Hub({ a, send, index }) {
  let [tab, B] = useState("Locker"),
    [period, Set] = useState("today");
  if (!a)
    return (
      <article>Connect the V8 service to unlock the employee hub.</article>
    );
  const s = a.stats,
    owned = s.owned || [],
    earned = s.badges || [];
  return (
    <>
      <div className="row">
        <h3>{a.balance.toLocaleString()} GG</h3>
        <L to="/contracts" c="btn primary">
          Play
        </L>
        <L to="/workshop" c="btn">
          Workshop
        </L>
      </div>
      <Raid a={a} />
      <div className="tabs">
        {["Locker", "Store", "Missions", "Rankings", "Friends", "Ledger"].map(
          (t) => (
            <button
              key={t}
              onClick={() => B(t)}
              className={tab === t ? "chosen" : ""}
            >
              {t}
            </button>
          ),
        )}
      </div>
      {tab === "Locker" ? (
        <div className="cols">
          <div>
            {a.me.tag ? (
              <Badge p={a.me} />
            ) : (
              <p>Clock in for your employee ID.</p>
            )}
            <article>
              <h3>Share my pass</h3>
              <p>
                Anyone with the link can see your random employee tag,
                achievements, equipped items and game statistics. Your Discord
                identity stays private. Going private removes friend
                connections.
              </p>
              {a.visible && (
                <button
                  className="ink"
                  onClick={() =>
                    prompt(
                      "Copy pass link",
                      location.origin + "/u/" + a.me.tag + "?server=" + index,
                    )
                  }
                >
                  Copy public link ↗
                </button>
              )}
              <button
                className="btn"
                onClick={() =>
                  confirm(
                    a.visible
                      ? "Remove friends and hide your card?"
                      : "Publish your pass?",
                  ) && send({ action: "share", visible: !a.visible })
                }
              >
                {a.visible ? "Make private" : "Enable public pass"}
              </button>
            </article>
          </div>
          <article>
            <h3>Partner mastery</h3>
            {crew.map(([n], i) => (
              <div key={n} className="entry">
                <img
                  src={"/" + n + ".webp"}
                  width="42"
                  style={{ borderRadius: 99 }}
                />
                {n}
                <span>
                  {(s.wins || 0) < i * 3
                    ? i * 3 + " clears required"
                    : (s[n] || 0) + " wins"}
                </span>
              </div>
            ))}
          </article>
        </div>
      ) : tab === "Store" ? (
        <>
          <p>
            Cosmetic roles sync via Yuki. Use /arcade to retry. GG has no cash
            value.
          </p>
          <div className="cards">
            {Object.entries(a.shop).map(([item, cost]: any) => (
              <article key={item}>
                <small>{cost.toLocaleString()} GG</small>
                <h3>{shop[item]}</h3>
                {owned.includes(item) ? (
                  item in a.roles ? (
                    "Role earned"
                  ) : (
                    <button
                      className="btn"
                      onClick={() => send({ action: "dress", item })}
                    >
                      {s.outfit?.includes(item) ? "Remove" : "Equip"}
                    </button>
                  )
                ) : (
                  <button
                    className="btn primary"
                    disabled={a.balance < cost}
                    onClick={() =>
                      confirm("Spend " + cost + " GG on " + shop[item] + "?") &&
                      send({ action: "buy", item })
                    }
                  >
                    Purchase
                  </button>
                )}
              </article>
            ))}
          </div>
        </>
      ) : tab === "Missions" ? (
        <>
          <article>
            <h3>Shift bonus</h3>
            <p>
              Open the Hub or run /arcade for 25 GG each UTC day. Every five
              clears adds a contractor level. Your Discord XP is separate.
            </p>
            <button
              className="btn primary"
              onClick={() => send({ action: "clock" })}
            >
              Collect available rewards
            </button>
            {["daily", "week"].map((k, i) => (
              <p key={k}>
                {i ? "Weekly · 500 GG" : "Daily · 150 GG"} ·{" "}
                {s[k]?.[0] === (i ? a.week : a.day) ? s[k][1] : 0} /{" "}
                {i ? 20 : 3} floors
              </p>
            ))}
            <p>
              Earn 15 GG per new roll for up to 10 discoveries a day. Bank up to
              3,000 GG per UTC day. Workshop builds earn 100 GG at five stars.
            </p>
          </article>
          <div className="cards">
            {Object.entries(goals).map(([k, g]) => (
              <article key={k}>
                <small>{earned.includes(k) ? "✓ Unlocked" : "Locked"}</small>
                <h3>{a.roles[k]}</h3>
                {g}
              </article>
            ))}
          </div>
        </>
      ) : tab === "Rankings" ? (
        <article>
          <h3>Top contractors</h3>
          <div className="tabs">
            {["today", "weekly", "monthly"].map((k, i) => (
              <button
                className={period === k ? "chosen" : ""}
                key={k}
                onClick={() => Set(k)}
              >
                {["Daily challenge", "This week", "This month"][i]}
              </button>
            ))}
          </div>
          <p>Best run counts. Weekly winner earns 2,000 GG on Monday UTC.</p>
          {a[period].map((r, i) => (
            <div key={i} className="entry">
              #{i + 1} {r.tag} · Floor {r.floor}
              <strong>{r.score} pts</strong>
            </div>
          ))}
          {!a[period].length && "No scores yet."}
        </article>
      ) : tab === "Friends" ? (
        <article>
          <h3>Challenge a friend</h3>
          <p>
            Enable sharing in Locker. Exchange employee tags and accept each
            other’s requests. Challenge a friend with any published build.
          </p>
          <InlineForm
            onSubmit={(e) => {
              e.preventDefault();
              send({
                action: "friend",
                tag: new FormData(e.currentTarget).get("tag"),
              });
            }}
          >
            <input
              name="tag"
              required
              pattern="[a-f0-9]{10}"
              placeholder="Employee tag"
            />
            <button className="btn">Send request</button>
          </InlineForm>
          {a.friends.map(([tag, direction, ok, code]) =>
            direction === "outgoing" && ok ? null : (
              <div className="entry" key={tag}>
                <a href={"/u/" + tag + "?server=" + index}>{tag}</a>
                {ok ? (
                  <>
                    {a.races && (
                      <L c="ink" to="/contracts">
                        Daily race · You {a.personal} vs {a.races[tag] || 0} ↗
                      </L>
                    )}
                    {code && (
                      <a className="ink" href={"/workshop?build=" + code}>
                        Play challenge
                      </a>
                    )}
                    <Picker
                      aria-label="Send challenge"
                      value=""
                      onChange={(e) =>
                        send({ action: "challenge", tag, code: e.target.value })
                      }
                    >
                      <option value="" disabled>
                        Send a challenge…
                      </option>
                      {a.builds.map(([c]) => (
                        <option value={c} key={c}>
                          {names(c).join(" · ")}
                        </option>
                      ))}
                    </Picker>
                  </>
                ) : direction === "incoming" ? (
                  <button onClick={() => send({ action: "friend", tag })}>
                    Accept
                  </button>
                ) : (
                  "Pending"
                )}
                <button onClick={() => send({ action: "remove", tag })}>
                  Remove
                </button>
              </div>
            ),
          )}
        </article>
      ) : (
        <article>
          <h3>Recent transactions</h3>
          {a.ledger.map(([ref, delta, t]) => (
            <div className="entry" key={ref}>
              {new Date(t * 1000).toLocaleDateString()} ·{" "}
              {ref.split(":")[0].replace(/\d+$/, "")}
              <strong>
                {delta > 0 ? "+" : ""}
                {delta} GG
              </strong>
            </div>
          ))}
        </article>
      )}
    </>
  );
}
export function Ticket({ x, send, staff, founder }) {
  const [confirming, ask] = useState(false);
  const [kind, K] = useState(""),
    [body, B] = useState("");
  if (!x.channel) return null;
  const ops =
    x.stage === "closed"
      ? staff
        ? ["reopen"]
        : ["rate", "reopen"]
      : staff
        ? [
            ...(founder ? ["assign"] : []),
            "claim",
            "unclaim",
            "priority",
            "reply",
            "staff_note",
            "pause",
            "resume",
            "request_info",
            "close",
          ]
        : ["close"];
  return (
    <InlineForm
      onSubmit={async (e) => {
        e.preventDefault();
        if (!confirming) {
          ask(true);
          return;
        } else {
          ask(false);
          if (!(await send({ action: "ticket", id: x.id, kind, body }))) return;
          K("");
          B("");
        }
      }}
    >
      <Picker
        disabled={confirming}
        aria-label="Ticket action"
        required
        value={kind}
        onChange={(e) => {
          K(e.target.value);
          B("");
        }}
      >
        <option value="">Choose action</option>
        {ops.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </Picker>
      {kind === "assign" && (
        <label>
          Staff Discord ID
          <input
            value={body}
            required
            pattern="[0-9]{15,20}"
            disabled={confirming}
            onChange={(e) => B(e.target.value)}
          />
        </label>
      )}
      {["reply", "staff_note"].includes(kind) && (
        <textarea
          required
          maxLength={500}
          value={body}
          onChange={(e) => B(e.target.value)}
          placeholder="No sensitive information"
        />
      )}
      {["priority", "rate"].includes(kind) && (
        <Picker required value={body} onChange={(e) => B(e.target.value)}>
          <option value="">Choose</option>
          {(kind === "rate"
            ? ["1", "2", "3", "4", "5"]
            : ["normal", "high", "critical"]
          ).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Picker>
      )}
      {kind && (
        <button className="btn">
          {confirming ? "Confirm " + kind + " #" + x.id : "Apply"}
        </button>
      )}
      {confirming && (
        <button type="button" onClick={() => ask(false)}>
          Cancel
        </button>
      )}
    </InlineForm>
  );
}
export function Request({ send, mod = false }) {
  const [kind, K] = useState(mod ? "warn" : "bug"),
    [image, I] = useState(""),
    [error, E] = useState(""),
    [working, W] = useState(false);
  async function attach(file) {
    I("");
    E("");
    if (!file) return;
    W(true);
    try {
      if (
        file.size > 10000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error();
      const img = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      img.close();
      const data = c.toDataURL("image/jpeg", 0.75);
      if (!data.startsWith("data:image/jpeg;base64,") || data.length > 933000)
        throw Error();
      I(data);
    } catch {
      E("Use a smaller JPEG, PNG or WebP screenshot under 10 MB.");
    } finally {
      W(false);
    }
  }
  return (
    <article>
      <h3>{mod ? "Request Isla review" : "New private ticket"}</h3>
      <p>
        {mod
          ? "Requires founder approval. Timeouts last five minutes."
          : "Continue in Discord after opening. Omit passwords and payment details."}
      </p>
      <InlineForm
        onSubmit={async (e) => {
          e.preventDefault();
          if (working || error) return;
          const f = e.currentTarget;
          if (confirm("Submit this request?")) {
            W(true);
            try {
              const result = await send({
                ...(image && kind === "bug"
                  ? { image: image.split(",")[1] }
                  : {}),
                action: mod ? "moderate" : "open",
                ...Object.fromEntries(new FormData(f)),
              });
              if (result) {
                I("");
                f.reset();
              }
            } finally {
              W(false);
            }
          }
        }}
      >
        <Picker
          aria-label={mod ? "Moderation action" : "Ticket category"}
          disabled={working}
          name="kind"
          value={kind}
          onChange={(e) => {
            K(e.target.value);
            I("");
            E("");
          }}
        >
          {(mod
            ? ["warn", "timeout", "untimeout", "kick", "ban"]
            : ["bug", "general", "report", "appeal", "business", "purchase"]
          ).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Picker>
        {mod && (
          <input
            name="target"
            required
            pattern="[0-9]{15,20}"
            placeholder="Discord user ID"
          />
        )}
        <textarea
          name="body"
          required
          minLength={3}
          maxLength={mod ? 240 : 600}
          placeholder="What happened?"
        />
        {kind === "bug" && (
          <>
            <label>
              Optional screenshot
              <input
                key={image ? "preview" : "choose"}
                disabled={working}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => attach(e.target.files?.[0])}
              />
            </label>
            {error && (
              <span className="form-error" role="alert">
                {error}
              </span>
            )}
            {image && (
              <>
                <img
                  alt="Screenshot preview"
                  style={{ width: "100%" }}
                  src={image}
                />
                <span>
                  Check for private details. This goes to your Discord ticket.
                </span>
              </>
            )}
            {(image || error) && (
              <button
                type="button"
                className="ink"
                onClick={() => {
                  I("");
                  E("");
                }}
              >
                Remove screenshot
              </button>
            )}
          </>
        )}
        <button disabled={working || !!error} className="btn primary">
          {working ? "Please wait…" : "Submit"}
        </button>
      </InlineForm>
    </article>
  );
}
export function Manage({ d, send }) {
  const [q, Q] = useState(""),
    [cfg, C] = useState(d.config8),
    [role, R] = useState("support");
  if (!cfg) return <p>Waiting for V8.</p>;
  const set = (k, val) => C({ ...cfg, [k]: val });
  function apply(keys) {
    const changes = Object.fromEntries(keys.map((k) => [k, cfg[k]]));
    if (confirm("Update settings for " + d.server + "?"))
      send({ action: "configure", changes });
  }
  const save = (keys) => (
    <button className="btn primary" onClick={() => apply(keys)}>
      Save section
    </button>
  );
  return (
    <>
      <div className="cols">
        <article>
          <h3>Discord cards</h3>
          <p>
            Use {"{user}"} or {"{server}"} for greetings. Blank restores
            defaults. Run /onboard after editing the support panel.
          </p>
          {["welcome8", "farewell8", "intake8"].map((k, i) => (
            <div key={k}>
              <label>
                {["Welcome", "Farewell", "Ticket introduction"][i]}
                <textarea
                  maxLength={650}
                  value={cfg[k]}
                  onChange={(e) => set(k, e.target.value)}
                />
              </label>
              <div className="embed8">
                <b>Yuki · {["Welcome", "End of shift", "Support centre"][i]}</b>
                <p>
                  {cfg[k]
                    .replaceAll("{user}", d.name)
                    .replaceAll("{server}", d.server) ||
                    "Default Discord message"}
                </p>
                {i === 2 && <span>Choose a category ▾</span>}
              </div>
            </div>
          ))}
          {save(["welcome8", "farewell8", "intake8"])}
        </article>
        <article>
          <h3>Activity and safety</h3>
          {["minxp", "maxxp", "cool"].map((k, i) => (
            <label key={k}>
              {
                [
                  "Minimum chat XP (1–10)",
                  "Maximum chat XP (1–10)",
                  "Cooldown (15–600 seconds)",
                ][i]
              }
              <input
                type="number"
                value={cfg[k]}
                onChange={(e) => set(k, e.target.value)}
              />
            </label>
          ))}
          <label>
            Day Zero badge
            <Picker
              value={cfg.early}
              onChange={(e) => set("early", e.target.value)}
            >
              <option value="1">Open</option>
              <option value="0">Closed</option>
            </Picker>
          </label>
          <label>
            Isla filters · one phrase per line
            <textarea
              value={JSON.parse(cfg.filter).join("\n")}
              onChange={(e) =>
                set("filter", JSON.stringify(e.target.value.split("\n")))
              }
            />
          </label>
          <details>
            <summary>Public channels for chat XP and moderation</summary>
            {d.rooms.map(([id, n]) => (
              <label className="check8" key={id}>
                <input
                  type="checkbox"
                  checked={cfg.watch.split(" ").includes(id)}
                  onChange={(e) =>
                    set(
                      "watch",
                      e.target.checked
                        ? cfg.watch + " " + id
                        : cfg.watch
                            .split(" ")
                            .filter((k) => k !== id)
                            .join(" "),
                    )
                  }
                />
                {n}
              </label>
            ))}
          </details>
          {save(["minxp", "maxxp", "cool", "watch", "early", "filter"])}
          <h4>Discord access</h4>
          <Picker value={role} onChange={(e) => R(e.target.value)}>
            <option value="support">Support</option>
            <option value="mod">Moderation</option>
          </Picker>
          <p>
            {d.roles8.find(([id]) => id === d.links[role])?.[1] ||
              "Founders only"}{" "}
            · Use /setup_v8 in Discord to bind staff roles.
          </p>
        </article>
        <article>
          <h3>AI limits and routing</h3>
          <p>
            Percent of the spendable budget. The global ceiling still applies.
            Zero disables paid calls for that teammate. Fixed journal and
            meeting routes stay lightweight.
          </p>
          {Object.entries(d.beats).map(([k, t]: any) => (
            <details key={k}>
              <summary>
                {k} ·{" "}
                {t ? new Date(t * 1000).toLocaleTimeString() : "No heartbeat"}
              </summary>
              {k !== "isla" && (
                <>
                  <label>
                    Share %
                    <input
                      type="number"
                      value={cfg["quota:" + k]}
                      onChange={(e) => set("quota:" + k, e.target.value)}
                    />
                  </label>
                  <label>
                    Reasoning
                    <Picker
                      value={cfg["effort:" + k]}
                      onChange={(e) => set("effort:" + k, e.target.value)}
                    >
                      {["auto", "low", "medium", "high"].map((z) => (
                        <option key={z}>{z}</option>
                      ))}
                    </Picker>
                  </label>
                  {save(["quota:" + k, "effort:" + k])}
                </>
              )}
            </details>
          ))}
        </article>
        <article>
          <h3>Settings history</h3>
          <p>
            Last ten versions of these settings. Excludes grants, database
            contents and credentials.
          </p>
          <button className="btn" onClick={() => send({ action: "snapshot" })}>
            Save snapshot
          </button>
          {d.backups.map((x) => (
            <div key={x.id} className="entry">
              {new Date(x.at * 1000).toLocaleString()}
              <button
                onClick={() =>
                  send({ action: "restore", id: x.id, before: d.config8 })
                }
              >
                Restore #{x.id}
              </button>
            </div>
          ))}
        </article>
      </div>
      <article>
        <h3>Review comments</h3>
        {d.reviews.map((r) => (
          <div className="entry" key={r.id}>
            Idea #{r.n} · {r.body}
            {[true, false].map((value) => (
              <button
                key={String(value)}
                onClick={() => send({ action: "resolve", id: r.id, value })}
              >
                {value ? "Publish" : "Hide"}
              </button>
            ))}
          </div>
        ))}
      </article>
      <article>
        <h3>Activity</h3>
        <input
          placeholder="Search recent events"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
        {[...d.audit, ...d.events]
          .sort((a, b) => b.at - a.at)
          .filter((r) =>
            JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
          )
          .map((r, i) => (
            <p key={i}>
              {new Date(r.at * 1000).toLocaleString()} · {r.action || r.detail}
            </p>
          ))}
      </article>
    </>
  );
}

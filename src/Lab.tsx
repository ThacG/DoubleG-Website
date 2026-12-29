import {Picker} from "./Picker"
import React, { useState as state, useEffect, useRef } from "react";
import { L } from "./main";
import { Dice5, ArrowRight, DoorOpen, Share2, Bookmark } from "lucide-react";
import { slots, choices, contract } from "./catalogue.mjs";
import { call, download } from "./api11";
import { speak, lines, active } from "./Sound";
import "./six.css";
const random = () => Math.floor(Math.random() * 10);
const link = (c) => location.origin + "/lab?card=" + c;
function picture(c) {
  const a = contract(c),
    can = document.createElement("canvas");
  can.width = 1080;
  can.height = 1080;
  const g = can.getContext("2d");
  g.fillStyle = "#071834";
  g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = "#075cf6";
  g.beginPath();
  g.moveTo(0, 120);
  g.lineTo(1080, 220);
  g.lineTo(1080, 570);
  g.lineTo(0, 680);
  g.fill();
  function line(t, y, size, color = "#fff") {
    g.font = "900 " + size + "px sans-serif";
    g.fillStyle = color;
    g.fillText(t, 65, y, 950);
  }
  line(
    "DOUBLEG    /    CONTRACT LAB                                      #" + c,
    92,
    34,
    "#ffce24",
  );
  line(a.icons.join(" "), 482, 220);
  line(a.title.toUpperCase(), 753, 84);
  line(a.place + "   /   " + a.enemy + "   /   " + a.twist, 837, 46);
  line(a.level.toUpperCase() + "     •     " + link(c), 1000, 38, "#ffce24");
  download(can.toDataURL(), "DoubleG-" + c + ".png");
}
// Words players wrote in the Roblox game that the founders want to build. Silent when there are none.
function Wanted() {
  const [words, W] = state<any[]>([]);
  useEffect(() => {
    fetch("/.netlify/functions/words", { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : { words: [] }))
      .then((a) => W(Array.isArray(a.words) ? a.words : []))
      .catch(() => {});
  }, []);
  if (!words.length) return null;
  return (
    <section>
      <h3>You asked for this</h3>
      <p>Words players wrote into contracts in the game, most written first.</p>
      <ul className="rail6">
        {words.map((w) => (
          <li key={w.blank + w.word}>
            <b>{w.word}</b> ×{w.n} ·{" "}
            {w.state === "built" ? "In the game" : "Planned"}
          </li>
        ))}
      </ul>
    </section>
  );
}
export default function Lab({ d, index, msg }) {
  const shared = new URLSearchParams(location.href.split("?")[1]).get("card");
  const valid = /^[0-9]{5}$/.test(shared || "");
  const [code, C] = state(valid ? shared : "00022"),
    [show, S] = state(valid),
    [page, P] = state("Solo"),
    [room, R] = state<any>({}),
    [gallery, G] = state<any>({}),
    [note, N] = state(""),
    [busy, B] = state(false),
    [saved, F] = state<string[]>(() => {
      try {
        return JSON.parse(localStorage.lab6 || "[]").filter((x) =>
          /^[0-9]{5}$/.test(x),
        );
      } catch {
        return [];
      }
    });
  const lock = useRef(false),
    ref = useRef(null);
  const a = contract(code),
    party = page === "Party",
    revealed = party ? !!room.card : show;
  function change(c) {
    C(c);
    S(false);
    N("");
  }
  function reveal(c) {
    C(c);
    S(true);
    if (active()) speak(c[3] === "2" ? "yuki1" : "mira2");
    requestAnimationFrame(() =>
      ref.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  async function sync(op, data = {}, quiet = false) {
    if (lock.current) return;
    lock.current = true;
    if (!quiet) B(true);
    try {
      const result = await call(d, index, op, data);
      N("");
      if (["gallery", "enter", "star"].includes(op)) {
        G(result);
        if (op === "enter") P("Weekly");
      } else {
        R(result);
        if (result.card && (result.card !== room.card || result.card !== code))
          reveal(result.card);
      }
    } catch (e) {
      N(e.message);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  useEffect(() => {
    N("");
    if (party) sync("room");
    if (page === "Weekly") sync("gallery");
  }, [page]);
  useEffect(() => {
    if (!party || !room.code || room.card) return;
    const t = setInterval(() => {
      if (!document.hidden) sync("room", {}, true);
    }, 4000);
    return () => clearInterval(t);
  }, [party, room.code, room.card]);
  function save() {
    const next = saved.includes(code)
      ? saved.filter((c) => c !== code)
      : [code, ...saved].slice(0, 50);
    try {
      localStorage.lab6 = JSON.stringify(next);
      F(next);
      N("Saved list updated on this device.");
    } catch {
      N("Storage unavailable.");
    }
  }
  function row(c) {
    let b = contract(c);
    return (
      <button
        onClick={() => {
          P("Solo");
          reveal(c);
        }}
      >
        {b.icons[0]} {b.title} · {b.place} / {b.enemy} / {b.twist}
      </button>
    );
  }
  return (
    <main className="six lab6">
      <small>YOU ASKED FOR THIS!　/　CONCEPT PLAYGROUND</small>
      <h2>Contract Lab</h2>
      <nav>
        {["Solo", "Party", "Weekly", "Saved"].map((p) => (
          <button
            key={p}
            disabled={busy}
            aria-pressed={page === p}
            onClick={() => {
              P(p);
              S(false);
            }}
          >
            {p}
          </button>
        ))}
      </nav>
      <p role="status">{note || msg}</p>
      {!d?.guild && page !== "Solo" && page !== "Saved" ? (
        <L c="btn" to="/login">
          Sign in with Discord to join
        </L>
      ) : page === "Saved" ? (
        <section>
          <h3>On this device</h3>
          {saved.length
            ? saved.map((c) => <div key={c}>{row(c)}</div>)
            : "Save a revealed contract to find it here."}
        </section>
      ) : page === "Weekly" ? (
        <section>
          <h3>Players’ choice</h3>
          <p>
            One entry and one changeable vote per week. Resets Monday at 00:00
            UTC.
          </p>
          {gallery.last && <>Previous winner {row(gallery.last)}</>}
          {gallery.entries?.map(([c, mine, n, voted]) => (
            <div className="rail6" key={c}>
              {row(c)}
              <button
                disabled={!!mine || busy}
                aria-pressed={!!voted}
                onClick={() => sync("star", { card: c })}
              >
                ★ {n} {mine ? "Yours" : voted ? "Voted" : "Vote"}
              </button>
            </div>
          ))}
          {gallery.entries?.length === 0 &&
            "Open a floor and enter the first card."}
        </section>
      ) : (
        <div className="split6">
          <section>
            {party &&
              (!room.code ? (
                <>
                  <h3>Blind contracts</h3>
                  <p>
                    Bring 2–5 people. Everyone fills different blanks in secret.
                    The reveal happens when the last player locks in.
                  </p>
                  <button disabled={busy} onClick={() => sync("create")}>
                    Create lift
                  </button>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sync("join", {
                        code: new FormData(e.currentTarget).get("code"),
                      });
                    }}
                  >
                    <label>
                      Friend’s lift code
                      <input required name="code" maxLength={8} />
                    </label>
                    <button disabled={busy}>Join</button>
                  </form>
                </>
              ) : (
                <>
                  <small>Lift code · {room.count}/5</small>
                  <h3>{room.code}</h3>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(room.code);
                        N("Lift code copied.");
                      } catch {
                        N("Share code " + room.code);
                      }
                    }}
                  >
                    Copy code
                  </button>
                  <p>
                    Closes at{" "}
                    {new Date(room.expiry * 1000).toLocaleTimeString()}.{" "}
                    {room.ready} locked in.
                  </p>
                  {room.phase === "open" && room.host && (
                    <button
                      onClick={() => sync("start")}
                      disabled={room.count < 2 || busy}
                    >
                      Start draft
                    </button>
                  )}
                  <button disabled={busy} onClick={() => sync("leave")}>
                    {room.host || room.phase === "draft"
                      ? "Close for everyone"
                      : "Leave"}
                  </button>
                </>
              ))}
            {(!party || (room.phase === "draft" && !room.locked)) && (
              <>
                {slots.map((s, i) =>
                  party && !room.slots.includes(i) ? (
                    <p key={s}>{s} · Sealed</p>
                  ) : (
                    <div className="slot6" key={i}>
                      <label>
                        0{i + 1}　{s}
                        <Picker
                          value={code[i]}
                          onChange={(e) =>
                            change(
                              code.slice(0, i) +
                                e.target.value +
                                code.slice(i + 1),
                            )
                          }
                        >
                          {choices[i].map((v, j) => (
                            <option value={j} key={v}>
                              {v}
                            </option>
                          ))}
                        </Picker>
                      </label>
                      <button
                        aria-label={"Roll " + s}
                        onClick={() =>
                          change(
                            code.slice(0, i) + random() + code.slice(i + 1),
                          )
                        }
                      >
                        <Dice5 />
                      </button>
                    </div>
                  ),
                )}
                <nav>
                  <button onClick={() => change(slots.map(random).join(""))}>
                    Shuffle
                  </button>
                  <button
                    className="gold6"
                    disabled={busy}
                    onClick={() =>
                      party
                        ? sync("lock", {
                            pick: room.slots.map((i) => code[i]).join(""),
                          })
                        : reveal(code)
                    }
                  >
                    {party ? "Lock in" : "Open floor"} <ArrowRight size={18} />
                  </button>
                </nav>
              </>
            )}
            <details>
              <summary>Request a new blank</summary>
              {d?.guild ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      i = Number(f.get("slot"));
                    B(true);
                    try {
                      await call(d, index, "pitch", {
                        action: "pitch",
                        kind: [
                          "objective",
                          "idea",
                          "location",
                          "enemy",
                          "modifier",
                        ][i],
                        body: "Lab " + slots[i] + ": " + f.get("idea"),
                      });
                      N("Sent to Yuki for review.");
                    } catch (err) {
                      N(err.message);
                    } finally {
                      B(false);
                    }
                  }}
                >
                  <label>
                    Blank
                    <Picker name="slot">
                      {slots.map((s, i) => (
                        <option value={i} key={s}>
                          {s}
                        </option>
                      ))}
                    </Picker>
                  </label>
                  <label>
                    Your idea
                    <input name="idea" required minLength={3} maxLength={220} />
                  </label>
                  <button disabled={busy}>Send to Yuki</button>
                </form>
              ) : (
                <L to="/community">Sign in to pitch →</L>
              )}
            </details>
          </section>
          <aside ref={ref}>
            <div
              data-twist={code[4]} data-place={code[2]}
              className={"lift6 " + (revealed ? "open6" : "")}
              key={revealed ? code : "closed"}
            >
              {revealed ? (
                <>
                  <small>
                    FLOOR {code}　/　{a.level}
                  </small>
                  <div aria-hidden="true">
                    {a.icons.map((i, j) => (
                      <span key={j}>{i}</span>
                    ))}
                  </div>
                  <h3>{a.title}</h3>
                  <p>
                    {a.place}　/　{a.enemy}　/　{a.twist}
                  </p>
                </>
              ) : (
                <>
                  <DoorOpen size={68} />
                  <h3>{party ? "Waiting for the crew" : "Pick five blanks"}</h3>
                </>
              )}
            </div>
            {revealed && (
              <>
                <p>
                  {a.issue} ·{" "}
                  {a.prototype
                    ? "In the Roblox prototype catalogue"
                    : "Concept only"}
                </p>
                <div className="crew6">
                  <img
                    src={code[3] === "2" ? "/Yuki.webp" : "/Mira.webp"}
                    alt={code[3] === "2" ? "Yuki" : "Mira"}
                  />
                  {lines[code[3] === "2" ? "yuki1" : "mira2"]}
                </div>
                <nav>
                  <button onClick={save}>
                    <Bookmark size={16} />
                    {saved.includes(code) ? "Remove" : "Save"}
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        if (navigator.share)
                          await navigator.share({
                            url: link(code),
                            title: a.title,
                          });
                        else {
                          await navigator.clipboard.writeText(link(code));
                          N("Link copied.");
                        }
                      } catch {
                        N(link(code));
                      }
                    }}
                  >
                    <Share2 size={16} /> Share
                  </button>
                  <button onClick={() => picture(code)}>PNG</button>
                  {d?.guild ? (
                    <button
                      disabled={busy}
                      onClick={() => sync("enter", { card: code })}
                    >
                      Enter weekly
                    </button>
                  ) : (
                    <L to="/login">Sign in to compete</L>
                  )}
                </nav>
              </>
            )}
            <p>
              <L to="/contracts">Play Contract Chaos ↗</L>
            </p>
          </aside>
        </div>
      )}
      <Wanted />
    </main>
  );
}

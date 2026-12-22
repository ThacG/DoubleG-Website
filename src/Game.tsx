import {Picker} from "./Picker"
import { Raid } from "./Extras";
import { music, fx, speak, lines } from "./Sound";
import React, { useState, useEffect } from "react";
import { crew, L } from "./main";
import { contract, rarity, lists, perks, powers, hints } from "./engine.mjs";
import { Floor } from "./Floor";
import "./game.css";
export const names = (code) => [...code].map((k, i) => lists[i][+k]);
const dates = ["Standard", "Rare", "Epic", "Legendary", "Mythical"];
const explain = [
  "Grab all four targets.",
  "Bring one target at a time to the lift.",
  "Chase down three runaway targets.",
  "Stay near the centre for nine seconds.",
  "Each pickup speeds up your pursuers.",
];
const ability = [
  "Stop enemies for four seconds",
  "Trace routes to targets",
  "Disable hazards",
  "Block enemies around your position",
  "Rewind three seconds",
  "Boost this floor’s pay by 50%",
  "Ignore hits for four seconds",
];
const threat = [
  "Charges through shelves",
  "Sweeps across the aisle",
  "Look at it to stop it",
  "A fake pickup wakes nearby",
  "Wait quietly to avoid patrols",
  "Passes through walls",
  "Gets faster with every pickup",
  "Follows your past movements",
  "Pulls you closer",
  "The exit changes position",
];
function guest(mode, code, hero, prev = null, perk = null) {
  const base =
    prev?.base ??
    (mode === "daily"
      ? ((Math.floor(Date.now() / 86400000) * 48271) % 2147483646) + 1338
      : mode === "workshop"
        ? (Number(code) + 1) * 7919
        : 1 + Math.floor(Math.random() * 2000000000));
  const floor = prev ? prev.floor + 1 : 1,
    seed = prev ? ((base + 7919 * (floor - 1)) % 2147483646) + 1 : base;
  let p = prev ? [...prev.perks] : Array(10).fill(0);
  if (prev) p[perk]++;
  let c = mode === "workshop" ? code : contract(seed);
  if (p[9] && prev) c = c.slice(0, 3) + ((+c[3] + 5) % 10) + c[4];
  return {
    version: 10,
    base,
    mode,
    custom: mode === "workshop" ? code : "",
    hero: mode === "daily" ? 0 : hero,
    seed,
    code: c,
    floor,
    perks: p,
    offers: [0, 3, 7].map((x) => (seed + x) % 10),
    points: prev?.points || 0,
    pot: 0,
    phase: "play",
  };
}
export function Game({ d, send, busy, msg, work = false }) {
  const a = d?.arc;
  const shared = new URLSearchParams(location.search).get("build");
  const [code, C] = useState(
      /^[0-4]\d{3}[0-5]$/.test(shared || "") ? shared : "00000",
    ),
    [hero, B] = useState(0),
    [run, R] = useState(null),
    [stage, S] = useState("menu"),
    [pending, T] = useState(""),
    [spin, Z] = useState("00000"),
    [saved, V] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("chaos") || "[]");
      } catch {
        return [];
      }
    });
  const current =
    stage === "rolling" ? spin : run?.code || (work ? code : "00000");
  useEffect(() => {
    if (stage !== "rolling") return;
    let n = 0,
      id = setInterval(() => {
        Z(contract(Math.floor(Math.random() * 30000)));
        if (++n >= 10) {
          clearInterval(id);
          S("ready");
        }
      }, 65);
    return () => clearInterval(id);
  }, [stage]);
  async function act(action, extra = {}) {
    if (busy) return;
    let next;
    if (a) {
      const data = await send({
        action,
        version: action === "launch" ? 10 : (run?.version ?? 10),
        nonce: run?.nonce,
        ...extra,
      });
      if (!data) return;
      next = data.arc.active;
    } else if (action === "launch") next = guest(extra.mode, code, hero);
    else if (action === "next")
      next = guest(run.mode, code, hero, run, extra.perk);
    else next = { ...run, phase: "banked" };
    R(next);
    S(next.phase === "play" ? "rolling" : next.phase);
  }
  function finish(keys, s) {
    if (a) {
      T(keys);
      S("proof");
      act("finish", { keys });
    } else {
      R({
        ...run,
        phase: s.done,
        points:
          run.points +
          (s.done === "won"
            ? 100 + Math.max(0, 480 - s.t) + 50 * !s.damage + 200 * s.boss
            : 0),
      });
      S(s.done);
    }
  }
  const voice =
    run && crew[run.hero][0].toLowerCase() + (stage === "won" ? 2 : 3);
  useEffect(() => {
    music(
      stage === "live"
        ? run.boss || run.floor % 5 === 0
          ? "danger"
          : "gameplay"
        : "elevator",
    );
    if (stage === "rolling") fx("print");
    if (stage === "ready") fx(rarity(current) >= 3 ? "rare" : "ding");
    if (stage === "won" || stage === "lost") {
      fx(stage === "won" ? "win" : "roar");
      speak(voice);
    }
    if (stage === "banked") fx("rare");
  }, [stage]);
  if (stage === "live")
    return (
      <main className="arcade playing">
        <Floor
          run={run}
          finish={finish}
          skin={a?.stats?.outfit?.includes("skin")}
        />
      </main>
    );
  const lobby = stage === "menu";
  const reset = () => {
    R(null);
    S("menu");
  };
  return (
    <main className="arcade">
      <section className="machine">
        <div className="machinehead">
          <b>▲ {run ? "FLOOR " + run.floor : "DOUBLEG • 10"}</b>
          {a ? (
            <L to="/hub">{a.balance} GG ↗</L>
          ) : (
            <L to="/login">Practice · Sign in for GG ↗</L>
          )}
        </div>
        <h3>{work ? "Workshop" : "Contract Chaos"}</h3>
        {lobby && !work && <Raid a={a} />}
        {msg && <p role="status">{msg}</p>}
        {msg && a && (
          <button
            className="btn"
            disabled={busy}
            onClick={async () => {
              const data = await send({});
              if (data) {
                R(null);
                S("menu");
                T("");
              }
            }}
          >
            Reconnect and check saved floor
          </button>
        )}
        {lobby &&
          a?.active &&
          ["play", "won"].includes(a.active.phase) &&
          Date.now() / 1000 - a.active.at >= 900 && (
            <p>This run expired after 15 minutes. Start another shift.</p>
          )}
        {lobby && <L to="/lab">Try Contract Lab ↗</L>}
        {stage === "proof" ? (
          <>
            <p>
              {busy
                ? "Yuki is checking your run…"
                : "Replay awaiting verification. Check your connection or reload to recover the last saved floor."}
            </p>
            <button
              className="btn"
              disabled={busy}
              onClick={() => act("finish", { keys: pending })}
            >
              Retry verification
            </button>
          </>
        ) : (
          <>
            <div className="reels">
              {names(current).map((label, i) => (
                <div key={i}>
                  <small>
                    {["Job", "Target", "Floor", "Threat", "Twist"][i]}
                  </small>
                  {work && lobby ? (
                    <Picker
                      aria-label={
                        ["Job", "Target", "Floor", "Threat", "Twist"][i]
                      }
                      value={code[i]}
                      onChange={(e) =>
                        C(code.slice(0, i) + e.target.value + code.slice(i + 1))
                      }
                    >
                      {lists[i].map((x, j) => (
                        <option key={x} value={j}>
                          {x}
                        </option>
                      ))}
                    </Picker>
                  ) : (
                    <b>{label}</b>
                  )}
                </div>
              ))}
            </div>
            {lobby ? (
              <>
                <p>
                  Choose your partner · Every three verified clears unlock
                  another. Daily shifts use Yuki.
                </p>
                <div className="squad">
                  {crew.map(([n], i) => (
                    <button
                      key={n}
                      disabled={!!a && i * 3 > (a.stats.wins || 0)}
                      aria-pressed={hero === i}
                      onClick={() => B(i)}
                    >
                      <img src={"/" + n + ".webp"} />
                      {n}
                    </button>
                  ))}
                </div>
                <p>
                  <strong>{powers[hero]}</strong> · {ability[hero]}
                </p>
                <div className="row">
                  <button
                    disabled={busy}
                    className="btn orange"
                    onClick={() =>
                      act("launch", {
                        mode: work ? "workshop" : "shift",
                        code,
                        hero,
                      })
                    }
                  >
                    {work ? "Test build" : "Roll a shift"}
                  </button>
                  {!work && (
                    <button
                      className="btn"
                      disabled={busy}
                      onClick={() => act("launch", { mode: "daily", hero: 0 })}
                    >
                      Daily challenge
                    </button>
                  )}
                  <L c="btn" to={work ? "/contracts" : "/workshop"}>
                    {work ? "Arcade" : "Build a contract"}
                  </L>
                </div>
                {a?.active &&
                  ["play", "won"].includes(a.active.phase) &&
                  Date.now() / 1000 - a.active.at < 900 && (
                    <p>
                      <button
                        onClick={() => {
                          R(a.active);
                          S(a.active.phase === "play" ? "ready" : "won");
                        }}
                      >
                        ↻ Resume floor {a.active.floor} · New shifts replace
                        your current run
                      </button>
                    </p>
                  )}
                {work ? (
                  <>
                    <p>
                      Workshop clears prove a build works. Play ranked shifts
                      for currency. Copy a link or publish after a verified
                      clear.
                    </p>
                    <div className="row">
                      <button
                        onClick={() => {
                          let list = saved.includes(code)
                            ? saved.filter((v) => v !== code)
                            : [code, ...saved];
                          V(list);
                          try {
                            localStorage.setItem("chaos", JSON.stringify(list));
                          } catch {}
                        }}
                      >
                        {saved.includes(code) ? "★ Saved" : "☆ Save locally"}
                      </button>
                      <button
                        onClick={() =>
                          prompt(
                            "Copy build link",
                            location.origin + "/workshop?build=" + code,
                          )
                        }
                      >
                        Share build
                      </button>
                    </div>
                    {saved.map((c) => (
                      <button key={c} className="build" onClick={() => C(c)}>
                        {names(c).join(" · ")}
                      </button>
                    ))}
                    {a && (
                      <>
                        <h4>Community picks</h4>
                        {a.builds.map(([c, tag, likes, liked]) => (
                          <div className="row build" key={c}>
                            <button
                              onClick={() => {
                                C(c);
                                scrollTo(0, 0);
                              }}
                            >
                              {names(c).join(" · ")} by {tag}
                            </button>
                            <button
                              onClick={() => send({ action: "star", code: c })}
                            >
                              {liked ? "★" : "☆"} {likes}
                            </button>
                          </div>
                        ))}
                        <L to="/community">
                          Missing a component? Pitch it to Yuki ↗
                        </L>
                      </>
                    )}
                  </>
                ) : (
                  <p>
                    Reach the lift before time runs out. Bosses every five
                    floors. Bank your GG or risk the pot.{" "}
                    <L to="/hub">See rewards ↗</L>
                  </p>
                )}
              </>
            ) : stage === "rolling" ? (
              <p>Printing contract…</p>
            ) : stage === "ready" ? (
              <>
                <p>
                  {dates[rarity(current)]} · {explain[+current[0]]}{" "}
                  {threat[+current[3]]}. Then return to the lift.
                </p>
                {run.version === 10 && (
                  <p>
                    Grab the cyan + for{" "}
                    {
                      ["a shield", "turbo speed", "a heart and skill recharge"][
                        run.seed % 3
                      ]
                    }
                    .{" "}
                    {run.floor >= 3
                      ? "Watch for a row of warning lights. Dash before they turn red!"
                      : ""}
                  </p>
                )}
                <p>
                  Move with WASD or drag the pad. Dash through shelves with
                  Space. Use E for {powers[run.hero]}. Avoid red tiles.
                </p>
                <div className="row">
                  <button
                    className="btn orange"
                    onClick={() => {
                      S("live");
                      scrollTo(0, 0);
                    }}
                  >
                    Clock in
                  </button>
                  <button onClick={reset}>Back</button>
                </div>
              </>
            ) : (
              <>
                <h4>
                  {stage === "won"
                    ? "Floor cleared!"
                    : stage === "lost"
                      ? "Shift over · Pot lost"
                      : "Banked " + (run.paid ?? 0) + " GG"}{" "}
                  · {run.points} pts
                </h4>
                {(stage === "won" || stage === "lost") && (
                  <p className="quote5">
                    <img alt="" src={"/" + crew[run.hero][0] + ".webp"} />
                    {lines[voice]}
                  </p>
                )}
                {stage === "won" && !run.custom && a?.raid && (
                  <>
                    <div className="medal5">
                      ✦ +{run.floor % 5 === 0 ? 5 : 1} team damage
                    </div>
                    <Raid a={a} />
                  </>
                )}
                {stage === "won" && run.custom && a && (
                  <button
                    className="btn orange"
                    onClick={() => send({ action: "publish", code: run.code })}
                  >
                    Publish verified build
                  </button>
                )}
                {stage === "won" && !run.custom && (
                  <>
                    <button
                      className="btn orange"
                      disabled={busy}
                      onClick={() => act("bank")}
                    >
                      {a ? "Bank " + run.pot + " GG" : "Finish practice"}
                    </button>
                    <p>
                      Or pick a perk and risk the pot on floor {run.floor + 1}
                    </p>
                    <div className="row">
                      {run.offers.map((i) => (
                        <button
                          key={i}
                          className="build"
                          disabled={busy}
                          onClick={() => act("next", { perk: i })}
                        >
                          <strong>{perks[i]}</strong>
                          <br />
                          {hints[i]}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <p>
                  <button
                    onClick={() =>
                      prompt(
                        "Share result",
                        "Contract Chaos · Floor " +
                          run.floor +
                          " · " +
                          run.points +
                          " pts " +
                          location.origin +
                          "/workshop?build=" +
                          current,
                      )
                    }
                  >
                    Share result ↗
                  </button>{" "}
                  · <button onClick={reset}>Return to lobby</button>
                </p>
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}

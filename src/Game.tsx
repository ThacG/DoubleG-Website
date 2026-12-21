import React, { useState, useEffect, useRef } from "react";
import {
  Dice5,
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Share2,
  Trophy,
  Volume2,
  VolumeX,
  Star,
} from "lucide-react";
import "./game.css";
const jobs = ["Collect", "Rescue", "Rush"],
  targets = ["🐔 Chicken", "🍎 Apple", "🥛 Milk", "🍌 Banana", "🧸 Bear"],
  enemies = ["🦖 T-Rex", "🛒 Cart", "👻 Ghost"];
const roll = () => [
  Math.floor(Math.random() * 3),
  Math.floor(Math.random() * 5),
  Math.floor(Math.random() * 3),
];
const read = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def;
  } catch {
    return def;
  }
};
function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}
const distance = (a, b) =>
  Math.abs((a % 5) - (b % 5)) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5));
const moves = [-5, -1, 5, 1];
export function Game() {
  const code = new URLSearchParams(location.search).get("roll");
  const [r, R] = useState(() =>
    /^[0-2][0-4][0-2]$/.test(code || "")
      ? code.split("").map(Number)
      : [0, 0, 0],
  );
  const [phase, P] = useState("ready"),
    [floor, F] = useState(1),
    [score, S] = useState(0),
    [best, B] = useState(() => read("best", 0)),
    [map, M] = useState(null),
    [msg, N] = useState(""),
    [mute, U] = useState(false),
    [favs, V] = useState(() => read("favs", [])),
    audio = useRef(null),
    timer = useRef(null);
  function sound(freq) {
    if (mute || !window.AudioContext) return;
    try {
      let ctx = (audio.current ??= new AudioContext()),
        osc = ctx.createOscillator(),
        vol = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "triangle";
      osc.connect(vol);
      vol.connect(ctx.destination);
      vol.gain.setValueAtTime(0.18, ctx.currentTime);
      vol.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
    } catch {}
  }
  useEffect(
    () => () => {
      clearInterval(timer.current);
      audio.current?.close();
    },
    [],
  );
  function spin() {
    sound(180);
    P("rolling");
    N("");
    let ticks = 0;
    timer.current = setInterval(() => {
      R(roll());
      if (++ticks === 10) {
        clearInterval(timer.current);
        P("ready");
        sound(780);
      }
    }, 72);
  }
  function play() {
    sound(510);
    M({
      p: 22,
      e: 12,
      turn: 0,
      left: (r[0] === 2 ? 15 : r[0] === 1 ? 19 : 24) - Math.min(3, floor - 1),
      items:
        r[0] === 0
          ? [0, 4, 14]
          : r[0] === 1
            ? [0, 4]
            : [Math.random() < 0.5 ? 0 : 4],
      hearts: 2,
    });
    P("playing");
    N("Collect every target, then return to the lift.");
  }
  function step(delta) {
    if (phase !== "playing") return;
    let { p, e, turn, left, items, hearts } = map;
    if (p + delta < 0 || p + delta >= 25 || distance(p, p + delta) !== 1)
      return;
    p += delta;
    turn++;
    left--;
    let hit = p === e;
    let found = items.includes(p);
    items = items.filter((x) => x !== p);
    if (p === 22 && !items.length) {
      const next = score + 100 * floor + left * 10 + hearts * 25;
      S(next);
      sound(920);
      P("won");
      N("Floor cleared! Take the points or risk them on another shift.");
      return;
    }
    let candidates = moves
      .map((d) => e + d)
      .filter((i) => i >= 0 && i < 25 && distance(i, e) === 1);
    if (!hit) {
      if (r[2] === 0 && turn % 2 === 0)
        e = candidates.sort((x, y) => distance(x, p) - distance(y, p))[0];
      if (r[2] === 1) e = e < 14 ? e + 1 : 10;
      if (r[2] === 2 && turn % 3 === 0) e = map.p;
    }
    hit = hit || e === p;
    if (hit) {
      hearts--;
      e = 12;
      if (e === p) e = 2;
    }
    M({ p, e, turn, left, items, hearts });
    if (!left || !hearts) {
      P("lost");
      sound(82);
      N(
        !left
          ? "The lift closed. Shift points lost!"
          : "Caught twice. Shift points lost!",
      );
      return;
    }
    sound(hit ? 105 : found ? 730 : 310);
    N(
      hit
        ? "Ouch! One more hit ends the shift."
        : !items.length
          ? "All clear! Return to the green lift."
          : found
            ? "Got one! Keep moving."
            : "",
    );
  }
  useEffect(() => {
    function key(e) {
      let i = ["ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].indexOf(
        e.key,
      );
      if (i < 0) i = ["w", "a", "s", "d"].indexOf(e.key.toLowerCase());
      if (i !== -1 && phase === "playing") {
        e.preventDefault();
        step(moves[i]);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function reset() {
    if (phase === "won" && score > best) {
      B(score);
      save("best", score);
    }
    S(0);
    F(1);
    P("ready");
    N("");
  }
  let id = r.join(""),
    values = [jobs[r[0]], targets[r[1]], enemies[r[2]]],
    playing = phase === "playing";
  return (
    <section className="arcade">
      <div className="machine">
        <div className="machinehead">
          <b>▲ FLOOR {String(floor).padStart(2, "0")}</b>
          <span>
            <Trophy size={17} /> Best {best} · {score} pts
          </span>
          <button aria-label="Toggle sound" onClick={() => U(!mute)}>
            {mute ? <VolumeX /> : <Volume2 />}
          </button>
        </div>
        <h3>Contract rush!</h3>
        {!playing ? (
          <>
            <div className="slots">
              {values.map((v, i) => (
                <div key={i}>
                  <small>{["Task", "Target", "Threat"][i]}</small>
                  <span>{i ? v.split(" ")[0] : ["📦", "🛟", "⚡"][r[0]]}</span>
                  {i ? v.split(" ")[1] : v}
                </div>
              ))}
            </div>
            <p aria-live="polite">
              {msg ||
                [
                  "Collect three targets",
                  "Rescue two targets",
                  "Grab one target in fewer moves",
                ][r[0]] + " and reach the green lift. Two hits and you’re out."}
            </p>
            <div className="row">
              {phase === "won" ? (
                <>
                  <button className="btn" onClick={reset}>
                    Bank {score} points
                  </button>
                  <button
                    className="btn orange"
                    onClick={() => {
                      F(floor + 1);
                      spin();
                    }}
                  >
                    Risk another floor
                  </button>
                </>
              ) : phase === "lost" ? (
                <button className="btn orange" onClick={reset}>
                  New shift
                </button>
              ) : (
                <>
                  <button
                    className="btn"
                    disabled={phase === "rolling"}
                    onClick={spin}
                  >
                    <Dice5 />
                    Roll contract
                  </button>
                  <button
                    className="btn orange"
                    disabled={phase === "rolling"}
                    onClick={play}
                  >
                    Start shift
                  </button>
                </>
              )}
            </div>
            {phase === "ready" && (
              <>
                <div className="row extras">
                  <button
                    onClick={() => {
                      let list = favs.includes(id)
                        ? favs.filter((x) => x !== id)
                        : [id, ...favs];
                      V(list);
                      save("favs", list);
                    }}
                  >
                    <Star fill={favs.includes(id) ? "orange" : "none"} />
                    {favs.includes(id) ? "Saved" : "Save roll"}
                  </button>
                  <button
                    onClick={async () => {
                      let url =
                        location.origin +
                        (import.meta.env.VITE_SUPABASE_URL
                          ? "/contracts?roll=" + id
                          : "/?roll=" + id + "#/contracts");
                      try {
                        await navigator.clipboard.writeText(url);
                        N("Contract link copied!");
                      } catch {
                        prompt("Copy your contract", url);
                      }
                    }}
                  >
                    <Share2 />
                    Share
                  </button>
                </div>
                {favs.length > 0 && (
                  <select
                    aria-label="Saved contracts"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        R(e.target.value.split("").map(Number));
                        N("");
                      }
                    }}
                  >
                    <option value="">Saved contracts on this device</option>
                    {favs.map((k) => (
                      <option key={k} value={k}>
                        {jobs[k[0]]} · {targets[k[1]]} · {enemies[k[2]]}
                      </option>
                    ))}
                  </select>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <div className="hud">
              {map.left} moves · {map.items.length} left ·{" "}
              {"❤️".repeat(map.hearts)}
            </div>
            <p>
              {
                [
                  "T-Rex chases every second move.",
                  "Cart sweeps across the middle row.",
                  "Ghost jumps to your last square every third move.",
                ][r[2]]
              }
            </p>
            <div className="board">
              {Array.from({ length: 25 }, (_, i) => (
                <button
                  key={i}
                  aria-label={"Square " + (i + 1)}
                  className={
                    (map.p === i ? "player " : i === 22 ? "lift " : "") +
                    (distance(i, map.p) === 1 ? "near" : "")
                  }
                  onClick={() => step(i - map.p)}
                >
                  {map.p === i
                    ? "🧑‍🔧"
                    : map.e === i
                      ? enemies[r[2]].split(" ")[0]
                      : map.items.includes(i)
                        ? targets[r[1]].split(" ")[0]
                        : i === 22
                          ? "🛗"
                          : ""}
                </button>
              ))}
            </div>
            <p aria-live="polite">
              {msg || "Use arrow keys or tap a lit square."}
            </p>
            <div className="row">
              {[ArrowLeft, ArrowUp, ArrowDown, ArrowRight].map((Icon, i) => (
                <button
                  className="btn"
                  key={i}
                  aria-label={["Left", "Up", "Down", "Right"][i]}
                  onClick={() => step([-1, -5, 5, 1][i])}
                >
                  <Icon />
                </button>
              ))}
            </div>
            <button
              className="extras"
              onClick={() => {
                P("lost");
                N("Shift ended.");
              }}
            >
              End shift
            </button>
          </>
        )}
      </div>
    </section>
  );
}

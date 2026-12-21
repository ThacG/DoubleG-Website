import React, { useState, useEffect } from "react";
import { fx } from "./Sound";
export function Hunt() {
  const [n, N] = useState(0),
    [found, F] = useState(() => {
      try {
        return localStorage.getItem("egg5") === "1";
      } catch {
        return false;
      }
    });
  const items = ["🐔", "🍎", "🥛", "🥚"];
  function tap() {
    fx(["bird", "ding", "doors", "rare"][n]);
    if (n === 3) {
      F(true);
      try {
        localStorage.setItem("egg5", "1");
      } catch {}
    }
    N((n + 1) % 4);
  }
  return (
    <div className="hunt5" data-step={n}>
      <button
        onClick={tap}
        title="Catch the runaway groceries"
        aria-label={"Catch " + ["chicken", "apple", "milk", "egg"][n]}
      >
        <span key={n}>{items[n]}</span>
      </button>
      <b aria-live="polite">
        {n ? "Catch " + (n + 1) + "/4" : found ? "★ Golden egg" : "Catch me!"}
      </b>
    </div>
  );
}
export function Lift({ path }) {
  const last = React.useRef(path),
    [show, S] = useState(false);
  useEffect(() => {
    if (last.current === path) return;
    last.current = path;
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      path.startsWith("/crew/")
    ) {
      S(false);
      return;
    }
    S(true);
    fx("doors");
    const t = setTimeout(() => S(false), 520);
    return () => clearTimeout(t);
  }, [path]);
  return show ? (
    <div key={path} className="lift5" aria-hidden="true">
      <i />
      <i />
    </div>
  ) : null;
}
export function Raid({ a }) {
  const r = a?.raid;
  if (!r) return null;
  return (
    <section className="raid5">
      <div>
        <small>WEEKLY RAID · {r.players} CONTRIBUTORS</small>
        <strong>{r.name}</strong>
      </div>
      <b>{r.total >= r.goal ? "Defeated!" : r.goal - r.total + " HP"}</b>
      <progress
        aria-label="Team damage"
        value={Math.min(r.total, r.goal)}
        max={r.goal}
      />
      <span>
        {r.total} team hits · {r.mine} yours ·{" "}
        {a.stats.lastClear >= a.day - 1 ? a.stats.streak : 0} day streak
      </span>
      <details>
        <summary>How to earn 250 GG</summary>Clear a verified Shift or Daily
        floor for one hit. Boss floors count for five. At 100 team hits, each
        contributor gets 250 GG once, including late joiners. Resets Monday UTC.
        Check /raid in Discord.
      </details>
    </section>
  );
}

// Tiny walkie-talkie mascots, drawn in layers so the eyes and mouth move independently.
const styles = {
  Yuki: ["#eeeaff", "#468bff", "◆"],
  Atlas: ["#392e52", "#ce95ff", "✦"],
  Nova: ["#30243b", "#ff8625", "⚡"],
  Mira: ["#ff82af", "#ff477d", "★"],
  Echo: ["#221e3c", "#eb495d", "×"],
  Sage: ["#ddd7ec", "#54c095", "❧"],
  Isla: ["#15354a", "#ffca39", "="],
};
export function Avatar({ name, mood }) {
  const [hair, accent, pin] = styles[name],
    skin = name === "Sage" ? "#b66e49" : "#ffe0c9",
    glasses = name === "Sage" || name === "Atlas";
  return (
    <svg viewBox="0 0 100 100" className="sprite5" aria-hidden="true">
      <circle cx="50" cy="50" r="47" fill={accent} />
      <g stroke="#141534" strokeWidth="3" strokeLinejoin="round">
        <path
          d={
            ["Mira", "Isla", "Echo"].includes(name)
              ? "M6 78Q0 7 50 7Q99 3 94 78Q88 89 72 88H26Z"
              : "M10 61Q0 14 40 11L36 3L54 10L73 2L69 11Q98 17 89 65Z"
          }
          fill={hair}
        />
        <path d="M23 88Q50 58 77 88Q51 106 23 88Z" fill={accent} />
        <path d="M16 43Q46 0 84 42V59Q84 81 50 82Q16 81 16 59Z" fill={skin} />
        <path
          d={
            name === "Echo"
              ? "M12 53Q6 8 50 9T88 53L80 40H52L48 31L46 40H20Z"
              : "M12 57Q7 12 46 9Q89 5 89 56L67 29L71 44L52 33L40 49L42 33L24 48L25 38Z"
          }
          fill={hair}
        />
        <g className="blink5">
          {[34, 66].map((x) => (
            <g key={x}>
              {mood === 2 ? (
                <path
                  d={`M${x - 7} 58 q7 -12 14 0`}
                  fill="none"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <ellipse
                    cx={x}
                    cy="55"
                    rx={mood === 3 ? 6 : 5}
                    ry={mood === 3 ? 9 : 7}
                    fill={accent}
                  />
                  <circle
                    cx={x + 1}
                    cy="52"
                    r="2.6"
                    stroke="none"
                    fill="white"
                  />
                </>
              )}
              {glasses && (
                <rect
                  x={x - 12}
                  y="46"
                  width="24"
                  height="19"
                  rx={name === "Sage" ? 10 : 5}
                  strokeWidth="2"
                  fill="none"
                />
              )}
            </g>
          ))}
        </g>
        {glasses && <path d="M46 52h8" />}
        <g fill="#f7887b" opacity=".6" stroke="none">
          <ellipse cx="25" cy="65" rx="6" ry="3" />
          <ellipse cx="75" cy="65" rx="6" ry="3" />
        </g>
        <path
          className="lip5"
          d={
            [
              "M44 69Q50 74 56 69",
              "M44 71L56 68",
              "M42 68h16Q50 82 42 68",
              "M45 70q5 -6 10 0q-5 9 -10 0",
            ][mood]
          }
          strokeWidth="2.4"
          fill="#b84b68"
        />
        <text x="15" y="39" strokeWidth="1" fill={accent} fontSize="19">
          {pin}
        </text>
      </g>
    </svg>
  );
}

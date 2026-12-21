import React, { useEffect, useRef, useState } from "react";
import {
  make,
  step,
  hazard,
  dirs,
  center,
  alphabet,
  powers,
  lists,
} from "./engine.mjs";
const palettes = [
  "#00699e",
  "#317685",
  "#795ac0",
  "#425984",
  "#84522e",
  "#0c7080",
  "#995637",
  "#525389",
  "#9b4646",
  "#38576c",
];
const ink = "#081427";
export function paint(c, s, skin, blips, clock) {
  const box = (x, y, w, h, colour, r = 0) => {
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const oval = (x, y, w, h, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  };
  const label = (txt, x, y, size, col) => {
    c.fillStyle = col;
    c.font = "900 " + size + "px sans-serif";
    c.textAlign = "center";
    c.fillText(txt, x, y);
  };
  c.setTransform(4, 0, 0, 4, 0, 0);
  box(0, 0, 240, 176, ink);
  if (s.inv > 18 && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    c.translate(Math.sin(clock * 80), Math.cos(clock * 70));
  for (let i = 0; i < 165; i++) {
    const { x, y } = center(i);
    box(x - 8, y - 8, 16, 16, palettes[s.room]);
    box(x - 8, y - 8, 15.6, 15.6, i % 2 ? "#ffffff0e" : "#0001");
    const risk = hazard(s, i);
    if (risk) {
      box(x - 8, y - 8, 16, 16, risk === 2 ? "#fc4044" : "#ffb62488");
      label("!", x, y + 4, 11, "white");
    }
    if (s.room === 3 && y >= 72 && y <= 104)
      label("»", x, y + 4, 10, "#ffcb46");
  }
  if (s.room === 5) box(0, 110, 240, 66, "#28c7fe66");
  for (const i of s.walls) {
    const { x, y } = center(i);
    box(x - 7, y - 6, 15, 16, "#09173466", 2);
    box(x - 7, y - 9, 14, 16, ink, 2);
    box(x - 6, y - 8, 12, 11, "#52718e", 1);
    box(x - 6, y - 8, 12, 2, "#c7d9ea");
    box(x - 6, y, 12, 2, "#bdd0e5");
    for (let j = 0; j < 3; j++) {
      box(
        x - 5 + 4 * j,
        y - 5,
        3,
        5,
        ["#ff8651", "#5bdad6", "#ffda73", "#dedbff"][(i + j + s.room) % 4],
      );
      box(x - 5 + 4 * j, y - 4, 3, 1, "#fff8");
    }
  }
  const { x, y } = s.exit;
  box(x - 11, y - 11, 22, 19, ink, 2);
  box(x - 10, y - 10, 20, 17, s.items.length ? "#9fb3cd" : "#46ffa5", 1);
  box(x - 8, y - 8, 16, 13, "#142334");
  box(x - 7, y - 8, s.items.length ? 6 : 2, 13, "#93abc4");
  box(
    x + (s.items.length ? 1 : 5),
    y - 8,
    s.items.length ? 6 : 2,
    13,
    "#93abc4",
  );
  label("LIFT", x, y - 11, 5, "white");
  function token(o, k) {
    const { x, y } = o;
    oval(x, y + 6, 7, 2, "#08142755");
    c.save();
    c.translate(x, y + Math.sin(clock * 4 + x));
    oval(0, 0, 8, 8, "#ffda3b55");
    oval(0, 0, 6, 6, ink);
    oval(
      0,
      0,
      5,
      5,
      [
        "white",
        "#63cbff",
        "#ffaacb",
        "#fbce35",
        "#cb805b",
        "#fe5145",
        "white",
        "#efb85d",
        "#44e9c3",
        "#ffda40",
      ][k],
    );
    if (k === 0) {
      oval(0, -5, 2, 2, "#fc4455");
      oval(-2, -1, 0.7, 1, ink);
      oval(2, -1, 0.7, 1, ink);
      box(-1.5, 1, 3, 2, "orange");
    } else
      label(["", "F", "•", "K", "B", "A", "M", "P", "+", "B"][k], 0, 2, 6, ink);
    c.restore();
  }
  for (const o of s.items) {
    if (s.job === 3) oval(o.x, o.y, 32, 32, "#ffee7744");
    token(o, s.target);
  }
  function monster(e) {
    if (e.k === 3 && !e.awake) return token(e, s.target);
    c.save();
    c.translate(e.x, e.y);
    if (e.big) c.scale(1.5, 1.5);
    oval(0, 6, 8, 2, "#09102166");
    c.translate(0, Math.sin(clock * 7 + e.x) * 0.7);
    const col =
      s.hero === 0 && s.active
        ? "#93edff"
        : [
            "#91a351",
            "#fa6c42",
            "#8997b0",
            "#f177ac",
            "#308eff",
            "#cfb7ff",
            "#faf3e2",
            "#ad63de",
            "#ed6b86",
            "#d9c26d",
          ][e.k];
    box(-7, -7, 14, 13, ink, 4);
    box(-6, -6, 12, 10, col, 3);
    if (!e.k) {
      for (let i = 0; i < 4; i++) box(-7 + i * 3, -8, 2, 3, "#53683d", 1);
      box(-6, 0, 14, 5, ink, 2);
      for (let j = 0; j < 4; j++) box(-4 + j * 3, 0, 1.5, 2, "white");
      if (s.t % 60 > 47) label("!", 0, -10, 7, "#ffcf32");
    }
    if (e.k === 6) oval(0, -7, 3, 2, "#ea3031");
    if (e.k === 1 || e.k === 8) {
      box(-9, -6, 18, 2, "#ccd2db");
      oval(-4, 6, 2, 2, ink);
      oval(4, 6, 2, 2, ink);
    }
    if (e.k === 4) box(-6, -7, 14, 3, ink);
    for (let sign of [-1, 1]) {
      oval(sign * 3, -2, 2.1, 1.8, ink);
      oval(sign * 3, -2, 1, 1, "#ff5f45");
    }
    if (e.big) label("BOSS", 0, -10, 4, "#ffeb4e");
    c.restore();
  }
  if (s.cart) monster({ ...s.cart, k: 1 });
  s.enemies.forEach(monster);
  if (s.hero === 3 && s.active)
    oval(s.barrier.x, s.barrier.y, 38, 38, "#ffaff966");
  const a = s.player;
  if (s.mod === 2 || (s.room === 1 && s.t % 90 > 49)) {
    const g = c.createRadialGradient(a.x, a.y, 26, a.x, a.y, 84);
    g.addColorStop(0, "#04092100");
    g.addColorStop(1, "#040921ee");
    box(0, 0, 240, 176, g);
  }
  if (s.active && s.hero === 1)
    for (const o of [...s.items, s.exit]) {
      c.strokeStyle = "#ffe441";
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(o.x, o.y);
      c.stroke();
    }
  c.save();
  c.translate(a.x, a.y);
  if (s.inv || s.active) oval(0, 0, 11, 11, "#82faff99");
  oval(0, 6, 8, 2, "#03101a88");
  for (let j of [-1, 1])
    box(j * 3 - 2, 3 + j * Math.sin(clock * 14), 4, 4, ink, 1);
  box(-6, -8, 12, 14, ink, 3);
  box(-5, -6, 10, 7, "#ffd066", 2);
  const hat = skin ? "#f756ae" : "#1b66ff";
  box(-5, 1, 10, 4, hat);
  box(-6, -10, 12, 6, hat, 2);
  box(-7, -6, 14, 2, "#94faff");
  label("GG", 0, -6, 3, "white");
  for (let j of [-1, 1]) oval(j * 2, -2, 0.7, 1, ink);
  if (s.carry && s.job === 1) token({ x: 0, y: -16 }, s.target);
  c.restore();
  for (const b of blips) {
    c.save();
    c.globalAlpha = Math.min(1, (b.end - clock) * 3);
    label(
      b.msg,
      Math.max(22, Math.min(216, b.x)),
      Math.max(10, b.y - 24 + (b.end - clock) * 16),
      7,
      "#fff668",
    );
    c.restore();
  }
}
export function Floor({ run, finish, skin }) {
  const board = useRef(null),
    move = useRef({ dir: 0, dash: false, power: false }),
    [hud, H] = useState(null),
    [paused, P] = useState(false),
    pause = useRef(false),
    [mute, M] = useState(false),
    quiet = useRef(false),
    audio = useRef(null);
  function unlock() {
    if (!audio.current && window.AudioContext)
      audio.current = new AudioContext();
    audio.current?.resume();
  }
  useEffect(() => {
    const s = make(run),
      c = board.current.getContext("2d"),
      press = new Set(),
      m = move.current;
    let log = "",
      last = performance.now(),
      id,
      blips = [];
    function beep(freq, len = 0.12) {
      const ctx = audio.current;
      if (!ctx || quiet.current) return;
      let osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "triangle";
      gain.gain.value = 0.07;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + len);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + len);
    }
    function key(e) {
      let k = e.key.toLowerCase();
      if (
        ![
          "arrowup",
          "arrowdown",
          "arrowright",
          "arrowleft",
          "w",
          "a",
          "s",
          "d",
          " ",
          "e",
        ].includes(k)
      )
        return;
      e.preventDefault();
      if (e.type === "keydown") {
        press.add(k);
        if (!e.repeat) {
          unlock();
          if (k === " ") m.dash = true;
          if (k === "e") m.power = true;
        }
      } else press.delete(k);
    }
    function hide() {
      press.clear();
      m.dir = 0;
      pause.current = true;
      P(true);
    }
    function loop(now) {
      if (pause.current) last = now;
      if (now - last >= 1000 / 12) {
        last += 1000 / 12;
        if (now - last > 250) last = now;
        const held = (l, r) => Number(press.has(l) || press.has(r));
        const dx = held("d", "arrowright") - held("a", "arrowleft"),
          dy = held("s", "arrowdown") - held("w", "arrowup");
        const k =
          alphabet[
            (m.dir || dirs.findIndex(([x, y]) => x === dx && y === dy)) +
              (m.dash ? 9 : 0) +
              (m.power ? 18 : 0)
          ];
        m.dash = m.power = false;
        log += k;
        step(s, k);
        if (s.t % 6 === 0)
          beep(
            [131, 165, 196, 220, 196, 165, 147, 110][Math.floor(s.t / 6) % 8] *
              (s.max - s.t < 90 ? 2 : 1),
            0.2,
          );
        for (const msg of s.events) {
          beep(msg === "OUCH!" ? 90 : 690);
          blips.push({ ...s.player, msg, end: now / 1000 + 0.72 });
        }
        H({ ...s });
        if (s.done) {
          finish(log, s);
          return;
        }
      }
      blips = blips.filter((b) => b.end > now / 1000);
      paint(c, s, skin, blips, now / 1000);
      id = requestAnimationFrame(loop);
    }
    id = requestAnimationFrame(loop);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", hide);
    return () => {
      cancelAnimationFrame(id);
      audio.current?.close();
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", hide);
    };
  }, []);
  function stick(e) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const b = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2;
    move.current.dir =
      Math.hypot(x, y) < 7
        ? 0
        : 1 + ((Math.round((Math.atan2(y, x) * 4) / Math.PI) + 8) % 8);
  }
  const s = hud || make(run);
  return (
    <section className="cab live">
      <div className="scoreline">
        <b>
          F{s.floor} {s.boss ? "BOSS" : ""}
        </b>
        <span style={{ color: "#ff718a" }}>{"♥".repeat(s.hp)}</span>
        <b>{Math.ceil((s.max - s.t) / 12)}s</b>
        <button
          onClick={() => {
            unlock();
            quiet.current = !mute;
            M(!mute);
          }}
        >
          {mute ? "Unmute" : "Sound on"}
        </button>
        <button
          onClick={() => {
            pause.current = !paused;
            P(!paused);
          }}
        >
          {paused ? "Resume" : "Pause"}
        </button>
      </div>
      <p aria-live="polite">
        {paused
          ? "Paused • resume within 15 minutes"
          : !s.items.length
            ? "Back to the green lift!"
            : s.job === 3
              ? "Stay inside the circle • " +
                Math.ceil((108 - s.guard) / 12) +
                "s"
              : s.job === 1 && s.carry
                ? "Deliver to lift"
                : lists[0][s.job] +
                  " • " +
                  lists[1][s.target] +
                  " × " +
                  s.items.length}{" "}
        · {lists[4][s.mod]}
      </p>
      <canvas
        ref={board}
        width="960"
        height="704"
        aria-label="Contract Chaos playfield"
      />
      <div className="pad">
        <button
          className="stick"
          aria-label="Drag to move"
          onPointerDown={(e) => {
            unlock();
            e.currentTarget.setPointerCapture(e.pointerId);
            stick(e);
          }}
          onPointerMove={stick}
          onLostPointerCapture={() => (move.current.dir = 0)}
        >
          ✥
        </button>
        <button
          onPointerDown={() => {
            unlock();
            move.current.dash = true;
          }}
        >
          Dash
          <br />
          {s.dash ? Math.ceil(s.dash / 12) + "s" : "Space"}
        </button>
        <button
          onPointerDown={() => {
            unlock();
            move.current.power = true;
          }}
        >
          {powers[s.hero]}
          <br />
          {s.skill ? Math.ceil(s.skill / 12) + "s" : "E"}
        </button>
      </div>
      <small>Drag the pad or use WASD · Dash breaks shelves</small>
    </section>
  );
}

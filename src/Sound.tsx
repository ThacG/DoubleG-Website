import React, { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX, Play, Pause } from "lucide-react";
export const lines = {
  yuki0:
    "Welcome to Double G. I'm Yuki. If the lift starts growling, take the stairs.",
  yuki1:
    "Suggest anything you like. Except a second dinosaur. We’re still looking for the first.",
  yuki2: "You made it. Did you bring my coffee?",
  yuki3: "Well... the chicken made it.",
  atlas0:
    "Atlas here. I turn your ideas into a plan the crew can actually build.",
  atlas1: "Find the lift first. Then decide what you can carry.",
  atlas2: "Right on schedule. Next floor?",
  atlas3: "We’ll call that a rehearsal.",
  nova0: "Hey, I'm Nova! I taught a trolley to chase you. Wanna see?",
  nova1: "Try dashing past it. I think I fixed the brakes.",
  nova2: "Yes! That shortcut actually works!",
  nova3: "Okay, that’s going in the patch notes.",
  mira0: "I’m Mira. I paint the floors and hide little secrets in the scenery.",
  mira1: "See the flashing wheels? That's your cue to dodge.",
  mira2: "Beautiful. Hold that pose!",
  mira3: "That would make a lovely warning sign.",
  echo0: "Echo here. My job is to break things before you do.",
  echo1: "Two trolleys. One door. Let's test a theory.",
  echo2: "Confirmed. The lift works.",
  echo3: "Interesting. Can you do that again?",
  sage0: "I'm Sage. I look for stories hidden in the scores.",
  sage1: "Statistically, that chicken is having a fantastic day.",
  sage2: "One more for the record books.",
  sage3: "Small sample size. Try another run.",
  isla0:
    "I'm Isla. I keep the studio safe. If something feels off, tell me privately.",
  isla1: "Keep your codes to yourself. Even if the dinosaur asks nicely.",
  isla2: "Everyone accounted for. Good work.",
  isla3: "Regroup. I’ll cover the door.",
};
const levels = { music: 24, voice: 88, effect: 55 };
let enabled = false,
  track = "",
  suspended = false;
const players: Record<string, HTMLAudioElement> = {};
try {
  const s = JSON.parse(localStorage.getItem("sound5") || "{}");
  enabled = s.enabled !== false;
  for (const key in levels)
    if (Number.isFinite(s[key]) && s[key] >= 0 && s[key] <= 100)
      levels[key] = s[key];
} catch {}
function update() {
  try {
    localStorage.setItem("sound5", JSON.stringify({ ...levels, enabled }));
  } catch {}
  for (const key in players) {
    players[key].volume = levels[key] / 100;
    if (!enabled || suspended || document.hidden || !levels[key])
      players[key].pause();
  }
  if (enabled && track && (!players.music || players.music.paused))
    play(track, "music");
  dispatchEvent(new Event("mixer"));
}
function play(name, channel) {
  if (
    !enabled ||
    !levels[channel] ||
    suspended ||
    document.hidden ||
    typeof Audio === "undefined"
  )
    return;
  const p = (players[channel] ??= new Audio());
  const src =
    "/audio/" + name + ".mp3" + (channel === "voice" ? "?cast=2" : "");
  if (p.getAttribute("src") !== src) p.src = src;
  else if (channel !== "music") p.currentTime = 0;
  p.loop = channel === "music";
  p.volume = levels[channel] / 100;
  p.play().catch(() => {
    if (channel === "voice") dispatchEvent(new Event("speaker"));
  });
  if (channel === "voice") {
    p.onended =
      p.onpause =
      p.onplaying =
        () => dispatchEvent(new Event("speaker"));
  }
}
export function music(n: string) {
  track = n;
  if (!n) {
    players.music?.pause();
    return;
  }
  play(n, "music");
}
export const fx = (n) => play(n, "effect");
export const speak = (n) => play(n, "voice");
export const active = () => enabled;
export function toggleSound() {
  enabled = !enabled;
  update();
}
export function hold(on) {
  suspended = on;
  update();
}
export function Mixer({ path }) {
  const [, render] = useState(0),
    box = useRef(null);
  useEffect(() => {
    function refresh() {
      render((n) => n + 1);
    }
    function allow() {
      if (enabled && track && (!players.music || players.music.paused))
        play(track, "music");
    }
    const gestures = [
      "pointerdown",
      "pointerup",
      "click",
      "keydown",
      "touchend",
      "pageshow",
    ];
    function close(e) {
      if (!box.current?.contains(e.target)) box.current.open = false;
    }
    addEventListener("mixer", refresh);
    gestures.forEach((k) => window.addEventListener(k, allow, true));
    addEventListener("pointerdown", close);
    document.addEventListener("visibilitychange", update);
    return () => {
      removeEventListener("mixer", refresh);
      gestures.forEach((k) => window.removeEventListener(k, allow, true));
      removeEventListener("pointerdown", close);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  useEffect(() => {
    box.current.open = false;
    players.voice?.pause();
    music(
      path === "/"
        ? "homepage"
        : path.startsWith("/crew")
          ? "crew"
          : ["/contracts", "/workshop", "/lab"].includes(path)
            ? "elevator"
            : ["/hub", "/status"].includes(path) ||
                path.startsWith("/admin") ||
                path.startsWith("/account") ||
                path.startsWith("/dashboard")
              ? "dashboard"
              : "homepage",
    );
  }, [path]);
  return (
    <details
      ref={box}
      className="mix5"
      onKeyDown={(e) => {
        if (e.key === "Escape") box.current.open = false;
      }}
    >
      <summary aria-label="Sound settings" title="Sound settings">
        {enabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
      </summary>
      <div>
        <button
          aria-pressed={enabled}
          onClick={() => {
            toggleSound();
            fx("ding");
          }}
        >
          Sound · {enabled ? "On" : "Off"}
        </button>
        {Object.keys(levels).map((k) => (
          <label key={k}>
            {k === "effect" ? "Effects" : k}
            <input
              type="range"
              min="0"
              max="100"
              value={levels[k]}
              onChange={(e) => {
                levels[k] = Number(e.target.value);
                update();
              }}
            />
          </label>
        ))}
        <small>Tap a crew line to hear a preview.</small>
      </div>
    </details>
  );
}
export function Radio({ name }) {
  const [index, set] = useState(0),
    [talking, T] = useState(false);
  useEffect(() => {
    const check = () => T(!!players.voice && !players.voice.paused);
    addEventListener("speaker", check);
    return () => removeEventListener("speaker", check);
  }, []);
  const [guest, reply] = useState("");
  const key = name.toLowerCase() + index;
  function interact() {
    players.voice?.pause();
    const next = (index + 1) % 4;
    set(next);
    const buddy = {
      Yuki: "Nova",
      Nova: "Echo",
      Echo: "Mira",
      Mira: "Atlas",
      Atlas: "Sage",
      Sage: "Isla",
      Isla: "Yuki",
    }[name];
    reply(next === 3 ? buddy : "");
    if (enabled) speak(name.toLowerCase() + next);
  }
  return (
    <div className={"radio5 " + (talking ? "on" : "")}>
      <div>
        <button
          className="portrait6"
          aria-label={"Next line from " + name}
          onClick={interact}
        >
          <img alt="" src={"/" + name + ".webp"} />
        </button>
        <b>
          {new Date().getHours() < 12
            ? "Morning"
            : new Date().getHours() < 18
              ? "Afternoon"
              : "Evening"}{" "}
          radio
        </b>
        <span aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => (
            <i key={n} style={{ animationDelay: n * 0.13 + "s" }} />
          ))}
        </span>
      </div>
      <p aria-live="polite">{lines[key]}</p>
      {guest && index === 3 && (
        <button
          onClick={() => {
            if (!enabled) toggleSound();
            speak(guest.toLowerCase() + 2);
          }}
        >
          <img
            width="30"
            height="30"
            loading="lazy"
            alt=""
            src={"/" + guest + ".webp"}
          />
          {guest} · {lines[guest.toLowerCase() + 2]}
        </button>
      )}
      <div>
        <button
          onClick={() => {
            if (talking) {
              players.voice.pause();
              return;
            }
            if (!enabled) toggleSound();
            if (!levels.voice) {
              levels.voice = 88;
              update();
            }
            speak(key);
          }}
        >
          {talking ? <Pause size={15} /> : <Play size={15} />}
          {talking ? "Stop" : enabled ? "Listen" : "Enable sound & play"}
        </button>
        <button
          onClick={() => {
            players.voice?.pause();
            set((index + 1) % 4);
          }}
        >
          Next · {index + 1}/4 →
        </button>
      </div>
    </div>
  );
}

import { Picker } from "./Picker";
import { finish, isReturn } from "./authReturn.mjs";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  Dice5,
  Bot,
  Menu,
  X,
  Lightbulb,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/dm-sans/index.css";
import "./style.css";
const Public = React.lazy(() =>
  import("./Hub").then((m) => ({ default: m.Public })),
);
import "./v8.css";
function themeInit() {
  try {
    return localStorage.getItem("ggtheme") || "system";
  } catch {
    return "system";
  }
}
function Theme() {
  const [theme, set] = useState(themeInit);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme:dark)");
    const update = () => {
      document.documentElement.dataset.season =
        theme === "frost" ? "frost" : "";
      document.documentElement.dataset.theme =
        theme === "frost"
          ? "midnight"
          : theme === "system"
            ? media.matches
              ? "midnight"
              : "day"
            : theme;
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);
  return (
    <label className="theme8" title="Appearance">
      {theme === "day"
        ? "☀"
        : theme === "violet"
          ? "✦"
          : theme === "system"
            ? "◐"
            : "☾"}
      <Picker
        aria-label="Appearance"
        value={theme}
        onChange={(e) => {
          set(e.target.value);
          try {
            localStorage.setItem("ggtheme", e.target.value);
          } catch {}
        }}
      >
        <option value="system">System</option>
        <option value="day">Daylight</option>
        <option value="midnight">Midnight</option>
        <option value="violet">Violet</option>
        <option value="frost">Frost shift</option>
      </Picker>
    </label>
  );
}
const Security = React.lazy(() =>
  import("./Security").then((m) => ({ default: m.Security })),
);
const Status = React.lazy(() =>
  import("./Dashboard").then((m) => ({ default: m.Status })),
);
const PublicRoad = React.lazy(() =>
  import("./Dashboard").then((m) => ({ default: m.PublicRoad })),
);
const Portal = React.lazy(() =>
  import("./Portal").then((m) => ({ default: m.Portal })),
);
import { auth } from "./session";
const preview = !import.meta.env.VITE_SUPABASE_URL;
const invite =
  import.meta.env.VITE_DISCORD_INVITE || "https://discord.gg/p6VegkhEuH";
export const crew = [
  [
    "Yuki",
    "Community lead",
    "Bring me your wildest idea. I’ll collect the pitches, open tickets and help you find your next playtest.",
    "Try /submit_ticket in Discord or pitch an idea here.",
  ],
  [
    "Atlas",
    "Project manager",
    "I turn a good idea into a list of jobs, decide what needs to happen first and prepare it for review.",
    "If the trolley chases noise, how does a player escape?",
  ],
  [
    "Nova",
    "Gameplay programmer",
    "I work on the Luau code that makes a contract playable. I help turn the rules into things you can actually do.",
    "I’d make the trolley listen for footsteps, then stop when you stand still.",
  ],
  [
    "Mira",
    "Art director",
    "I plan the look, props and movement that make each new floor feel different.",
    "Flashing wheels give you a second to dodge the trolley.",
  ],
  [
    "Echo",
    "Game tester",
    "I look for ways to break the game before you do. I turn bug reports into tests the team can repeat.",
    "Could two trolleys block the elevator? Can a solo player still win?",
  ],
  [
    "Sage",
    "Analyst",
    "I help the team understand what happened after a playtest and keep a journal of what we learned.",
    "If nobody dodged in time, were the flashing wheels clear enough?",
  ],
  [
    "Isla",
    "Safety lead",
    "I help moderators review alerts, organise cases and keep the community safe while you share feedback.",
    "Use /new in Discord for private reports. Keep personal details out of public posts.",
  ],
];
import { Mixer, Radio, hold } from "./Sound";
import { Hunt, Lift } from "./Extras";
import "./v5.css";
const news = [
  [
    "night-shift",
    "V5 · Studio V10",
    "The crew is on the air",
    "Listen to seven crew voices, catch a runaway chicken on Home and team up against a weekly boss. Open Sound in the top bar to mix music, effects and voices. Use /raid in Discord to see how close we are.",
  ],
  [
    "studio-v9",
    "Studio",
    "Manage the crew from your phone",
    "Founders can review changes to each bot, give staff limited chat controls and track role sync. Open your private inbox for ticket updates, playtest decisions and GG rewards.",
  ],
  [
    "contract-chaos",
    "Arcade",
    "Contract Chaos opens its doors",
    "Roll five reels, dash through shelves and get back to the lift. Try a daily shift or publish a custom challenge you have cleared. GG rewards are separate from Discord chat XP.",
  ],
  [
    "first-shift",
    "Game development",
    "The supermarket shift",
    "A bird, a supermarket and 45 seconds. Our first test floor checks whether a team can find the bird and escape through the green lift. Overtime cuts the clock to 25 seconds. The checkout dinosaur is an idea for a future floor.",
  ],
  [
    "idea-factory",
    "Community",
    "From a pitch to a playtest",
    "Players can pitch an enemy, location, objective or twist. Yuki gathers the ideas and Atlas helps sort them. The founders review what should be built, and testers can report what goes wrong. Accepted ideas still need testing before release.",
  ],
  [
    "employee-ranks",
    "Discord",
    "The road to Elevator Legend",
    "By default, earn 5–10 XP for eligible chat once a minute. There’s no daily limit. The next level takes more XP each time, and any extra carries over. Level 100 earns Elevator Legend. After that, keep climbing for bragging rights.",
  ],
];
function route() {
  return (
    (location.hash.startsWith("#/")
      ? location.hash.slice(1).split("?")[0]
      : location.pathname
    ).replace(/\/+$/, "") || "/"
  );
}
export function go(p) {
  history.pushState({}, "", preview ? "/#" + p : p);
  dispatchEvent(new Event("popstate"));
  scrollTo(0, 0);
}
export function L({ to, children, c = "", ...rest }: any) {
  return (
    <a
      {...rest}
      className={c}
      href={preview ? "/#" + to : to}
      onClick={(e) => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
          e.preventDefault();
          go(to);
        }
      }}
    >
      {children}
    </a>
  );
}
export function Discord() {
  return (
    <a
      className="btn discord"
      target="_blank"
      rel="noopener noreferrer"
      href={invite}
    >
      <svg
        width="24"
        height="21"
        viewBox="0 0 24 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M5 2L9 1l.8 1.7a19 19 0 0 1 4.4 0L15 1l4 1c3 4 4 8 4 13-2 2-4 3-6 3.5L15.5 16l2-1.1-.6-.6a12 12 0 0 1-10 0l-.6.6 2.2 1.2L7 18.5C4 18 2 16 1 15 1 10 2 6 5 2Z" />
        <g fill="white">
          <ellipse cx="8" cy="10" rx="2" ry="2.5" />
          <ellipse cx="16" cy="10" rx="2" ry="2.5" />
        </g>
      </svg>
      Join Discord
    </a>
  );
}
function Brand() {
  return (
    <L to="/" c="brand">
      <img src="/logo.png" alt="" />
      DoubleG Studio
    </L>
  );
}
function Nav({ path, user }) {
  const [open, toggle] = useState(false);
  useEffect(() => toggle(false), [path]);
  useEffect(() => {
    if (!open) return;
    function close(e) {
      if (!e.target.closest?.("header nav,header .menu")) toggle(false);
    }
    function escape(e) {
      if (e.key === "Escape") {
        toggle(false);
        document.querySelector<HTMLButtonElement>("header .menu")?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <header
      onClick={(e) => {
        if ((e.target as Element).closest("a")) toggle(false);
      }}
    >
      <Brand />
      <nav className={open ? "open" : ""}>
        {[
          ["/", "Home"],
          ["/games", "Games"],
          ["/contracts", "Arcade"],
          ["/hub", "Hub"],
          ["/crew", "AI Crew"],
          ["/community", "Community"],
          ["/updates", "Updates"],
        ].map(([p, t], i) => (
          <L
            key={p}
            style={{ "--delay": i * 18 + "ms" }}
            c={(p === "/" ? path === p : path.startsWith(p)) ? "active" : ""}
            to={p}
          >
            {t}
          </L>
        ))}
      </nav>
      <Mixer path={path} />
      <Theme />
      <L c="signin" to={user ? "/account" : "/login"}>
        {user ? "My account" : "Sign in"}
        <ArrowUpRight size={19} />
      </L>
      <button
        aria-label="Toggle navigation"
        aria-expanded={open}
        className="menu"
        onClick={() => toggle(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}
function Trailer() {
  const box = React.useRef<HTMLDialogElement>(null);
  const film = React.useRef<HTMLVideoElement>(null);
  useEffect(
    () => () => {
      hold(false);
    },
    [],
  );
  return (
    <>
      <button
        className="trailerButton"
        aria-haspopup="dialog"
        onClick={() => {
          box.current.showModal();
          hold(true);
          const v = film.current;
          v.src = "/contract.mp4";
          v.play().catch(() => {});
        }}
      >
        <span aria-hidden="true">▶</span> Watch trailer <time>0:45</time>
      </button>
      <dialog
        className="film"
        ref={box}
        aria-label="You Asked For This! Concept trailer"
        onClick={(e) => {
          if (e.target === box.current) box.current.close();
        }}
        onClose={() => {
          const v = film.current;
          v.pause();
          v.removeAttribute("src");
          v.load();
          hold(false);
        }}
      >
        <div>
          <strong>You Asked For This! · Concept trailer</strong>
          <button
            onClick={() => box.current.close()}
            aria-label="Close trailer"
          >
            <X />
          </button>
        </div>
        <video
          controls
          playsInline
          ref={film}
          preload="none"
          aria-label="Game concept trailer"
        />
        <a href="/contract.mp4" target="_blank" rel="noopener">
          Open video separately ↗
        </a>
      </dialog>
    </>
  );
}
function Home() {
  return (
    <>
      <section
        className="hero"
        onPointerMove={(e) => {
          if (e.pointerType === "mouse")
            e.currentTarget.style.setProperty(
              "--pan",
              (e.clientX / innerWidth - 0.5) * 12 + "px",
            );
        }}
      >
        <span className="snow5" aria-hidden="true" />
        <Hunt />
        <div className="copy">
          <div className="filmRow">
            <div className="tag">
              <span />
              In development
            </div>
            <Trailer />
          </div>
          <h1>
            YOU <br />
            ASKED FOR
            <br />
            <em>THIS!</em>
          </h1>
          <p>Pick the job. Beat the clock. Get back to the lift.</p>
          <div className="row">
            <L c="btn primary" to="/lab">
              <Dice5 />
              Contract Lab
            </L>
            <Discord />
          </div>
        </div>
      </section>
      <div className="strip">
        {[
          ["/crew", "Meet the crew", Bot],
          ["/community", "Pitch an idea", Lightbulb],
          ["/updates", "Studio log", BookOpen],
        ].map(([p, t, I]: any) => (
          <L key={p} to={p}>
            <I />
            <span>{t}</span>
            <ArrowUpRight />
          </L>
        ))}
      </div>
      <About />
    </>
  );
}
function About() {
  return (
    <section className="wrap about">
      <div>
        <small>Behind the lift doors</small>
        <h2>
          Built with
          <br />
          your ideas.
        </h2>
        <p>
          DoubleG Studio makes Roblox games with its players. Thac and Mint lead
          the studio with seven AI teammates. You supply the unexpected part.
        </p>
        <L to="/about" c="ink">
          How it works <ChevronRight />
        </L>
      </div>
      <L c="picture" to="/crew">
        <img src="/Yuki-room.webp" alt="Yuki working in the studio" />
        <b>
          Meet Yuki <ArrowUpRight />
        </b>
      </L>
    </section>
  );
}
function Crew({ who }) {
  let i = Math.max(
    0,
    crew.findIndex((e) => e[0].toLowerCase() === who),
  );
  let [name, role, bio, line] = crew[i];
  return (
    <section
      className="crew"
      style={{ "--art": "url(/" + name + "-room.webp)" } as any}
    >
      <div className="bio" key={name}>
        <small>AI crew &nbsp; / &nbsp; 0{i + 1} of 07</small>
        <h2>{name}</h2>
        <strong>{role}</strong>
        <p>{bio}</p>
        <Radio name={name} key={name} />
        <blockquote>{line}</blockquote>
        <L c="btn" to="/about">
          Inside DoubleG <ArrowUpRight />
        </L>
      </div>
      <div className="faces">
        {crew.map(([n]) => (
          <L
            to={"/crew/" + n.toLowerCase()}
            key={n}
            c={n === name ? "selected" : ""}
          >
            <img src={"/" + n + ".webp"} />
            {n}
          </L>
        ))}
      </div>
    </section>
  );
}
export function Page({ label, title, children }) {
  return (
    <main className="wrap page">
      <small>{label}</small>
      <h2>{title}</h2>
      {children}
    </main>
  );
}
function Info({ path }) {
  if (path === "/security") return <Security />;
  if (path === "/status") return <Status />;
  if (path === "/games" || path === "/games/you-asked-for-this")
    return (
      <Page label="Roblox • In development" title="You Asked For This!">
        <div className="feature">
          <div>
            <h3>One easy job. What could go wrong?</h3>
            <p>
              The lift opens. There’s a bird at the back of the supermarket. Get
              it back to the green lift in 45 seconds. Watch out for red. It
              sends you back.
            </p>
            <p>
              That’s our first test floor. We’re planning contracts for one to
              six players where you fill in the blanks and face the
              consequences. Solo players can fill several blanks.
            </p>
            <p>
              The browser arcade is a separate mini-game you can play right now.
            </p>
            <div className="row">
              <L c="btn primary" to="/contracts">
                <Dice5 />
                Contract Lab
              </L>
              <L c="btn" to="/roadmap">
                Roadmap
              </L>
            </div>
          </div>
          <img src="/chase.webp" alt="Employee escaping a T-rex" />
        </div>
      </Page>
    );
  if (path === "/about")
    return (
      <Page label="Our studio" title="DoubleG Studio">
        <p>
          👑 Thac and Mint make the final calls. The AI crew helps us explore
          your ideas, write code, plan art and find bugs. Here’s how a shopping
          cart that chases noisy players could go from Discord to Roblox.
        </p>
        <div className="cards">
          {crew.map(([n, r, b, l]) => (
            <L to={"/crew/" + n.toLowerCase()} key={n}>
              <img className="avatar" src={"/" + n + ".webp"} />
              <h3>{n}</h3>
              <small>{r}</small>
              <p>{l}</p>
            </L>
          ))}
        </div>
        <p>
          AI can get things wrong. People review changes before they go live. A
          popular idea still needs to be safe, fun and possible to finish alone.
        </p>
      </Page>
    );
  if (path === "/roadmap")
    return (
      <Page label="Development" title="Roadmap">
        <PublicRoad />
        {[
          [
            "Testing",
            "Supermarket rescue, the timer, touch controls and team escapes.",
          ],
          [
            "Next",
            "Let each passenger pick a blank. Give solo players a way to finish the whole contract.",
          ],
          [
            "Exploring",
            "Aquarium floors, a checkout dinosaur and noisy shopping carts. These are ideas, not release promises.",
          ],
        ].map(([k, v]) => (
          <article key={k}>
            <h3>{k}</h3>
            <p>{v}</p>
          </article>
        ))}
        <L c="btn primary" to="/community">
          Share your idea
        </L>
      </Page>
    );
  if (path === "/updates")
    return (
      <Page label="Updates" title="Studio log">
        {news.map(([id, k, t, v]) => (
          <L c="story" to={"/updates/" + id} key={id}>
            <small>{k}</small>
            <h3>
              {t} <ArrowUpRight />
            </h3>
          </L>
        ))}
      </Page>
    );
  const post = news.find(([id]) => path === "/updates/" + id);
  if (post)
    return (
      <Page label={post[1]} title={post[2]}>
        <p>{post[3]}</p>
        <L to="/updates" c="btn">
          All updates
        </L>
      </Page>
    );
  if (path === "/privacy")
    return (
      <Page label="Studio" title="Privacy">
        <p>
          Private playtest applications share your chosen device and note with
          founders. Bug screenshots go to your private Discord support channel.
          Remove sensitive details before uploading. Inbox activity is retained
          for up to 30 days. Discord alerts are optional. Signing in shares your
          verified account identity with the studio. Linking Discord lets us
          match your member ID, roles, tickets, votes and XP. Public passes are
          opt-in. They show a random tag, game statistics, badges and cosmetics.
          The studio saves game progress, credit transactions, workshop and
          social activity against your Discord ID. The website uses your browser
          storage for sessions, game records and saved contracts. Verified play
          stores results and your latest shift on the studio server. Sharing
          your employee pass publishes your tag, achievements and game
          statistics. Turning sharing off hides the pass and removes your friend
          connections.
        </p>
        <p>
          Studio staff can see submissions. Your Discord name may appear on the
          community leaderboard. Never send passwords or private details. Use
          /new in our Discord to request help or removal of your records.
        </p>
        <Discord />
      </Page>
    );
  return <Portal path={path} />;
}
function App() {
  const [path, set] = useState(route),
    [user, setUser] = useState(null);
  useEffect(() => {
    const pop = () => set(route());
    addEventListener("popstate", pop);
    const sub = auth?.auth.onAuthStateChange((ev, s) =>
      setUser(s?.user || null),
    );
    return () => {
      removeEventListener("popstate", pop);
      sub?.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    document.title =
      (path === "/"
        ? "You Asked For This!"
        : path.split("/").pop().replaceAll("-", " ")) + " · DoubleG Studio";
  }, [path]);
  return (
    <>
      <Lift path={path} />
      <Nav path={path} user={user} />
      <React.Suspense
        fallback={
          <main className="wrap" role="status">
            Opening floor…
          </main>
        }
      >
        <div key={path}>
          {path === "/" ? (
            <Home />
          ) : path.startsWith("/u/") ? (
            <Public tag={path.split("/")[2]} />
          ) : path === "/crew" || path.startsWith("/crew/") ? (
            <Crew who={path.split("/")[2]} />
          ) : (
            <Info path={path} />
          )}
        </div>
      </React.Suspense>
      <footer>
        <Brand />
        <L to="/about">About</L>
        <L to="/roadmap">Roadmap</L>
        <L to="/leaderboard">Leaderboard</L>
        <L to="/dashboard">Dashboard</L>
        <L to="/security">Security</L>
        <L to="/lab">Contract Lab</L>
        <L to="/status">Status</L>
        <L to="/playtest">Playtests</L>
        <L to="/privacy">Privacy</L>
        <a href={invite}>Discord</a>
      </footer>
    </>
  );
}
const root = createRoot(document.querySelector("#root"));
async function boot() {
  const url = new URL(location.href);
  let pending = false;
  try {
    const start = Number(sessionStorage.getItem("doubleg-discord-start"));
    sessionStorage.removeItem("doubleg-discord-start");
    pending =
      Date.now() - start < 600000 && ["/", "/account"].includes(url.pathname);
  } catch {}
  if (auth && (isReturn(url) || pending)) {
    root.render(
      <main className="wrap" role="status">
        Finishing sign-in…
      </main>,
    );
    const { path, message } = await finish(auth.auth, url);
    history.replaceState(message ? { authNotice: message } : {}, "", path);
  }
  root.render(<App />);
}
void boot();

if ("serviceWorker" in navigator && location.protocol === "https:" && !preview)
  navigator.serviceWorker.register("/sw.js").catch(() => {});

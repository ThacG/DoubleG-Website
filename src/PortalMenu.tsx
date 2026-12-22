import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Check,
  User,
  Gamepad2,
  Users,
  Server,
  Shield,
} from "lucide-react";
import { L } from "./main";
import "./portalMenu.css";

export function PortalMenu({ d, path, staff, canEdit, base }) {
  const unread = d.inbox?.filter((x) => !x[3]).length || 0;
  const groups = [
    {
      name: "Account",
      Icon: User,
      links: [
        ["/account", "My pass"],
        ["/account/data", "Data & alerts"],
        ["/security", "Security"],
        ...(d.v9 ? [["/inbox", "Inbox"]] : []),
      ],
    },
    {
      name: "Arcade",
      Icon: Gamepad2,
      links: [
        ["/lab", "Contract Lab"],
        ["/events", "Studio events"],
        ["/hub", "Rewards & locker"],
        ["/workshop", "Workshop"],
        ...(d.v9 ? [["/challenges", "Challenges"]] : []),
      ],
    },
    {
      name: "Community",
      Icon: Users,
      links: [
        ["/community", "Pitch & vote"],
        ["/progress", "Development"],
        ["/ideas", "Idea tracker"],
        ...(d.v9 ? [["/playtest", "Playtests"]] : []),
        ["/leaderboard", "Discord XP rankings"],
      ],
    },
    ...(staff
      ? [
          {
            name: "Server",
            Icon: Server,
            links: [
              ["/dashboard", "Overview"],
              ...(d.founder || d.moderator
                ? [["/dashboard/desk", "Case history"]]
                : []),
              ...(canEdit || d.founder
                ? [[base + "/bots", "Bot settings"]]
                : []),
              [base + "/tickets", "Tickets"],
              ...(d.moderator ? [[base + "/moderation", "Moderation"]] : []),
            ],
          },
        ]
      : []),
    ...(d.founder
      ? [
          {
            name: "Studio",
            Icon: Shield,
            links: [
              ["/admin/mission", "Mission Control"],
              ["/admin", "AI usage"],
              ["/admin/settings", "Studio controls"],
              ["/admin/approvals", "Approvals"],
              ["/admin/history", "Audit log"],
            ],
          },
        ]
      : []),
  ];
  const [q, search] = useState("");
  const current = [base, base + "/overview"].includes(path)
    ? "/dashboard"
    : path;
  const section = groups.find((g) => g.links.some(([p]) => p === current));
  const label = section?.links.find(([p]) => p === current)?.[1];
  const [expanded, set] = useState(section?.name);
  const [open, toggle] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = menu.current;
    const close = (e) => {
      if (!el.contains(e.target)) toggle(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, []);
  return (
    <div
      data-open={open}
      ref={menu}
      className="portalMenu"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          toggle(false);
          menu.current.querySelector("button").focus();
        }
      }}
    >
      <button
        className="accountTrigger"
        aria-expanded={open}
        onClick={() => {
          set(section?.name);
          search("");
          toggle(!open);
        }}
      >
        <span>{section?.name || "Navigation"}</span>
        {label && (
          <>
            <ChevronRight size={15} />
            {label}
          </>
        )}
        {unread > 0 && <b aria-label={unread + " unread messages"}>{unread}</b>}
        <ChevronDown size={18} />
      </button>
      <div
        role="navigation"
        aria-label="Studio navigation"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) toggle(false);
        }}
      >
        <input
          type="search"
          aria-label="Find a setting"
          placeholder="Find settings…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        {groups.map(({ name, Icon, links }) => (
          <section key={name}>
            <button
              aria-expanded={!!q || expanded === name}
              onClick={() => {
                search("");
                set(q ? name : expanded === name ? "" : name);
              }}
            >
              <Icon size={18} />
              {name}
              {name === "Account" && unread > 0 && <b>{unread}</b>}
              <ChevronDown size={16} />
            </button>
            <div className={"fold6 " + (q || expanded === name ? "show6" : "")}>
              <div>
                {links
                  .filter(([to, t]) =>
                    (
                      name +
                      " " +
                      t +
                      (t === "Bot settings"
                        ? " xp welcome moderation limits farewell"
                        : "")
                    )
                      .toLowerCase()
                      .includes(q.toLowerCase()),
                  )
                  .map(([to, text]) => (
                    <L
                      key={to}
                      to={to}
                      aria-current={current === to ? "page" : undefined}
                    >
                      <span>{text}</span>
                      {current === to && <Check size={16} />}
                    </L>
                  ))}
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

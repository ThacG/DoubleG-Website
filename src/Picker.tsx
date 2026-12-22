import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";
import "./motion.css";

// Retain the original form control for FormData, native constraints and React change handlers.
export function Picker(props: React.ComponentProps<"select">) {
  const source = useRef<HTMLSelectElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    list = useRef<HTMLDivElement>(null);
  const id = useId();
  const [open, set] = useState(false),
    [cursor, move] = useState(0),
    [label, show] = useState(""),
    [name, title] = useState("");
  const search = useRef({ at: 0, query: "" });
  const options = () => Array.from(source.current?.options || []);
  const portrait = (t: string) =>
    /^(Yuki|Atlas|Nova|Mira|Echo|Sage|Isla)$/.test(t) ? (
      <img alt="" src={"/" + t + ".webp"} />
    ) : null;
  useLayoutEffect(() => {
    const el = source.current;
    show(el.selectedOptions[0]?.text || "Choose…");
    title(
      props["aria-label"] ||
        Array.from(trigger.current.closest("label")?.childNodes ?? [])
          .filter((node) => node.nodeType === 3)
          .map((node) => node.textContent)
          .join("")
          .trim() ||
        props.name ||
        "Choose",
    );
  });
  useLayoutEffect(() => {
    if (!open) return;
    const btn = trigger.current,
      panel = list.current;
    function place() {
      const r = btn.getBoundingClientRect(),
        w = Math.min(innerWidth - 24, Math.max(220, r.width));
      const down = innerHeight - r.bottom - 14,
        up = r.top - 14,
        above = down < Math.min(300, panel.scrollHeight) && up > down;
      if (r.bottom < 0 || r.top > innerHeight || !r.width) {
        set(false);
        return;
      }
      Object.assign(panel.style, {
        width: w + "px",
        left: Math.max(12, Math.min(r.left, innerWidth - w - 12)) + "px",
        maxHeight: Math.min(380, Math.max(80, above ? up : down)) + "px",
        top: above ? "auto" : r.bottom + 6 + "px",
        bottom: above ? innerHeight - r.top + 6 + "px" : "auto",
        transformOrigin: above ? "bottom" : "top",
      });
    }
    const dismiss = (e) => {
      if (!btn.contains(e.target) && !panel.contains(e.target)) set(false);
    };
    place();
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("focusin", dismiss, true);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("focusin", dismiss, true);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);
  useLayoutEffect(() => {
    if (open)
      list.current.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [open, cursor]);
  function toggle() {
    move(Math.max(0, source.current.selectedIndex));
    set(!open);
  }
  function choose(i) {
    const el = source.current;
    if (!el.options[i] || el.options[i].disabled || el.matches(":disabled"))
      return;
    set(false);
    trigger.current.focus({ preventScroll: true });
    if (el.selectedIndex === i) return;
    el.selectedIndex = i;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    show(el.selectedOptions[0]?.text || "Choose…");
  }
  function key(e) {
    const k = e.key;
    if (k === "Tab") {
      set(false);
      return;
    }
    if (k === "Escape" && open) {
      e.stopPropagation();
      e.preventDefault();
      set(false);
      return;
    }
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      open ? choose(cursor) : toggle();
      return;
    }
    const items = options().filter((o) => !o.disabled);
    if (!items.length || e.ctrlKey || e.metaKey || e.altKey) return;
    const current = items.findIndex(
      (o) => o.index === (open ? cursor : source.current.selectedIndex),
    );
    let next;
    if (k === "Home") next = items[0];
    else if (k === "End") next = items.at(-1);
    else if (k === "ArrowUp" || k === "ArrowDown")
      next =
        items[
          Math.max(
            0,
            Math.min(items.length - 1, current + (k === "ArrowUp" ? -1 : 1)),
          )
        ];
    else if (k.length === 1) {
      const s = search.current;
      s.query = (Date.now() - s.at < 600 ? s.query : "") + k.toLowerCase();
      s.at = Date.now();
      next = items.find((o) => o.text.toLowerCase().startsWith(s.query));
    } else return;
    e.preventDefault();
    if (next) {
      set(true);
      move(next.index);
    }
  }
  return (
    <>
      <button
        className="pick6"
        type="button"
        ref={trigger}
        disabled={props.disabled}
        role="combobox"
        aria-label={name}
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? id + "-" + cursor : undefined}
        aria-required={props.required}
        onKeyDown={key}
        onClick={toggle}
      >
        {portrait(label)}
        <span>{label}</span>
        <ChevronDown size={17} />
      </button>
      <select
        {...props}
        hidden
        aria-hidden="true"
        tabIndex={-1}
        ref={source}
        className="pickSource"
        onInvalid={(e) => {
          e.preventDefault();
          trigger.current.focus();
          set(true);
        }}
      />
      {createPortal(
        <div
          ref={list}
          id={id}
          role="listbox"
          aria-label={name}
          aria-hidden={!open}
          className={"pickList " + (open ? "shown" : "")}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {options().map((o, i) => (
            <div
              key={i}
              id={id + "-" + i}
              role="option"
              aria-selected={o.selected}
              aria-disabled={o.disabled}
              data-cursor={cursor === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(i)}
            >
              {portrait(o.text)}
              <span>{o.text}</span>
              {o.selected && <Check size={17} />}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}

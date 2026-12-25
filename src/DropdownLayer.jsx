import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, Search, ChevronDown } from "lucide-react";
export function DropdownLayer() {
  const [target, T] = useState(null),
    [filter, F] = useState(""),
    [active, A] = useState(0),
    [position, P] = useState(null);
  const menu = useRef(),
    search = useRef();
  const choices = target
    ? [...target.options].map((o, index) => ({
        value: o.value,
        label: o.textContent,
        disabled: o.disabled || o.parentElement?.disabled,
        index,
      }))
    : [];
  const visible = choices.filter((o) =>
    o.label.toLowerCase().includes(filter.toLowerCase()),
  );
  const enabled = visible.filter((o) => !o.disabled);
  const close = () => {
    target?.setAttribute("aria-expanded", "false");
    T(null);
    target?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const open = (select) => {
      if (select.disabled || select.multiple) return;
      const rect = select.getBoundingClientRect();
      const space = innerHeight - rect.bottom;
      const above = space < 240 && rect.top > space;
      P({
        left: Math.max(
          8,
          Math.min(rect.left, innerWidth - Math.max(210, rect.width) - 8),
        ),
        width: Math.min(innerWidth - 16, Math.max(210, rect.width)),
        top: above ? undefined : rect.bottom + 6,
        bottom: above ? innerHeight - rect.top + 6 : undefined,
        maxHeight: Math.min(
          330,
          Math.max(160, (above ? rect.top : space) - 18),
        ),
      });
      F("");
      A(
        Math.max(
          0,
          [...select.options].findIndex((o) => o.value === select.value),
        ),
      );
      T(select);
      select.setAttribute("aria-expanded", "true");
      select.setAttribute("aria-controls", "ets-dropdown-list");
    };
    const mouse = (e) => {
      const select = e.target.closest("select");
      if (select && !select.multiple) {
        e.preventDefault();
        e.stopPropagation();
        open(select);
      }
    };
    const key = (e) => {
      if (
        e.target.tagName === "SELECT" &&
        ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)
      ) {
        e.preventDefault();
        open(e.target);
      }
    };
    document.addEventListener("mousedown", mouse, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("mousedown", mouse, true);
      document.removeEventListener("keydown", key, true);
    };
  }, []);
  useEffect(() => {
    if (!target) return;
    const click = (e) => {
      if (
        !menu.current?.contains(e.target) &&
        !e.target.closest("select") &&
        e.target !== target
      )
        close();
    };
    const change = () => close();
    document.addEventListener("mousedown", click);
    addEventListener("resize", change);
    addEventListener("hashchange", change);
    const id = requestAnimationFrame(() => {
      if (choices.length > 8) search.current?.focus();
      else menu.current?.focus({ preventScroll: true });
      menu.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: "nearest" });
    });
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("mousedown", click);
      removeEventListener("resize", change);
      removeEventListener("hashchange", change);
    };
  }, [target]);
  useEffect(() => {
    menu.current
      ?.querySelector(`[data-active="true"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, filter]);
  if (!target || !target.isConnected || !position) return null;
  const choose = (o) => {
    if (o.disabled) return;
    target.value = o.value;
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
    close();
  };
  const handle = (e) => {
    if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      close();
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const at = enabled.findIndex((o) => o.index === active);
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? enabled.length - 1
            : e.key === "ArrowDown"
              ? (at + 1) % enabled.length
              : (at - 1 + enabled.length) % enabled.length;
      A(enabled[next]?.index ?? 0);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const o = enabled.find((o) => o.index === active) || enabled[0];
      if (o) choose(o);
    }
  };
  return createPortal(
    <div
      className="ets-dropdown-menu realm-pop"
      ref={menu}
      style={position}
      onKeyDown={handle}
      tabIndex={-1}
    >
      {choices.length > 8 && (
        <label className="dropdown-search">
          <Search size={14} />
          <input
            ref={search}
            aria-label="Tìm trong lựa chọn"
            value={filter}
            placeholder="Tìm lựa chọn…"
            onChange={(e) => {
              F(e.target.value);
              const first = choices.find(
                (o) =>
                  !o.disabled &&
                  o.label.toLowerCase().includes(e.target.value.toLowerCase()),
              );
              A(first?.index ?? 0);
            }}
          />
        </label>
      )}
      <div
        className="dropdown-options"
        id="ets-dropdown-list"
        role="listbox"
        aria-label={
          target.getAttribute("aria-label") ||
          [...(target.closest("label")?.childNodes || [])]
            .filter((n) => n.nodeType === 3)
            .map((n) => n.textContent.trim())
            .join(" ") ||
          "Lựa chọn"
        }
      >
        {visible.map((o) => (
          <button
            key={o.index}
            type="button"
            role="option"
            aria-selected={target.value === o.value}
            aria-disabled={o.disabled}
            disabled={o.disabled}
            data-active={active === o.index}
            onMouseEnter={() => A(o.index)}
            onClick={() => choose(o)}
          >
            <span>{o.label}</span>
            {target.value === o.value && <Check size={15} />}
          </button>
        ))}
        {!visible.length && (
          <p className="dropdown-empty">Không có lựa chọn phù hợp.</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

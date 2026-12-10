import React from "react";
import { Library, ArrowRightLeft, Info } from "lucide-react";
export const activeSource = window.ETS_ACTIVE_SOURCE || {
  id: "ets-2026",
  label: "ETS Reading 2026",
  short: "ETS 2026",
  description: "10 Test · Reading",
};
export const progressKey = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
export const availableTests = (window.DATA?.tests || []).map((t) => t.test);
export function SourceSwitcher() {
  const change = (e) => {
    const id = e.target.value;
    if (id === activeSource.id) return;
    try {
      localStorage.setItem("ets-active-source", id);
      sessionStorage.setItem("ets-demo", "false");
    } catch {}
    const url = new URL(location.href);
    url.searchParams.set("collection", id);
    location.assign(url.href);
  };
  return (
    <div className="source-switcher">
      <label htmlFor="source-mode">
        <Library size={13} />
        <span>BỘ NỘI DUNG</span>
        <ArrowRightLeft size={11} />
      </label>
      <select
        id="source-mode"
        aria-label="Bộ nội dung học"
        value={activeSource.id}
        onChange={change}
      >
        {(window.ETS_SOURCES || [activeSource]).map((source) => (
          <option key={source.id} value={source.id}>
            {source.label}
            {source.partial ? " · Bản một phần" : ""}
          </option>
        ))}
      </select>
      <small>{activeSource.description}</small>
      <span className="source-isolated">
        <span /> Tiến độ lưu riêng cho từng bộ
      </span>
    </div>
  );
}
export function SourceNotice() {
  return activeSource.id !== "ets-2026" ? (
    <div
      className={`source-notice ${activeSource.partial ? "partial-source" : ""}`}
    >
      <Library size={16} />
      <span>
        <b>{activeSource.label}</b> · {activeSource.description}
        {activeSource.partial &&
          " · Chưa có Part 7 và từ vựng biên soạn trong nguồn."}
      </span>
    </div>
  ) : null;
}

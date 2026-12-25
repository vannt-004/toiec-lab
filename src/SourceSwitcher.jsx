import React from "react";
import { Library } from "lucide-react";
import { names } from "./test-label.js";
import { reloadWithTransition } from "./page-transition.js";
export const activeSource = window.ETS_ACTIVE_SOURCE || {
  id: "ets-2026",
  label: "ETS Reading 2026",
  short: "ETS 2026",
  description: "10 Test · Reading",
};
export const progressKey = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
export const availableTests = (window.DATA?.tests || []).map((t) => t.test);
// Đề có từ vựng, cho các bộ lọc từ (bài ôn tập của bộ 600 từ vựng không có từ riêng).
export const vocabTests = (window.DATA?.tests || []).filter((t) => !names.byLesson || t.vocab?.length).map((t) => t.test);
// Chọn bộ nội dung: chỉ icon + ô chọn; mô tả nằm trong title (tiến độ vẫn lưu riêng từng bộ).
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
    const target = (window.ETS_SOURCES || []).find((s) => s.id === id);
    // màn chuyển cảnh mờ dần thay cho cú giật khi tải lại trang
    reloadWithTransition(`Đang chuyển sang ${target?.label || "bộ nội dung mới"}…`, () => location.assign(url.href));
  };
  const sources = window.ETS_SOURCES || [activeSource];
  return (
    <label className="source-switcher" title={`${activeSource.label} · ${activeSource.description} · Tiến độ lưu riêng từng bộ`}>
      <Library size={15} />
      <select id="source-mode" aria-label="Bộ nội dung học" value={activeSource.id} onChange={change} disabled={sources.length < 2}>
        {sources.map((source) => (
          <option key={source.id} value={source.id}>
            {source.short || source.label}
            {source.partial ? " · một phần" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
export function SourceNotice() {
  return activeSource.id !== "ets-2026" && activeSource.partial ? (
    <div className="source-notice partial-source">
      <Library size={16} />
      <span>
        <b>{activeSource.label}</b> · chưa có Part 7 & từ vựng biên soạn
      </span>
    </div>
  ) : null;
}

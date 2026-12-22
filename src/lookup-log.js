// Nhật ký tra từ: ghi lại mỗi lượt tra, gộp lượt trùng gần nhau, hạn mức dịch online mỗi ngày,
// bật/tắt ghi, xóa, xuất CSV. Lưu ở localStorage, tách khỏi dữ liệu tiến độ.
import { normalizeTerm } from "./lookup-model.js";

const KEY = "ets-lookup-log-v1";
const EVENT = "ets-lookup-log-changed";
const MAX = 1500;
const MERGE_MS = 10 * 60 * 1000; // cùng một từ trong 10 phút = một lượt (đếm số lần)

const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const empty = () => ({ enabled: true, limit: 50, entries: [], quota: { d: "", n: 0 } });

export function readLog() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v === "object" ? { ...empty(), ...v, entries: Array.isArray(v.entries) ? v.entries : [] } : empty();
  } catch {
    return empty();
  }
}
function write(d) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* bộ nhớ đầy: bỏ qua */
  }
  dispatchEvent(new CustomEvent(EVENT));
}
export const onLogChange = (fn) => {
  addEventListener(EVENT, fn);
  addEventListener("storage", fn);
  return () => {
    removeEventListener(EVENT, fn);
    removeEventListener("storage", fn);
  };
};

// Ngữ cảnh lượt tra: đang làm đề (do màn Luyện đề đặt) hoặc trang hiện tại.
const context = () => {
  const c = window.ETS_LOOKUP_CTX;
  if (c) return { kind: c.kind || "exam", label: c.label || "" };
  return { kind: "page", label: (location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "home") };
};

/** src: "library" | "translation" | "missing" */
export function logLookup({ q, src, wordId = "", vi = "" }) {
  const term = normalizeTerm(q);
  if (!term) return null;
  const d = readLog();
  const ctx = context();
  // lượt tra khi đang thi luôn được báo cho màn thi, kể cả khi tắt ghi lịch sử
  if (!d.enabled) {
    dispatchEvent(new CustomEvent("ets-lookup-logged", { detail: { q: term, src, ctx } }));
    return null;
  }
  const now = Date.now();
  const prev = d.entries.find((e) => e.q === term);
  let entry;
  if (prev && now - prev.t < MERGE_MS) {
    prev.t = now;
    prev.n = (prev.n || 1) + 1;
    if (src !== "missing") prev.src = src;
    if (vi) prev.vi = vi;
    if (wordId) prev.wordId = wordId;
    prev.ctx = ctx;
    d.entries = [prev, ...d.entries.filter((e) => e !== prev)];
    entry = prev;
  } else {
    entry = { id: now.toString(36) + Math.random().toString(36).slice(2, 6), q: term, t: now, n: 1, src, wordId, vi: vi.slice(0, 160), ctx };
    d.entries.unshift(entry);
    if (d.entries.length > MAX) d.entries.length = MAX;
  }
  write(d);
  dispatchEvent(new CustomEvent("ets-lookup-logged", { detail: entry }));
  return entry;
}

export function removeEntry(id) {
  const d = readLog();
  d.entries = d.entries.filter((e) => e.id !== id);
  write(d);
}
export function clearLog() {
  const d = readLog();
  d.entries = [];
  write(d);
}
export function setLogEnabled(on) {
  const d = readLog();
  d.enabled = !!on;
  write(d);
}
export function setDailyLimit(n) {
  const d = readLog();
  d.limit = Math.max(0, Math.min(1000, Math.round(+n || 0)));
  write(d);
}

// Hạn mức gọi dịch online (MyMemory) mỗi ngày: 0 = tắt dịch online.
export function quota() {
  const d = readLog();
  const used = d.quota.d === dayKey() ? d.quota.n : 0;
  return { used, limit: d.limit, left: Math.max(0, d.limit - used) };
}
export function spendQuota() {
  const d = readLog();
  const k = dayKey();
  d.quota = { d: k, n: (d.quota.d === k ? d.quota.n : 0) + 1 };
  write(d);
}

export function logStats(entries = readLog().entries) {
  const today = dayKey();
  const t = entries.filter((e) => dayKey(e.t) === today);
  return {
    total: entries.length,
    today: t.reduce((s, e) => s + (e.n || 1), 0),
    library: entries.filter((e) => e.src === "library").length,
    online: entries.filter((e) => e.src === "translation").length,
    missing: entries.filter((e) => e.src === "missing").length,
    exam: entries.filter((e) => e.ctx?.kind === "exam").length,
  };
}

export const dayLabel = (t) => {
  const k = dayKey(t);
  if (k === dayKey()) return "Hôm nay";
  if (k === dayKey(Date.now() - 864e5)) return "Hôm qua";
  return k.split("-").reverse().join("/");
};

export function exportCSV() {
  const rows = [["thoi_gian", "tu", "nguon", "so_lan", "nghia", "ngu_canh"]];
  for (const e of readLog().entries)
    rows.push([new Date(e.t).toISOString(), e.q, e.src, e.n || 1, e.vi || "", `${e.ctx?.kind || ""}:${e.ctx?.label || ""}`]);
  const csv = "\ufeff" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `lich-su-tra-tu-${dayKey()}.csv` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

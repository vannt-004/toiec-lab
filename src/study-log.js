// Nhật ký học: thời gian học thật của từng mục mỗi ngày, kèm số câu đúng/sai để xem tỉ lệ sai.
// - Thời gian: chỉ đếm khi tab đang hiện và người học còn thao tác (hoặc đang phát audio/đọc);
//   ngồi yên quá IDLE giây thì ngừng đếm. Ghi gộp vào localStorage mỗi FLUSH_MS và khi rời trang.
// - Kết quả: các màn gọi result(mục, đúng?, nhánh) mỗi khi chấm một câu / một ô.
// Khóa bắt đầu bằng "ets-" nên được đồng bộ lên Google Drive như mọi tiến độ khác.
import { dateKey } from "./model.js";

const KEY = "ets-study-log-v1";
const IDLE = 90; // giây không thao tác thì coi như đã rời máy
const FLUSH_MS = 15000;
const KEEP_DAYS = 400;

// Mục học ↔ đường dẫn. sub(): nhánh nhỏ trong mục để tách thời gian (vd. Luyện nghe → Chép chính tả).
export const SECTIONS = [
  { key: "vocab", label: "Từ vựng", el: "moc", unit: "thẻ", routes: ["vocab", "topics", "mastery", "flash", "vquiz", "p7"] },
  { key: "reading", label: "Bài đọc", el: "moc", unit: "câu", routes: ["reading"] },
  { key: "grammar", label: "Ngữ pháp", el: "tho", unit: "câu", routes: ["grammar", "structures", "phrases", "patterns"] },
  { key: "practice", label: "Luyện đề", el: "hoa", unit: "câu", routes: ["practice"] },
  { key: "listening", label: "Luyện nghe", el: "thuy", unit: "câu", routes: ["listening"] },
  { key: "writing", label: "Dịch & viết", el: "thuy", unit: "bài", routes: ["translate", "writing"] },
];
const ROUTE_LABEL = {
  vocab: "Thư viện từ", topics: "Chủ đề", mastery: "Thẻ thông thạo", flash: "Ôn tập", vquiz: "Trắc nghiệm từ", p7: "Đồng nghĩa",
  grammar: "Ngữ pháp", structures: "Cấu trúc", phrases: "Cụm từ", patterns: "Mẫu câu", translate: "Dịch câu", writing: "Viết",
};
const LISTEN_TAB = { quiz: "Nghe & trả lời", dict: "Chép chính tả", script: "Transcript" };

function where(hash = location.hash) {
  const [path, qs = ""] = hash.replace(/^#\/?/, "").split("?");
  const route = path.split("/")[0];
  const sec = SECTIONS.find((s) => s.routes.includes(route));
  if (!sec) return null;
  let sub = ROUTE_LABEL[route] || null;
  if (sec.key === "listening") {
    const q = new URLSearchParams(qs);
    sub = q.get("id") ? LISTEN_TAB[q.get("tab") || "quiz"] || "Nghe & trả lời" : "Danh sách bài";
  } else if (sec.key === "practice" || sec.key === "reading") sub = null;
  return { key: sec.key, sub };
}

export function readLog() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v === "object" && v.days ? v : { v: 1, days: {} };
  } catch {
    return { v: 1, days: {} };
  }
}
function writeLog(log) {
  const keys = Object.keys(log.days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete log.days[k];
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {}
  dispatchEvent(new CustomEvent("ets-study-log"));
}
const bucket = (log, day, sec) => {
  const d = (log.days[day] ||= {});
  return (d[sec] ||= { s: 0, ok: 0, no: 0 });
};

// Ghi kết quả chấm. ok: true/false (một câu) hoặc số câu đúng trên tổng n.
// unit: đơn vị khác với mục (vd. "từ" khi chép chính tả) → chỉ tính vào nhánh, không trộn vào tỉ lệ sai của cả mục.
function add(log, day, section, ok, sub, { n = 1, unit } = {}) {
  const good = typeof ok === "number" ? ok : ok ? n : 0;
  const bad = typeof ok === "number" ? Math.max(0, n - ok) : ok ? 0 : n;
  if (!good && !bad) return;
  const b = bucket(log, day, section);
  if (!unit) {
    b.ok += good;
    b.no += bad;
  }
  if (sub) {
    const x = ((b.sub ||= {})[sub] ||= { s: 0, ok: 0, no: 0 });
    x.ok += good;
    x.no += bad;
    if (unit) x.unit = unit;
  }
}
export function result(section, ok, sub = null, opts) {
  if (!SECTIONS.some((s) => s.key === section)) return;
  const log = readLog();
  add(log, dateKey(), section, ok, sub, opts);
  writeLog(log);
}
// Nhiều câu một lúc (nộp cả đề): [{ ok, sub }]
export function results(section, list) {
  if (!list.length || !SECTIONS.some((s) => s.key === section)) return;
  const log = readLog(),
    day = dateKey();
  for (const x of list) add(log, day, section, x.ok, x.sub);
  writeLog(log);
}

// ---- đếm thời gian ----
let pending = {}; // "ngày|mục|nhánh" → giây chưa ghi
let lastInput = Date.now();
let lastTick = Date.now();
const media = new Set();

function flush() {
  const entries = Object.entries(pending);
  if (!entries.length) return;
  pending = {};
  const log = readLog();
  for (const [k, secs] of entries) {
    const [day, sec, sub] = k.split("|");
    const b = bucket(log, day, sec);
    b.s += secs;
    if (sub) {
      const x = ((b.sub ||= {})[sub] ||= { s: 0, ok: 0, no: 0 });
      x.s += secs;
    }
  }
  writeLog(log);
}

// Giây đang chờ ghi của hôm nay (để thanh trên cùng cập nhật mượt, không đợi lần ghi kế).
export function pendingToday() {
  const day = dateKey();
  let t = 0;
  for (const [k, s] of Object.entries(pending)) if (k.startsWith(day + "|")) t += s;
  return t;
}

const playing = () => [...media].some((m) => !m.paused && !m.ended) || !!window.speechSynthesis?.speaking;

function tick() {
  const now = Date.now();
  const dt = Math.min(2, (now - lastTick) / 1000); // tab bị ngủ/treo thì không cộng dồn
  lastTick = now;
  if (document.visibilityState !== "visible" || sessionStorage.getItem("ets-demo") === "true") return;
  if ((now - lastInput) / 1000 > IDLE && !playing()) return;
  const at = where();
  if (!at) return;
  const k = `${dateKey()}|${at.key}|${at.sub || ""}`;
  pending[k] = Math.round(((pending[k] || 0) + dt) * 10) / 10;
}

export function installStudyLog() {
  if (window.ETS_STUDY_LOG) return;
  const touch = () => (lastInput = Date.now());
  for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "scroll", "input"])
    addEventListener(ev, touch, { capture: true, passive: true });
  // nghe audio (kể cả <audio> không gắn vào trang) vẫn tính là đang học dù không bấm gì
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    media.add(this);
    return play.apply(this, args);
  };
  addEventListener("hashchange", () => {
    touch();
    flush();
  });
  document.addEventListener("visibilitychange", () => {
    lastTick = Date.now();
    if (document.visibilityState === "hidden") flush();
    else touch();
  });
  addEventListener("pagehide", flush);
  setInterval(tick, 1000);
  setInterval(() => {
    flush();
    for (const m of media) if (!m.isConnected && (m.paused || m.ended)) media.delete(m);
  }, FLUSH_MS);
  // cho trang cũ (legacy-router.js) ghi kết quả
  window.ETS_STUDY_LOG = { result, results };
}

// ---- tổng hợp để hiển thị ----
// Nhật ký hiển thị gọn theo Ngũ hành (giống nhóm trên thanh bên); bấm mở để xem từng trang.
// Thứ tự xếp chồng đã kiểm tra phân biệt được với người mù màu: Mộc, Thủy, Thổ, Hỏa.
export const GROUPS = [
  { el: "moc", name: "Mộc", label: "Từ vựng & đọc", secs: ["vocab", "reading"] },
  { el: "thuy", name: "Thủy", label: "Nghe & viết", secs: ["listening", "writing"] },
  { el: "tho", name: "Thổ", label: "Ngữ pháp", secs: ["grammar"] },
  { el: "hoa", name: "Hỏa", label: "Luyện đề", secs: ["practice"] },
];
export function groupDay(day = {}) {
  return GROUPS.map((g) => {
    const secs = g.secs
      .map((k) => ({ sec: SECTIONS.find((x) => x.key === k), b: day[k] }))
      .filter(({ b }) => b && (b.s >= 1 || b.ok + b.no > 0));
    const sum = secs.reduce((t, { b }) => ({ s: t.s + (b.s || 0), ok: t.ok + b.ok, no: t.no + b.no }), { s: 0, ok: 0, no: 0 });
    const units = [...new Set(secs.filter(({ b }) => b.ok + b.no).map(({ sec }) => sec.unit))];
    return { ...g, ...sum, unit: units.length === 1 ? units[0] : "", secs };
  });
}
export const errRate = (b) => (b && b.ok + b.no ? Math.round((b.no / (b.ok + b.no)) * 100) : null);
export const dayTotal = (d = {}) => Object.values(d).reduce((t, b) => t + (b.s || 0), 0);
export function fmtDur(secs, long = false) {
  const m = Math.round((secs || 0) / 60);
  if (m < 1) return secs > 0 ? "<1 ph" : "0 ph";
  const h = Math.floor(m / 60),
    r = m % 60;
  if (!h) return `${m} ph`;
  return long ? `${h} giờ ${r ? r + " ph" : ""}`.trim() : `${h}g${r ? String(r).padStart(2, "0") : ""}`;
}

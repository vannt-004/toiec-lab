// Luyện đề kiểu thi thật (tham khảo trải nghiệm Study4):
// - Full test: 100 câu, 75 phút đếm ngược, không hiện đáp án cho tới khi nộp, khóa tra từ (tùy chọn).
// - Luyện tập: chọn Part / dạng câu / thời gian; vẫn chỉ chấm khi nộp.
// - Bảng số câu: đã làm, đánh dấu (cờ), chuyển nhanh giữa các Part.
// - Tự lưu bài đang làm; kết quả có điểm Reading ước tính, phân tích theo Part/dạng câu, xem lại có giải thích.
// - Xem lại có bản dịch tiếng Việt (src/reading/vi/TXX.json): đoạn văn song ngữ từng dòng, dịch câu hỏi và từng đáp án.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { results as logResults } from "./study-log.js";
import { names } from "./test-label.js";
import {
  Timer,
  Clock,
  Flag,
  X,
  ChevronLeft,
  Send,
  Play,
  RotateCcw,
  Trophy,
  Check,
  Minus,
  Search,
  LayoutGrid,
  Languages,
  FileText,
  Trash2,
  Lock,
  Eye,
  Target,
  Shuffle,
  Flame,
  ScrollText,
} from "lucide-react";
import { play, celebrate } from "./sound.js";
import { flagWords, wordsInSentence } from "./watch.js";
import { real } from "./shared.jsx";
import "./exam-fire.css";
import { RealmHead, RealmReward, RealmTabs, Seal, useElementPower } from "./Realm.jsx";
import { ElementIcon } from "./ElementIcon.jsx";

const L = "ABCD";
const data = () => window.ETS_EXAM_DATA || { QS: [], TOPIC: {}, tests: [] };
const PKEY = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
const HKEY = PKEY + ":exams";
const DKEY = PKEY + ":exam-draft";
const PACE = 45; // giây/câu như thi thật (75 phút / 100 câu)
const minutes = (n) => Math.ceil((n * PACE) / 60); // làm tròn lên phút
// Thời gian làm trọn một đề: 75 phút; bộ theo bài (600 từ vựng) tính theo số câu thật.
const fullSecs = (n) => (names.byLesson ? minutes(n) : 75) * 60;

const readJSON = (k, fb) => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") ?? fb;
  } catch {
    return fb;
  }
};
const writeJSON = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* bộ nhớ đầy */
  }
};
const pad = (n) => String(n).padStart(2, "0");
export const fmt = (s) => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return (h ? h + ":" + pad(m) : m) + ":" + pad(s % 60);
};
const sorted = (l) => [...l].sort((a, b) => a.test - b.test || a.n - b.n);
const groupKey = (q) => (q.part === 7 ? q.setId : q.part === 6 ? `${q.test}-6-${q.sibs?.[0]?.n ?? q.ptitle}` : q.id);

// Bảng quy đổi điểm Reading ước tính (số câu đúng → thang 5–495).
const READING = [
  5, 5, 5, 5, 5, 5, 5, 5, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125, 130, 135, 140,
  145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 205, 210, 215, 220, 230, 235, 240, 245, 250, 255, 260, 265, 270, 275, 280, 290,
  295, 300, 305, 310, 315, 320, 330, 335, 340, 345, 350, 355, 360, 370, 375, 380, 385, 390, 400, 405, 410, 415, 420, 430, 435, 440, 445, 450,
  460, 465, 470, 475, 480, 485, 495, 495, 495,
];
export const readingScore = (correct) => READING[Math.max(0, Math.min(100, correct))];

const readHistory = () => readJSON(HKEY, []);
const readDraft = () => readJSON(DKEY, null);

/* ---------------- tiện ích hiển thị ---------------- */
/* Bản dịch tiếng Việt khi xem lại: mỗi đề một file src/reading/vi/T01.json… (ETS 2027: vi-2027, 600 từ vựng: vi-600), chỉ tải khi chữa bài. */
const RVI_SETS = {
  "ets-2027": ["vi-2027", import.meta.glob("./reading/vi-2027/T*.json", { import: "default" })],
  "essential-600": ["vi-600", import.meta.glob("./reading/vi-600/T*.json", { import: "default" })],
};
const [RVI_DIR, RVI] = RVI_SETS[window.ETS_ACTIVE_SOURCE?.id] || ["vi", import.meta.glob("./reading/vi/T*.json", { import: "default" })];
const rviCache = {};
const rviPath = (t) => `./reading/${RVI_DIR}/T${pad(t)}.json`;
const hasReadingVi = (tests) => tests.some((t) => RVI[rviPath(t)]);
function useReadingVi(tests, on) {
  const [, bump] = useState(0);
  const key = tests.join(",");
  useEffect(() => {
    if (!on) return;
    let alive = true;
    for (const t of tests) {
      const p = rviPath(t);
      if (rviCache[p] || !RVI[p]) continue;
      RVI[p]().then(
        (d) => {
          rviCache[p] = d;
          if (alive) bump((n) => n + 1);
        },
        () => {},
      );
    }
    return () => {
      alive = false;
    };
  }, [key, on]); // eslint-disable-line react-hooks/exhaustive-deps
  return (t) => rviCache[rviPath(t)] || null;
}
const sameText = (a, b) => String(a || "").replace(/\s+/g, " ").trim().toLowerCase() === String(b || "").replace(/\s+/g, " ").trim().toLowerCase();
const p6Range = (q) => (q.sibs?.length ? `${q.sibs[0].n}-${q.sibs[q.sibs.length - 1].n}` : "");
const VI_PREF = "ets-xm-vi";

// Song ngữ từng dòng: bản dịch giữ đúng số dòng (không tính dòng trống) như bản gốc; lệch thì hiện bản dịch thành khối riêng.
function BiText({ text, vi, marks }) {
  if (!vi) return <Rich text={text} marks={marks} />;
  const src = String(text || "").split("\n");
  const tr = String(vi).split("\n").filter((l) => l.trim());
  if (tr.length !== src.filter((l) => l.trim()).length)
    return (
      <>
        <Rich text={text} marks={marks} />
        <span className="xm-vi-block" lang="vi">
          <Rich text={vi} marks={marks} />
        </span>
      </>
    );
  let k = 0;
  return src.map((l, i) => {
    if (!l.trim()) return <span key={i} className="xm-l gap" />;
    const t = tr[k++];
    return (
      <span key={i} className="xm-l">
        <span className="xm-l-en">
          <Rich text={l} marks={marks} />
        </span>
        {/* tên riêng, số tiền… giống hệt bản gốc thì không lặp lại */}
        {!sameText(l, t) && (
          <span className="xm-l-vi" lang="vi">
            <Rich text={t} marks={marks} />
          </span>
        )}
      </span>
    );
  });
}
function Rich({ text, cur, marks }) {
  // Đoạn văn có chỗ trống dạng [131] hoặc [1]..[4]: thay bằng ô số.
  const parts = String(text || "").split(/\[(\d+)\]/);
  return parts.map((p, i) =>
    i % 2 ? (
      <span key={i} className={"xm-gap" + (+p === cur ? " cur" : "") + (marks?.[p] ? " " + marks[p] : "")}>
        {p}
      </span>
    ) : (
      <React.Fragment key={i}>{p}</React.Fragment>
    ),
  );
}
function Stem({ q, fill }) {
  const bits = String(q.q).split(/_{3,}/);
  return (
    <p className="xm-stem">
      {bits.map((b, i) => (
        <React.Fragment key={i}>
          {b}
          {i < bits.length - 1 && <span className={"xm-blank" + (fill ? " fill" : "")}>{fill || "\u00a0"}</span>}
        </React.Fragment>
      ))}
    </p>
  );
}

function Sheet({ icon: Icon, tone = "", title, children, actions, onClose }) {
  const ref = useRef();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"realm-pop xm-sheet " + tone}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {Icon && (
        <span className="xm-sheet-ico">
          <Icon size={26} />
        </span>
      )}
      <h3>{title}</h3>
      {children}
      <div className="xm-sheet-actions">
        {actions.map(([label, fn, kind]) => (
          <button key={label} className={"btn " + (kind || "")} onClick={fn}>
            {label}
          </button>
        ))}
      </div>
    </dialog>
  );
}

/* ---------------- màn chọn đề ---------------- */
function Setup({ params, onStart, onResume, onOpen }) {
  const { QS, TOPIC, tests } = data();
  const ans = readJSON(PKEY, {})?.ans || {};
  const [hist, setHist] = useState(readHistory);
  const [draft, setDraft] = useState(readDraft);
  // Chọn nhiều đề: 1 đề → làm Full test được; từ 2 đề trở lên → luyện tập trộn câu.
  const [sel, setSel] = useState(() => (params.topic ? [...tests] : [+(params.test || tests[0] || 1)]));
  const [mode, setMode] = useState(params.topic || params.part ? "practice" : "full");
  const [parts, setParts] = useState(() => (params.part ? [+params.part] : [5, 6, 7]));
  const [topic, setTopic] = useState(params.topic || "all");
  const [limit, setLimit] = useState("0");
  const [order, setOrder] = useState("seq");
  const [lookupFull, setLookupFull] = useState(false);
  const [lookupPractice, setLookupPractice] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const isAll = sel.length > 1;
  const allTests = sel.length === tests.length && tests.length > 1;
  const pickTest = (t) =>
    setSel((l) => (l.includes(t) ? (l.length > 1 ? l.filter((x) => x !== t) : l) : [...l, t].sort((a, b) => a - b)));
  const m = isAll ? "practice" : mode;
  const inTest = useMemo(() => sorted(QS.filter((q) => sel.includes(q.test))), [QS, sel]);
  const topics = useMemo(() => [...new Set(inTest.filter((q) => parts.includes(q.part)).map((q) => q.topic))], [inTest, parts]);
  const scope = useMemo(
    () => (m === "full" ? inTest : inTest.filter((q) => parts.includes(q.part) && (!topics.includes(topic) || q.topic === topic))),
    [m, inTest, parts, topic, topics],
  );
  const wrong = scope.filter((q) => ans[q.id] && !ans[q.id].ok);
  const mark = (h) => (names.byLesson ? h.correct : h.score);
  const best = useMemo(() => {
    const b = {};
    for (const h of hist) if (h.mode === "full" && (names.byLesson || h.score != null) && (!b[h.test] || mark(h) > mark(b[h.test]))) b[h.test] = h;
    return b;
  }, [hist]);
  const secs = m === "full" ? fullSecs(scope.length) : limit === "pace" ? (names.byLesson ? minutes(scope.length) * 60 : scope.length * PACE) : +limit * 60;
  const title = (list, kind) =>
    (allTests ? (names.byLesson ? names.all(tests.length) : "Tất cả đề") : names.list(sel)) +
    (kind === "full" ? " · " + names.whole : kind === "mistakes" ? " · Câu sai" : " · " + [...new Set(list.map((q) => "P" + q.part))].join("+"));
  const start = (list, kind) => {
    if (!list.length) return;
    if (order === "rand" && kind !== "full") {
      const g = new Map();
      list.forEach((q) => {
        const k = groupKey(q);
        if (!g.has(k)) g.set(k, []);
        g.get(k).push(q);
      });
      const arr = [...g.values()];
      for (let i = arr.length - 1; i > 0; i--) {
        const j = (Math.random() * (i + 1)) | 0;
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      list = arr.flat();
    }
    play("open");
    onStart({
      id: Date.now().toString(36),
      title: title(list, kind),
      test: allTests ? "all" : isAll ? sel.join(",") : sel[0],
      mode: kind,
      qids: list.map((q) => q.id),
      limit: kind === "full" ? fullSecs(list.length) : kind === "mistakes" ? 0 : secs,
      elapsed: 0,
      answers: {},
      flags: {},
      lookups: 0,
      allowLookup: kind === "full" ? lookupFull : lookupPractice,
      startedAt: Date.now(),
    });
  };
  const toggle = (p) => setParts((ps) => (ps.includes(p) ? (ps.length > 1 ? ps.filter((x) => x !== p) : ps) : [...ps, p].sort()));
  const count = (p) => inTest.filter((q) => q.part === p).length;
  const shown = showAll ? hist : hist.slice(0, 6);
  const power = useElementPower("hoa");
  // Số câu đã làm của từng đề.
  const progress = useMemo(() => {
    const p = Object.fromEntries(tests.map((t) => [t, { done: 0, total: 0 }]));
    for (const q of QS) if (p[q.test]) (p[q.test].total++, ans[q.id] && p[q.test].done++);
    for (const t of tests) p[t].total ||= 1;
    return p;
  }, [QS, tests]);
  const doneAll = tests.reduce((n, t) => n + progress[t].done, 0);
  return (
    <div className="xs rp">
      <RealmHead el="hoa" title="Luyện đề" power={power} note={`${tests.length} ${names.many} · đã làm ${doneAll.toLocaleString("vi-VN")}/${QS.length.toLocaleString("vi-VN")} câu`} />
      {draft && (
        <div className="realm-card xs-resume">
          <h2>
            <Timer size={21} /> {draft.title}
          </h2>
          <div className="rp-facts">
            <span>
              <Check size={15} /> {Object.keys(draft.answers || {}).length}/{draft.qids.length}
            </span>
            <span>
              <Clock size={15} /> {draft.limit ? fmt(draft.limit - draft.elapsed) : fmt(draft.elapsed)}
            </span>
          </div>
          <div className="xs-resume-go">
            <button className="btn" onClick={() => onResume(draft)}>
              <Play size={16} fill="currentColor" /> Tiếp tục
            </button>
            <button
              className="icon-btn"
              title="Bỏ bài đang làm"
              aria-label="Bỏ bài đang làm"
              onClick={() => {
                writeJSON(DKEY, null);
                setDraft(null);
                play("delete");
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}

      <div className="rp-top">
        <section className="realm-card rp-pick" aria-label="Chọn đề">
          <RealmTabs
            label="Kiểu làm bài"
            items={[
              {
                key: "full",
                label: names.byLesson ? names.whole : "Full test (100 câu)",
                icon: Flame,
                on: m === "full",
                title: isAll ? names.byLesson ? "Trọn bài làm từng bài một: sẽ giữ lại bài đầu tiên đang chọn" : "Full test làm từng đề một: sẽ giữ lại đề đầu tiên đang chọn" : undefined,
                onClick: () => {
                  if (isAll) setSel([sel[0]]);
                  setMode("full");
                },
              },
              { key: "practice", label: "Luyện tập", icon: Target, on: m === "practice", onClick: () => setMode("practice") },
            ]}
          />
          <div className={"rp-cells" + (names.byLesson ? " many" : "")} role="listbox" aria-multiselectable="true" aria-label="Chọn đề (chọn nhiều được)">
            {tests.map((t) => {
              const { done, total } = progress[t];
              const on = sel.includes(t);
              return (
                <button key={t} role="option" aria-selected={on} aria-label={`${names.byLesson ? names.long(t) : `Đề ${t}`}, đã làm ${done}/${total} câu`} title={names.byLesson ? names.long(t) : undefined} className={"rp-cell" + (names.isReview(t) ? " review" : "") + (on ? " on" : "")} onClick={() => pickTest(t)}>
                  {on && <Seal el="hoa" />}
                  <b>{names.short(t)}</b>
                  {best[t] ? (
                    <small title={names.byLesson ? `${names.whole} cao nhất: ${best[t].correct}/${best[t].total}` : "Điểm cao nhất (ước tính)"}>
                      <Trophy size={11} /> {mark(best[t])}
                    </small>
                  ) : (
                    <span className="rp-done" title={`Đã làm ${done}/${total} câu`}>
                      <i style={{ width: (done / total) * 100 + "%" }} />
                    </span>
                  )}
                </button>
              );
            })}
            <button role="option" aria-selected={allTests} className={"rp-cell all" + (allTests ? " on" : "")} onClick={() => setSel(allTests ? [tests[0]] : [...tests])} title={allTests ? "Bỏ chọn tất cả" : `Chọn tất cả ${names.many}`}>
              Tất cả
            </button>
          </div>
          {m === "practice" && (
            <>
              <hr className="rp-sep" />
              <div className="xs-parts" role="group" aria-label="Phần thi">
                {[5, 6, 7].map((p) => (
                  <label key={p} className={"xs-part" + (parts.includes(p) ? " on" : "")}>
                    <input type="checkbox" checked={parts.includes(p)} disabled={!count(p)} onChange={() => toggle(p)} />
                    <b>Part {p}</b>
                    <small>{count(p)}</small>
                  </label>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="realm-card rp-mission" aria-labelledby="rp-mission">
          <h2 id="rp-mission">
            <ElementIcon element="hoa" size={26} /> Nhiệm vụ Hành Hỏa: {allTests ? `tất cả ${names.many}` : sel.length === 1 ? names.long(sel[0]) : names.list(sel)}
          </h2>
          {m === "practice" && (
            <div className="xs-fields">
              <label title="Dạng câu">
                <Target size={15} />
                <select value={topics.includes(topic) ? topic : "all"} onChange={(e) => setTopic(e.target.value)} aria-label="Dạng câu">
                  <option value="all">Mọi dạng câu</option>
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {TOPIC[t] || t}
                    </option>
                  ))}
                </select>
              </label>
              <label title="Thời gian">
                <Clock size={15} />
                <select value={limit} onChange={(e) => setLimit(e.target.value)} aria-label="Thời gian làm bài">
                  <option value="0">Không giới hạn</option>
                  <option value="pace">Như thi thật · {minutes(scope.length)}′</option>
                  {[5, 10, 15, 20, 30, 45, 60, 75].map((n) => (
                    <option key={n} value={n}>
                      {n} phút
                    </option>
                  ))}
                </select>
              </label>
              <label title="Thứ tự">
                <Shuffle size={15} />
                <select value={order} onChange={(e) => setOrder(e.target.value)} aria-label="Thứ tự câu">
                  <option value="seq">Theo đề gốc</option>
                  <option value="rand">Xáo theo bộ câu</option>
                </select>
              </label>
            </div>
          )}
          <div className="rp-facts">
            <span>
              <FileText size={15} /> {scope.length} câu
            </span>
            {secs > 0 && (
              <span>
                <Clock size={15} /> {Math.round(secs / 60)} phút
              </span>
            )}
            <span>
              <Eye size={15} /> Chấm khi nộp
            </span>
            <label className="rp-lookup" title="Cho phép tra từ trong lúc làm bài (mọi lượt tra đều được ghi lại)">
              <Search size={15} /> Cho tra từ
              <input
                type="checkbox"
                role="switch"
                checked={m === "full" ? lookupFull : lookupPractice}
                onChange={(e) => (m === "full" ? setLookupFull : setLookupPractice)(e.target.checked)}
              />
              <i aria-hidden="true" />
            </label>
          </div>
          <button className="btn rp-go" disabled={!scope.length} onClick={() => start(scope, m)}>
            <Play size={18} fill="currentColor" /> Bắt đầu ngay — {scope.length} câu{secs ? ` · ${Math.round(secs / 60)}′` : ""}
          </button>
          {wrong.length > 0 && (
            <div className="rp-also">
              <button type="button" onClick={() => start(wrong, "mistakes")} title="Làm lại các câu đã sai trong phạm vi đang chọn">
                <RotateCcw size={14} /> Làm lại {wrong.length} câu sai
              </button>
            </div>
          )}
          <RealmReward el="hoa" power={power} questions={scope.length} />
        </section>
      </div>

      <section className="realm-card rp-list" aria-labelledby="rp-history">
        <h2 id="rp-history">
          <ScrollText size={21} /> Lịch sử luyện đề
        </h2>
        {hist.length ? (
          <div className="rp-table">
          <table>
            <thead>
              <tr>
                <th>{names.byLesson ? names.one : "Đề"}</th>
                <th>Kết quả</th>
                <th>Thời điểm</th>
                <th className="rp-wide">Làm trong</th>
                <th>
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((h) => {
                const rate = h.total ? h.correct / h.total : 0;
                return (
                  <tr key={h.id} onClick={() => onOpen(h)}>
                    <td>{h.title}</td>
                    <td>
                      <i className={"rp-dot " + (rate >= 0.8 ? "good" : rate >= 0.5 ? "mid" : "low")} aria-hidden="true" />
                      {h.correct}/{h.total}
                      {h.score != null && <small>{h.score} điểm</small>}
                    </td>
                    <td>{new Date(h.at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="rp-wide">
                      {fmt(h.secs)}
                      {h.lookups ? <small title="Số lần tra từ"><Search size={11} /> {h.lookups}</small> : null}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="rp-review"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen(h);
                        }}
                      >
                        Xem lại
                      </button>
                      <button
                        type="button"
                        className="rp-del"
                        aria-label={`Xóa lần làm ${h.title}`}
                        title="Xóa lần làm này"
                        onClick={(e) => {
                          e.stopPropagation();
                          const next = readHistory().filter((x) => x.id !== h.id);
                          writeJSON(HKEY, next);
                          setHist(next);
                          play("delete");
                        }}
                      >
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        ) : (
          <p className="rp-empty realm-sub">Chưa có bài nào. Kết quả sẽ hiện ở đây sau khi bạn nộp bài đầu tiên.</p>
        )}
        {hist.length > 6 && (
          <button className="rp-more" onClick={() => setShowAll(!showAll)}>
            {showAll ? "Thu gọn" : `Xem thêm ${hist.length - 6} lần làm`}
          </button>
        )}
      </section>
    </div>
  );
}

/* ---------------- tờ đề (làm bài & xem lại) ---------------- */
function Paper({ session, review, onAnswer, onFlag, onSubmit, onExit, remaining, jumpTo }) {
  const { QS, TOPIC } = data();
  const QBY = useMemo(() => Object.fromEntries(QS.map((q) => [q.id, q])), [QS]);
  const qs = useMemo(() => session.qids.map((id) => QBY[id]).filter(Boolean), [session.qids, QBY]);
  const partList = useMemo(() => [...new Set(qs.map((q) => q.part))], [qs]);
  const [part, setPart] = useState(() => (jumpTo ? QBY[jumpTo]?.part : null) ?? partList[0]);
  const [navOpen, setNavOpen] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [showVi, setShowVi] = useState(() => localStorage.getItem(VI_PREF) !== "0");
  const tests = useMemo(() => [...new Set(qs.map((q) => q.test))].sort((a, b) => a - b), [qs]);
  const viOf = useReadingVi(tests, !!review);
  const canVi = !!review && hasReadingVi(tests);
  const viOn = canVi && showVi;
  const vq = (q) => {
    const v = viOn ? viOf(q.test) : null;
    if (!v) return null;
    return q.part === 5 ? v.p5?.[q.n] : q.part === 6 ? v.p6?.[p6Range(q)]?.qs?.[q.n] : v.p7?.[q.range]?.qs?.[q.n];
  };
  const toggleVi = () => {
    const on = !showVi;
    setShowVi(on);
    try {
      localStorage.setItem(VI_PREF, on ? "1" : "0");
    } catch {}
  };
  const pending = useRef(jumpTo || null);
  const paperRef = useRef();
  const groups = useMemo(() => {
    const m = new Map();
    for (const q of qs) {
      if (q.part !== part) continue;
      if (review && onlyWrong && review[q.id]?.ok) continue;
      const k = groupKey(q);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(q);
    }
    return [...m.values()];
  }, [qs, part, review, onlyWrong]);
  useEffect(() => {
    const id = pending.current;
    if (id) {
      pending.current = null;
      requestAnimationFrame(() => {
        const el = document.getElementById("q-" + id);
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.classList.add("pulse");
        setTimeout(() => el?.classList.remove("pulse"), 1200);
      });
    } else window.scrollTo({ top: 0, behavior: "smooth" });
  }, [part, onlyWrong]);
  const go = (q) => {
    setNavOpen(false);
    if (q.part !== part) {
      pending.current = q.id;
      setPart(q.part);
    } else {
      const el = document.getElementById("q-" + q.id);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.classList.add("pulse");
      setTimeout(() => el?.classList.remove("pulse"), 1200);
    }
  };
  const answers = review ? Object.fromEntries(Object.entries(review).map(([k, v]) => [k, v.sel])) : session.answers;
  const answered = qs.filter((q) => answers[q.id] != null).length;
  const flagged = qs.filter((q) => session.flags[q.id]).length;
  const low = remaining != null && remaining <= 300;
  const state = (q) => (review ? (review[q.id]?.sel == null ? "skip" : review[q.id].ok ? "ok" : "no") : answers[q.id] != null ? "done" : "");
  return (
    <div className={"xm" + (review ? " is-review" : "")}>
      <header className="xm-bar">
        <button className="icon-btn" onClick={onExit} aria-label={review ? "Quay lại kết quả" : "Thoát (bài làm được lưu)"} title={review ? "Quay lại" : "Thoát · đã lưu"}>
          {review ? <ChevronLeft size={20} /> : <X size={20} />}
        </button>
        <b className="xm-title">{session.title}</b>
        {partList.length > 1 && (
          <div className="seg xm-parts" role="tablist">
            {partList.map((p) => (
              <button key={p} role="tab" aria-selected={p === part} className={p === part ? "on" : ""} onClick={() => setPart(p)}>
                P{p}
              </button>
            ))}
          </div>
        )}
        <span className="xm-spacer" />
        {canVi && (
          <button type="button" className={"xm-vi" + (showVi ? " on" : "")} aria-pressed={showVi} onClick={toggleVi} title="Hiện / ẩn bản dịch tiếng Việt">
            <Languages size={15} /> <span>Bản dịch</span>
          </button>
        )}
        {review ? (
          <label className="xm-only" title="Chỉ xem câu sai / bỏ qua">
            <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
            <X size={14} />
          </label>
        ) : (
          <>
            {!session.allowLookup && (
              <span className="xm-lock" title="Tra từ đã khóa">
                <Lock size={15} />
              </span>
            )}
            <span className={"xm-timer" + (low ? " low" : "")} title={session.limit ? "Thời gian còn lại" : "Thời gian đã làm"} aria-live="off">
              <Clock size={16} /> {fmt(remaining ?? session.elapsed)}
            </span>
          </>
        )}
        <button className="icon-btn xm-navbtn" onClick={() => setNavOpen(!navOpen)} aria-label="Bảng câu hỏi" aria-expanded={navOpen}>
          <LayoutGrid size={18} />
        </button>
        {!review && (
          <button className="btn xm-submit" onClick={onSubmit} aria-label="Nộp bài">
            <Send size={15} /> <span className="xm-submit-t">Nộp bài</span>
          </button>
        )}
      </header>

      <div className="xm-body">
        <div className="xm-paper" ref={paperRef}>
          {groups.map((g) => {
            const f = g[0];
            const v6 = viOn && f.part === 6 ? viOf(f.test)?.p6?.[p6Range(f)] : null;
            const v7 = viOn && f.part === 7 ? viOf(f.test)?.p7?.[f.range] : null;
            const passage =
              f.part === 6 ? (
                <div className="realm-sub xm-doc">
                  {f.ptitle && (
                    <h4>
                      {f.ptitle}
                      {v6?.title && <small> · {v6.title}</small>}
                    </h4>
                  )}
                  <div className={"xm-text" + (v6 ? " bi" : "")}>
                    <BiText text={f.passage} vi={v6?.text} marks={review ? Object.fromEntries(g.map((q) => [q.n, state(q)])) : null} />
                  </div>
                </div>
              ) : f.part === 7 ? (
                f.docs.map((d, i) => (
                  <div className="realm-sub xm-doc" key={i}>
                    {d.title && (
                      <h4>
                        {d.title}
                        {v7?.docs?.[i]?.title && <small> · {v7.docs[i].title}</small>}
                      </h4>
                    )}
                    <div className={"xm-text" + (v7 ? " bi" : "")}>
                      <BiText text={d.text} vi={v7?.docs?.[i]?.text} />
                    </div>
                  </div>
                ))
              ) : null;
            return (
              <section key={groupKey(f)} className={"realm-card is-plain xm-group" + (passage ? " has-passage" : "")}>
                {passage && (
                  <div className="xm-passage">
                    {f.part === 7 && <span className="xm-range">{f.range}</span>}
                    {passage}
                  </div>
                )}
                <div className="xm-qs">
                  {g.map((q) => {
                    const sel = answers[q.id];
                    const st = state(q);
                    const v = vq(q);
                    return (
                      <article key={q.id} id={"q-" + q.id} className={"xm-q " + st}>
                        <div className="xm-q-head">
                          <button
                            className={"xm-num" + (session.flags[q.id] ? " flag" : "")}
                            onClick={() => !review && onFlag(q.id)}
                            title={review ? "" : session.flags[q.id] ? "Bỏ đánh dấu" : "Đánh dấu để xem lại"}
                            aria-pressed={!!session.flags[q.id]}
                            data-sound="flag"
                          >
                            {q.n}
                            {session.flags[q.id] && <Flag size={10} fill="currentColor" />}
                          </button>
                          {q.q ? q.part === 5 ? <Stem q={q} fill={review ? q.opts[L.indexOf(q.ans)] : null} /> : <p className="xm-stem">{q.q}</p> : null}
                          {review && <span className="xm-topic">{TOPIC[q.topic] || q.topic}</span>}
                        </div>
                        {v?.q && (
                          <p className="xm-q-vi" lang="vi">
                            {v.q}
                          </p>
                        )}
                        <div className="xm-opts" role="radiogroup" aria-label={"Câu " + q.n}>
                          {q.opts.map((o, k) => {
                            const cls = review ? (L[k] === q.ans ? " is-ok" : k === sel ? " is-no" : "") : k === sel ? " on" : "";
                            return (
                              <label key={k} className={"realm-sub xm-opt" + cls}>
                                <input type="radio" name={"q-" + q.id} checked={k === sel} disabled={!!review} onChange={() => onAnswer(q.id, k)} />
                                <span className="xm-bub">{L[k]}</span>
                                <span className="xm-opt-t">
                                  {o}
                                  {v?.opts?.[k] && !sameText(v.opts[k], o) && (
                                    <small className="xm-opt-vi" lang="vi">
                                      {v.opts[k]}
                                    </small>
                                  )}
                                </span>
                                {review && L[k] === q.ans && <Check size={16} className="xm-mark" />}
                                {review && k === sel && L[k] !== q.ans && <X size={16} className="xm-mark" />}
                              </label>
                            );
                          })}
                        </div>
                        {review && q.exp && (
                          <details className="realm-sub xm-exp" open={st !== "ok"}>
                            <summary>
                              {st === "ok" ? <Check size={14} /> : st === "skip" ? <Minus size={14} /> : <X size={14} />} Đáp án {q.ans}
                            </summary>
                            <p>{q.exp}</p>
                          </details>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {!groups.length && (
            <div className="realm-card is-plain xm-empty">
              <Check size={28} />
            </div>
          )}
          {!review && (
            <div className="xm-foot">
              {partList.indexOf(part) < partList.length - 1 ? (
                <button className="btn" onClick={() => setPart(partList[partList.indexOf(part) + 1])}>
                  Part {partList[partList.indexOf(part) + 1]} →
                </button>
              ) : (
                <button className="btn" onClick={onSubmit}>
                  <Send size={15} /> Nộp bài
                </button>
              )}
            </div>
          )}
        </div>

        <aside
          className={"realm-card is-plain xm-nav" + (navOpen ? " open" : "") + (review ? "" : " xm-fire")}
          aria-label="Bảng câu hỏi"
        >
          <div className="xm-nav-head">
            {review ? (
              <>
                <span className="ok">
                  <Check size={14} /> {qs.filter((q) => review[q.id]?.ok).length}
                </span>
                <span className="no">
                  <X size={14} /> {qs.filter((q) => review[q.id]?.sel != null && !review[q.id].ok).length}
                </span>
                <span>
                  <Minus size={14} /> {qs.filter((q) => review[q.id]?.sel == null).length}
                </span>
              </>
            ) : (
              <>
                <span title="Đã làm">
                  <Check size={14} /> {answered}/{qs.length}
                </span>
                <span title="Đánh dấu" className="fl">
                  <Flag size={13} /> {flagged}
                </span>
              </>
            )}
            <button className="icon-btn xm-navclose" onClick={() => setNavOpen(false)} aria-label="Đóng bảng câu hỏi">
              <X size={16} />
            </button>
          </div>
          <div className="xm-progress">
            <i style={review ? { width: (answered / (qs.length || 1)) * 100 + "%" } : { "--done": answered ? answered / qs.length : 0 }}>
              {!review && answered > 0 && <ElementIcon key={answered} element="hoa" />}
            </i>
          </div>
          <div className="xm-nav-scroll">
          {partList.map((p) => (
            <section key={p}>
              <h5>Part {p}</h5>
              <div className="xm-grid">
                {qs
                  .filter((q) => q.part === p)
                  .map((q) => (
                    <button
                      key={q.id}
                      className={"xm-cell " + state(q) + (session.flags[q.id] ? " flag" : "")}
                      onClick={() => go(q)}
                      aria-label={"Câu " + q.n}
                      data-sound="tick"
                    >
                      {q.n}
                    </button>
                  ))}
              </div>
            </section>
          ))}
          </div>
          {!review && (
            <button className="btn xm-submit-side" onClick={onSubmit}>
              <Send size={15} /> Nộp bài
            </button>
          )}
        </aside>
        {navOpen && <div className="xm-scrim" onClick={() => setNavOpen(false)} />}
      </div>
    </div>
  );
}

/* ---------------- kết quả ---------------- */
function Result({ entry, onReview, onRetry, onBack }) {
  const { QS, TOPIC } = data();
  const QBY = useMemo(() => Object.fromEntries(QS.map((q) => [q.id, q])), [QS]);
  const qs = entry.qids.map((id) => QBY[id]).filter(Boolean);
  const r = (q) => entry.review[q.id] || { sel: null, ok: false };
  const byPart = [5, 6, 7]
    .map((p) => {
      const l = qs.filter((q) => q.part === p);
      return { p, n: l.length, ok: l.filter((q) => r(q).ok).length };
    })
    .filter((x) => x.n);
  const byTopic = useMemo(() => {
    const m = new Map();
    for (const q of qs) {
      if (!m.has(q.topic)) m.set(q.topic, []);
      m.get(q.topic).push(q);
    }
    return [...m].map(([t, l]) => ({ t, l, ok: l.filter((q) => r(q).ok).length })).sort((a, b) => a.ok / a.l.length - b.ok / b.l.length);
  }, [entry]);
  const pct = entry.total ? Math.round((entry.correct / entry.total) * 100) : 0;
  const wrongIds = qs.filter((q) => !r(q).ok).map((q) => q.id);
  return (
    <div className="xr rp">
      <div className="realm-card xr-hero">
        <div className="xr-ring" style={{ "--p": pct }}>
          <div>
            {entry.score != null ? (
              <>
                <b>{entry.score}</b>
                <small>/495</small>
              </>
            ) : (
              <>
                <b>{pct}%</b>
                <small>
                  {entry.correct}/{entry.total}
                </small>
              </>
            )}
          </div>
        </div>
        <div className="xr-head">
          <h1>{entry.title}</h1>
          <div className="rp-facts xr-stats">
            <span className="ok" title="Đúng">
              <Check size={16} /> {entry.correct}
            </span>
            <span className="no" title="Sai">
              <X size={16} /> {entry.wrong}
            </span>
            <span title="Bỏ qua">
              <Minus size={16} /> {entry.skipped}
            </span>
            <span title="Thời gian làm bài">
              <Clock size={16} /> {fmt(entry.secs)}
            </span>
            {entry.lookups > 0 && (
              <span title="Số lần tra từ khi làm bài" className="warn">
                <Search size={16} /> {entry.lookups}
              </span>
            )}
            {entry.timeout && (
              <span title="Hết giờ, tự nộp" className="warn">
                <Timer size={16} />
              </span>
            )}
          </div>
          <div className="xr-actions">
            <button className="btn" onClick={() => onReview(null)}>
              <Eye size={16} /> Xem lại
            </button>
            {wrongIds.length > 0 && (
              <button className="btn ghost" onClick={() => onRetry(wrongIds)} title="Làm lại câu sai & bỏ qua">
                <RotateCcw size={15} /> {wrongIds.length}
              </button>
            )}
            <button className="btn ghost" onClick={onBack} title="Danh sách đề">
              <LayoutGrid size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className="xr-cols">
        <section className="realm-card rp-list xr-parts">
          {byPart.map((x) => (
            <div key={x.p} className="xr-bar">
              <b>Part {x.p}</b>
              <div className="xr-track">
                <i style={{ width: (x.ok / x.n) * 100 + "%" }} />
              </div>
              <span>
                {x.ok}/{x.n}
              </span>
            </div>
          ))}
          <h2>
            <Target size={21} /> Dạng câu
          </h2>
          <div className="rp-table">
            <table className="xr-topics">
              <tbody>
                {byTopic.map(({ t, l, ok }) => (
                  <tr key={t}>
                    <td>{TOPIC[t] || t}</td>
                    <td className="num">
                      {ok}/{l.length}
                    </td>
                    <td className="cells">
                      {l.map((q) => (
                        <button key={q.id} className={"xm-cell sm " + (r(q).sel == null ? "skip" : r(q).ok ? "ok" : "no")} onClick={() => onReview(q.id)} data-sound="tick">
                          {q.n}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="realm-card rp-list xr-key">
          <h2>
            <Check size={21} /> Đáp án
          </h2>
          <div className="xr-keygrid">
            {qs.map((q) => {
              const x = r(q);
              return (
                <button key={q.id} className={"realm-sub xr-k" + (x.sel == null ? "" : x.ok ? " is-ok" : " is-no")} onClick={() => onReview(q.id)} data-sound="tick">
                  <b>{q.n}</b>
                  <span>{q.ans}</span>
                  <small>{x.sel == null ? "–" : x.ok ? <Check size={12} /> : L[x.sel]}</small>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------------- điều phối ---------------- */
function grade(session, timeout = false) {
  const { QS } = data();
  const QBY = Object.fromEntries(QS.map((q) => [q.id, q]));
  const review = {};
  let correct = 0,
    wrong = 0,
    skipped = 0;
  for (const id of session.qids) {
    const q = QBY[id];
    if (!q) continue;
    const sel = session.answers[id] ?? null;
    const ok = sel != null && L[sel] === q.ans;
    review[id] = { sel, ok };
    if (sel == null) skipped++;
    else if (ok) correct++;
    else wrong++;
  }
  const total = session.qids.length;
  return {
    id: session.id,
    at: Date.now(),
    title: session.title,
    test: session.test,
    mode: session.mode,
    qids: session.qids,
    review,
    flags: session.flags,
    total,
    correct,
    wrong,
    skipped,
    secs: session.elapsed,
    limit: session.limit,
    lookups: session.lookups || 0,
    timeout,
    score: session.mode === "full" && total === 100 ? readingScore(correct) : null,
  };
}

// Ghi kết quả vào tiến độ chung (ans/days) như màn cũ, cảnh báo từ trong câu Part 5 làm sai.
function persist(entry) {
  const { QS } = data();
  const QBY = Object.fromEntries(QS.map((q) => [q.id, q]));
  const S = readJSON(PKEY, {}) || {};
  S.ans = S.ans || {};
  S.days = S.days || {};
  let n = 0;
  const weak = [],
    logged = [];
  for (const [id, { sel, ok }] of Object.entries(entry.review)) {
    if (sel == null) continue;
    n++;
    logged.push({ ok, sub: QBY[id] ? `Part ${QBY[id].part}` : null });
    const p = S.ans[id] || {};
    S.ans[id] = { ok, t: Date.now(), n: (p.n || (p.t ? 1 : 0)) + 1, c: (p.c || (p.ok ? 1 : 0)) + (ok ? 1 : 0) };
    const q = QBY[id];
    if (!ok && q?.part === 5) weak.push(q);
  }
  const d = Math.floor(Date.now() / 864e5);
  S.days[d] = (S.days[d] || 0) + n;
  writeJSON(PKEY, S);
  writeJSON(HKEY, [entry, ...readHistory().filter((h) => h.id !== entry.id)].slice(0, 60));
  logResults("practice", logged);
  for (const q of weak) {
    const text = String(q.q).replace(/_{3,}/, q.opts[L.indexOf(q.ans)]);
    const ws = wordsInSentence(text, real);
    if (ws.length) flagWords(ws.map((w) => w.id), text);
  }
}

export function Exam({ query = "" }) {
  const params = useMemo(() => Object.fromEntries(new URLSearchParams(query)), [query]);
  const [view, setView] = useState("setup");
  const [session, setSession] = useState(null);
  const [entry, setEntry] = useState(null);
  const [jump, setJump] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [toast, setToast] = useState("");
  const submitted = useRef(false);
  const warned = useRef({});

  // Chế độ tập trung: ẩn thanh bên & thanh trên khi đang làm/xem lại bài.
  useEffect(() => {
    const focus = view === "exam" || view === "review";
    document.documentElement.classList.toggle("xm-focus", focus);
    return () => document.documentElement.classList.remove("xm-focus");
  }, [view]);

  // Ngữ cảnh tra từ: ghi nhận & (tùy chọn) khóa khi đang làm bài.
  useEffect(() => {
    if (view !== "exam" || !session) return;
    window.ETS_LOOKUP_CTX = { kind: "exam", label: session.title };
    window.ETS_LOOKUP_LOCK = !session.allowLookup;
    const onLog = () => setSession((s) => (s ? { ...s, lookups: (s.lookups || 0) + 1 } : s));
    addEventListener("ets-lookup-logged", onLog);
    return () => {
      window.ETS_LOOKUP_CTX = null;
      window.ETS_LOOKUP_LOCK = false;
      removeEventListener("ets-lookup-logged", onLog);
    };
  }, [view, session?.id, session?.allowLookup]);

  // Đồng hồ: tăng thời gian đã làm mỗi giây (dừng khi rời màn).
  useEffect(() => {
    if (view !== "exam") return;
    const t = setInterval(() => setSession((s) => (s ? { ...s, elapsed: s.elapsed + 1 } : s)), 1000);
    return () => clearInterval(t);
  }, [view]);

  // Tự lưu bài đang làm.
  useEffect(() => {
    if (view === "exam" && session && !submitted.current) writeJSON(DKEY, session);
  }, [view, session]);

  const remaining = session?.limit ? session.limit - session.elapsed : null;
  useEffect(() => {
    if (view !== "exam" || remaining == null) return;
    for (const [mark, msg] of [
      [300, "Còn 5 phút"],
      [60, "Còn 1 phút"],
    ])
      if (remaining <= mark && remaining > 0 && !warned.current[mark]) {
        warned.current[mark] = true;
        play("warn");
        setToast(msg);
        setTimeout(() => setToast(""), 3500);
      }
    if (remaining <= 0) finish(true);
  }, [remaining, view]);

  const begin = (s) => {
    submitted.current = false;
    warned.current = {};
    setSession(s);
    setView("exam");
  };
  const finish = (timeout = false) => {
    if (submitted.current || !session) return;
    submitted.current = true;
    const e = grade(session, timeout);
    persist(e);
    writeJSON(DKEY, null);
    setSheet(null);
    setEntry(e);
    setView("result");
    // hết giờ: chuông báo trước, rồi âm hoàn thành theo kết quả
    const ratio = e.total ? e.correct / e.total : 0;
    if (timeout) {
      play("warn");
      setTimeout(() => celebrate(ratio), 650);
    } else celebrate(ratio);
    window.scrollTo({ top: 0 });
  };
  const askSubmit = () => {
    const left = session.qids.filter((id) => session.answers[id] == null).length;
    const flagged = Object.values(session.flags).filter(Boolean).length;
    play("open");
    setSheet({
      icon: Send,
      title: "Nộp bài?",
      body: (
        <div className="xm-sheet-facts">
          {left > 0 && (
            <span className="warn">
              <Minus size={14} /> {left} câu chưa làm
            </span>
          )}
          {flagged > 0 && (
            <span>
              <Flag size={13} /> {flagged} câu đánh dấu
            </span>
          )}
          {!left && !flagged && (
            <span className="ok">
              <Check size={14} /> Đã làm hết
            </span>
          )}
        </div>
      ),
      actions: [
        ["Làm tiếp", () => setSheet(null), "ghost"],
        ["Nộp bài", () => finish(false)],
      ],
    });
  };
  const exit = () => {
    writeJSON(DKEY, session);
    setView("setup");
    setSession(null);
    play("close");
  };

  return (
    <div className="exam-root">
      {view === "setup" && <Setup params={params} onStart={begin} onResume={begin} onOpen={(h) => (setEntry(h), setView("result"))} />}
      {view === "exam" && session && (
        <Paper
          session={session}
          remaining={remaining}
          onAnswer={(id, k) => setSession((s) => ({ ...s, answers: { ...s.answers, [id]: k } }))}
          onFlag={(id) => setSession((s) => ({ ...s, flags: { ...s.flags, [id]: !s.flags[id] } }))}
          onSubmit={askSubmit}
          onExit={exit}
        />
      )}
      {view === "result" && entry && (
        <Result
          entry={entry}
          onReview={(id) => {
            setJump(id);
            setView("review");
          }}
          onRetry={(ids) =>
            begin({
              id: Date.now().toString(36),
              title: entry.title.replace(/ · .*$/, "") + " · Câu sai",
              test: entry.test,
              mode: "mistakes",
              qids: ids,
              limit: 0,
              elapsed: 0,
              answers: {},
              flags: {},
              lookups: 0,
              allowLookup: true,
              startedAt: Date.now(),
            })
          }
          onBack={() => setView("setup")}
        />
      )}
      {view === "review" && entry && (
        <Paper key={jump || "all"} session={{ ...entry, flags: entry.flags || {}, answers: {} }} review={entry.review} jumpTo={jump} onExit={() => setView("result")} />
      )}
      {sheet && (
        <Sheet icon={sheet.icon} title={sheet.title} actions={sheet.actions} onClose={() => setSheet(null)}>
          {sheet.body}
        </Sheet>
      )}
      {toast && (
        <div className="realm-pop xm-toast" role="status">
          <Timer size={15} /> {toast}
        </div>
      )}
    </div>
  );
}

// Làm đề nghe: phát liên tục audio của cả đề (hoặc các Part đã chọn) như phòng thi, tô phiếu trả lời,
// nộp bài → điểm theo Part, điểm quy đổi ước tính (full test) và phần chữa đề: bài nghe + bản dịch,
// từng đáp án kèm bản dịch, đáp án đúng / đã chọn và giải thích.
// File audio ETS đã gồm lời dẫn, câu hỏi và khoảng dừng sau mỗi câu → chỉ cần nối các file với một quãng nghỉ ngắn.
import React, { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, ChevronDown, Send, Timer, Headphones, CheckCircle2, XCircle, MinusCircle, ArrowLeft, Trophy, ListChecks, Image as ImageIcon, Volume2, Flag, Languages, Lightbulb, ChevronsUpDown, ExternalLink, FileText, Layers, SlidersHorizontal, ScrollText } from "lucide-react";
import { results as logResults } from "./study-log.js";
import { names, qRange } from "./test-label.js";
import { celebrate } from "./sound.js";
import { Seal } from "./Realm.jsx";
import { AUDIO, IMG, viLoader } from "./listen/source.js";
import "./listen-exam.css";

export const PART_INFO = {
  1: ["Part 1", "Mô tả tranh", "Chọn câu mô tả đúng nhất bức tranh."],
  2: ["Part 2", "Hỏi – đáp", "Nghe câu hỏi và chọn câu đáp phù hợp nhất."],
  3: ["Part 3", "Hội thoại", "Nghe hội thoại rồi trả lời 3 câu hỏi in sẵn."],
  4: ["Part 4", "Bài nói", "Nghe bài nói rồi trả lời 3 câu hỏi in sẵn."],
};
// thời lượng trung bình một bài (giây) theo Part, để ước tính thời gian làm
const AVG = { 1: 25, 2: 19, 3: 76, 4: 80 };
const GAP = 1400; // nghỉ giữa hai file audio (ms)
// Audio Part 3–4 của bộ theo bài (600 từ vựng) không đọc câu hỏi và không chừa thời gian trả lời: nghỉ 8 giây/câu như đề thật.
const AVG_LESSON = { 1: 17, 2: 19, 3: 38, 4: 51 };
const answerGap = (x) => (names.byLesson && x.group ? x.questions.length * 8000 : GAP);
const questionsOf = (x) => (x.group ? x.questions : [{ q: x.q, question: x.question, options: x.options, answer: x.answer }]);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// Điểm quy đổi ước tính (thang 5–495) từ số câu đúng / 100. Bảng thật của ETS đổi theo từng đề; đây chỉ để tham khảo.
export const scaledListening = (raw) => (raw <= 6 ? 5 : Math.min(495, Math.round((5 * raw + 20) / 5) * 5));
export const examMinutes = (items) => (names.byLesson ? Math.ceil : Math.round)(items.reduce((s, x) => s + (names.byLesson ? AVG_LESSON : AVG)[x.part] + answerGap(x) / 1000, 0) / 60);

export const countQ = (items) => items.reduce((s, x) => s + questionsOf(x).length, 0);

export function bestExam(store, test) {
  const list = (store.exams?.[test] || []).filter((e) => e.parts === "1234");
  return list.length ? list.reduce((a, b) => (b.ok > a.ok ? b : a)) : null;
}

// at: mở lại kết quả của một lần làm cũ (thời điểm nộp trong lịch sử).
export function ListenExam({ data, test, parts: partsParam, mode: modeParam, at, store, update }) {
  const t = data.find((d) => d.test === test) || data[0];
  const [parts, setParts] = useState(() => new Set(String(partsParam || "1234").split("").map(Number).filter((p) => p >= 1 && p <= 4)));
  const [mode, setMode] = useState(modeParam === "free" ? "free" : "real");
  const past = at && store.exams?.[test]?.find((e) => String(e.at) === at && e.picks);
  const [phase, setPhase] = useState(past ? "result" : "setup"); // setup · run · result
  const items = useMemo(() => t.items.filter((x) => parts.has(x.part)).sort((a, b) => (a.q || +a.group.split("-")[0]) - (b.q || +b.group.split("-")[0])), [t, parts]);
  const qs = useMemo(() => items.flatMap((x) => questionsOf(x).map((q) => ({ ...q, part: x.part, item: x }))), [items]);
  const [result, setResult] = useState(() => (past ? { ...grade(t, items, qs, past.picks, parts, past.mode, past.secs), at: past.at } : null));

  if (phase === "setup")
    return <Setup t={t} data={data} items={items} qs={qs} parts={parts} setParts={setParts} mode={mode} setMode={setMode} store={store} onStart={() => setPhase("run")} />;
  if (phase === "result" && result) return <Result t={t} items={items} res={result} onAgain={() => (setResult(null), setPhase("setup"))} />;
  return (
    <Run
      t={t}
      items={items}
      qs={qs}
      mode={mode}
      onSubmit={(ans, secs) => {
        const res = grade(t, items, qs, ans, parts, mode, secs);
        save(update, res, items, qs, ans);
        logResults("listening", qs.map((q) => ({ ok: ans[q.q] === q.answer, sub: "Làm đề" })));
        celebrate(res.ok / res.total);
        setResult(res);
        setPhase("result");
      }}
      onQuit={() => setPhase("setup")}
    />
  );
}

/* ---------------- chọn đề ---------------- */
function Setup({ t, data, items, qs, parts, setParts, mode, setMode, store, onStart }) {
  const full = parts.size === 4;
  const hist = (store.exams?.[t.test] || []).slice(-3).reverse();
  const toggle = (p) => {
    const n = new Set(parts);
    n.has(p) ? n.size > 1 && n.delete(p) : n.add(p);
    setParts(n);
  };
  return (
    <div className="lx rp">
      <a className="lx-back" href={`#/listening?t=${t.test}`}>
        <ArrowLeft size={15} /> Luyện nghe
      </a>
      <header className="realm-card lx-hero">
        <span className="lx-hero-ico">
          <Headphones size={26} />
        </span>
        <div>
          <small>Làm đề nghe</small>
          <h1>{names.long(t.test)}</h1>
          <p>Audio phát liên tục như phòng thi, bạn tô đáp án trên phiếu. Nộp bài để xem điểm từng Part và câu sai.</p>
        </div>
      </header>

      <section className="realm-card rp-list">
        <h2>
          <FileText size={21} /> {names.byLesson ? "Chọn bài" : "Chọn đề"}
        </h2>
        <div className={"rp-cells lx-tests" + (names.byLesson ? " many" : "")} role="radiogroup" aria-label="Chọn đề">
          {data.map((d) => {
            const b = bestExam(store, d.test), on = d.test === t.test;
            return (
              <a key={d.test} role="radio" aria-checked={on} title={names.byLesson ? names.long(d.test) : undefined} className={"rp-cell" + (on ? " on" : "")} href={`#/listening?exam=${d.test}&parts=${[...parts].sort().join("")}&mode=${mode}`}>
                {on && <Seal el="thuy" />}
                <b>{d.test}</b>
                {b && <small>{b.ok}/{b.total}</small>}
              </a>
            );
          })}
        </div>

        <h2>
          <Layers size={21} /> Phạm vi
        </h2>
        <div className="rp-cells wide lx-parts">
          <button type="button" className={"rp-cell" + (full ? " on" : "")} aria-pressed={full} onClick={() => setParts(new Set([1, 2, 3, 4]))}>
            {full && <Seal el="thuy" />}
            {names.whole}
            <small>Part 1–4 · {countQ(t.items)} câu</small>
          </button>
          {[1, 2, 3, 4].map((p) => {
            const n = t.items.filter((x) => x.part === p).reduce((s, x) => s + questionsOf(x).length, 0), on = !full && parts.has(p);
            return (
              <button key={p} type="button" className={"rp-cell" + (on ? " on" : "")} aria-pressed={on} onClick={() => (full ? setParts(new Set([p])) : toggle(p))}>
                {on && <Seal el="thuy" />}
                {PART_INFO[p][0]}
                <small>
                  {PART_INFO[p][1]} · {n} câu
                </small>
              </button>
            );
          })}
        </div>

        <h2>
          <SlidersHorizontal size={21} /> Cách làm
        </h2>
        <div className="lx-modes" role="radiogroup" aria-label="Cách làm">
          <button type="button" role="radio" aria-checked={mode === "real"} className={"realm-sub" + (mode === "real" ? " on" : "")} onClick={() => setMode("real")}>
            <Flag size={18} />
            <span>
              <b>Như thi thật</b>
              <small>Audio tự chạy hết {names.byLesson ? "bài" : "đề"}, không quay lại câu trước. Được tạm dừng khi cần.</small>
            </span>
          </button>
          <button type="button" role="radio" aria-checked={mode === "free"} className={"realm-sub" + (mode === "free" ? " on" : "")} onClick={() => setMode("free")}>
            <ListChecks size={18} />
            <span>
              <b>Luyện tự do</b>
              <small>Audio vẫn tự chuyển câu, nhưng được nghe lại, lùi/tiến và nhảy câu trên phiếu.</small>
            </span>
          </button>
        </div>

        <div className="lx-go">
          <p>
            <b>{qs.length} câu</b> · khoảng <b>{examMinutes(items)} phút</b> · đeo tai nghe và chuẩn bị sẵn sàng.
          </p>
          <button type="button" className="lx-primary" onClick={onStart}>
            <Play size={17} /> Bắt đầu làm bài
          </button>
        </div>
      </section>

      {hist.length > 0 && (
        <section className="realm-card rp-list">
          <h2>
            <ScrollText size={21} /> Lần làm gần đây · {names.label(t.test)}
          </h2>
          <ul className="rp-rows lx-hist">
            {hist.map((e) => (
              <li key={e.at} className="rp-row">
                <span>{new Date(e.at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                <span>{e.parts === "1234" ? names.whole : "Part " + e.parts.split("").join(", ")}</span>
                <b>
                  {e.ok}/{e.total}
                </b>
                {e.scaled && <em>≈ {e.scaled}</em>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------------- làm bài ---------------- */
function Run({ t, items, qs, mode, onSubmit, onQuit }) {
  const [i, setI] = useState(0),
    [ans, setAns] = useState({}),
    [paused, setPaused] = useState(false),
    [endedAt, setEndedAt] = useState(-1), // chỉ số câu vừa phát hết audio
    [time, setTime] = useState(0),
    [dur, setDur] = useState(0),
    [err, setErr] = useState(""),
    [needTap, setNeedTap] = useState(false),
    [secs, setSecs] = useState(0),
    [over, setOver] = useState(null); // đếm ngược tự nộp khi hết audio
  const el = useRef(null),
    pre = useRef(null),
    timer = useRef(0),
    pausedRef = useRef(false),
    iRef = useRef(0);
  if (!el.current) el.current = new Audio();
  pausedRef.current = paused;
  iRef.current = i;
  // "hết audio" gắn với đúng câu đã phát xong: sang câu mới thì tự thành false ngay trong
  // lần render đó, không còn sót trạng thái của câu trước (lỗi cũ: sang câu cuối là đếm
  // ngược tự nộp chạy luôn trong khi audio câu cuối mới bắt đầu)
  const ended = endedAt === i;
  const it = items[i];
  const last = i === items.length - 1;
  const filled = questionsOf(it).every((q) => ans[q.q]);
  const wait = filled ? GAP : answerGap(it); // tô đủ rồi thì sang câu tiếp luôn
  const free = mode === "free";
  const ansRef = useRef(ans);
  ansRef.current = ans;

  // sự kiện audio
  useEffect(() => {
    const a = el.current;
    a.preload = "auto";
    const on = {
      ended: () => setEndedAt(iRef.current),
      timeupdate: () => setTime(a.currentTime),
      loadedmetadata: () => setDur(a.duration),
      error: () => setErr("Không phát được audio của câu này."),
      playing: () => (setNeedTap(false), setErr("")),
    };
    for (const [k, f] of Object.entries(on)) a.addEventListener(k, f);
    return () => {
      for (const [k, f] of Object.entries(on)) a.removeEventListener(k, f);
      a.pause();
      a.removeAttribute("src");
      a.load();
      clearTimeout(timer.current);
    };
  }, []);
  // đổi câu → phát file của câu, tải trước file kế tiếp
  useEffect(() => {
    const a = el.current;
    clearTimeout(timer.current);
    setEndedAt(-1);
    setTime(0);
    setDur(0);
    setErr("");
    a.src = AUDIO + it.audio;
    if (!pausedRef.current) a.play().catch(() => setNeedTap(true));
    const nx = items[i + 1];
    if (nx) {
      pre.current = new Audio();
      pre.current.preload = "auto";
      pre.current.src = AUDIO + nx.audio;
    }
  }, [i]);
  // hết file → nghỉ ngắn rồi sang câu tiếp; hết đề → đếm ngược tự nộp
  useEffect(() => {
    if (!ended || paused) return;
    if (!last) timer.current = setTimeout(() => setI((k) => Math.min(k + 1, items.length - 1)), wait);
    else setOver((o) => (o == null ? 15 : o));
    return () => clearTimeout(timer.current);
  }, [ended, paused, last, wait]);
  useEffect(() => {
    if (over == null || paused) return;
    if (over <= 0) return onSubmit(ansRef.current, secs);
    const id = setTimeout(() => setOver(over - 1), 1000);
    return () => clearTimeout(id);
  }, [over, paused]);
  // đồng hồ làm bài (không tính lúc tạm dừng)
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);

  const togglePause = () => {
    const a = el.current;
    if (paused) {
      setPaused(false);
      if (!ended) a.play().catch(() => setNeedTap(true));
    } else {
      setPaused(true);
      a.pause();
    }
  };
  const goto = (k) => {
    if (k < 0 || k >= items.length) return;
    setOver(null);
    setEndedAt(-1);
    setI(k);
  };
  const replay = () => {
    const a = el.current;
    a.currentTime = 0;
    setEndedAt(-1);
    setOver(null); // nghe lại câu cuối thì dừng đếm ngược, hết audio sẽ đếm lại từ đầu
    setPaused(false);
    a.play().catch(() => setNeedTap(true));
  };
  const pick = (q, k) => setAns((s) => ({ ...s, [q]: k }));
  const submit = () => {
    const left = qs.length - Object.keys(ans).length;
    if (left && !confirm(`Còn ${left} câu chưa chọn đáp án. Nộp bài luôn?`)) return;
    el.current.pause();
    onSubmit(ans, secs);
  };
  const quit = () => confirm("Thoát bài làm? Đáp án đã chọn sẽ không được lưu.") && (el.current.pause(), onQuit());

  // phím tắt: A–D hoặc 1–4 tô câu đầu tiên chưa chọn của bài đang nghe; Space tạm dừng
  useEffect(() => {
    const h = (e) => {
      if (e.target.closest?.("input,textarea,select") || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Space") {
        e.preventDefault();
        return togglePause();
      }
      const L = it.part === 2 ? "ABC" : "ABCD";
      const k = /^[1-4]$/.test(e.key) ? L[+e.key - 1] : e.key.toUpperCase();
      if (!k || !L.includes(k) || e.key.length !== 1) return;
      const list = questionsOf(it);
      const q = list.find((x) => !ansRef.current[x.q]) || list[list.length - 1];
      pick(q.q, k);
    };
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  });

  const done = Object.keys(ans).length;
  const pct = ((i + (dur ? Math.min(time / dur, 1) : 0)) / items.length) * 100;
  const L = it.part === 2 ? "ABC" : "ABCD";
  const byPart = [1, 2, 3, 4].map((p) => [p, qs.filter((q) => q.part === p)]).filter(([, l]) => l.length);
  return (
    <div className="lx rp lx-run">
      <div className="realm-card is-plain lx-runbar">
        <button type="button" className="lx-ico" onClick={quit} aria-label="Thoát bài làm" title="Thoát">
          <ArrowLeft size={17} />
        </button>
        <div className="lx-runbar-t">
          <b>
            {names.label(t.test)} · {PART_INFO[it.part][0]} <span>{PART_INFO[it.part][1]}</span>
          </b>
          <span className="lx-prog" aria-hidden="true">
            <i style={{ width: pct + "%" }} />
          </span>
        </div>
        <span className="rp-facts">
          <span title="Thời gian làm bài">
            <Timer size={15} /> {fmt(secs)}
          </span>
          <span>
            <ListChecks size={15} /> {done}/{qs.length}
          </span>
        </span>
        <button type="button" className="lx-primary" onClick={submit}>
          <Send size={15} /> Nộp bài
        </button>
      </div>

      <div className="lx-body">
        <main className="lx-stage" aria-live="polite">
          <div className={"realm-card is-plain lx-audio" + (paused ? " paused" : ended ? " ended" : "")}>
            <button type="button" className="lx-play" onClick={needTap ? replay : togglePause} aria-label={paused || needTap ? "Phát" : "Tạm dừng"}>
              {paused || needTap ? <Play size={20} /> : <Pause size={20} />}
            </button>
            <div className="lx-audio-t">
              <b>Câu {qRange(it)}</b>
              <span>{needTap ? "Bấm phát để tiếp tục audio" : paused ? "Đang tạm dừng" : ended ? (last ? "Đã hết phần nghe" : wait > GAP ? "Chọn đáp án, tô đủ sẽ tự sang câu tiếp" : "Chuẩn bị câu tiếp…") : PART_INFO[it.part][2]}</span>
            </div>
            <span className="lx-eq" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="lx-time">
              {fmt(time)} / {fmt(dur || 0)}
            </span>
            {free && (
              <span className="lx-nav">
                <button type="button" className="lx-ico" onClick={() => goto(i - 1)} disabled={i === 0} aria-label="Bài trước">
                  <ChevronLeft size={16} />
                </button>
                <button type="button" className="lx-ico" onClick={replay} aria-label="Nghe lại bài này" title="Nghe lại">
                  <RotateCcw size={15} />
                </button>
                <button type="button" className="lx-ico" onClick={() => goto(i + 1)} disabled={last} aria-label="Bài sau">
                  <ChevronRight size={16} />
                </button>
              </span>
            )}
            {err && (
              <p className="realm-sub is-no lx-notice">
                <span>{err}</span>
                {!last && (
                  <button type="button" className="rp-row-go" onClick={() => goto(i + 1)}>
                    Bỏ qua câu này
                  </button>
                )}
              </p>
            )}
            {over != null && (
              <div className="realm-sub is-warn lx-notice" role="status">
                <Flag size={18} />
                <span>
                  Hết phần nghe. Tự nộp bài sau <b>{over}</b> giây.
                </span>
                <button type="button" className="lx-primary" onClick={() => onSubmit(ansRef.current, secs)}>
                  <Send size={15} /> Nộp ngay
                </button>
              </div>
            )}
            <span className="lx-audio-bar" aria-hidden="true">
              <i style={{ width: (dur ? (time / dur) * 100 : 0) + "%" }} />
            </span>
          </div>

          <section key={it.id} className={"realm-card is-plain lx-ask p" + it.part}>
            {it.image && <img className="realm-sub lx-photo" src={IMG + it.image} alt={`Tranh câu ${it.q}`} />}
            {it.graphic && (
              <figure className="realm-sub lx-graphic">
                <img src={IMG + it.graphic} alt="Hình đi kèm" />
                <figcaption>
                  <ImageIcon size={13} /> Hình đi kèm
                </figcaption>
              </figure>
            )}
            <div className="lx-qs">
              {it.part === 2 && <p className="realm-sub lx-mark">Mark your answer on your answer sheet.</p>}
              {questionsOf(it).map((q) => (
                <fieldset key={q.q} className="lx-q">
                  <legend>
                    <b>{q.q}.</b> {it.part > 2 ? q.question : it.part === 1 ? "Chọn câu mô tả đúng bức tranh" : "Chọn câu đáp phù hợp"}
                  </legend>
                  <div className={"lx-opts" + (it.part > 2 ? "" : " bubbles")}>
                    {L.split("").map((k) => (
                      <button key={k} type="button" className={"realm-sub" + (ans[q.q] === k ? " on" : "")} aria-pressed={ans[q.q] === k} onClick={() => pick(q.q, k)}>
                        <span className="lx-bub">{k}</span>
                        {it.part > 2 && <span className="lx-otext">{q.options[k]}</span>}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </section>
        </main>

        <aside className="realm-card is-plain lx-sheet" aria-label="Phiếu trả lời">
          <h2>
            <ListChecks size={21} /> Phiếu trả lời
          </h2>
          {byPart.map(([p, list]) => (
            <div key={p} className="lx-sheet-part">
              <small>{PART_INFO[p][0]}</small>
              <div className="lx-cells">
                {list.map((q) => {
                  const k = items.indexOf(q.item);
                  const cls = (ans[q.q] ? "a" : "") + (k === i ? " now" : "") + (k < i && !ans[q.q] ? " miss" : "");
                  return (
                    <button key={q.q} type="button" className={cls} disabled={!free} onClick={() => goto(k)} title={free ? `Tới câu ${q.q}` : undefined} aria-label={`Câu ${q.q}${ans[q.q] ? ", đã chọn " + ans[q.q] : ""}`}>
                      <span>{q.q}</span>
                      <b>{ans[q.q] || ""}</b>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="lx-keys">
            Phím tắt: <kbd>A</kbd>–<kbd>D</kbd> hoặc <kbd>1</kbd>–<kbd>4</kbd> tô đáp án · <kbd>Space</kbd> tạm dừng
          </p>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- chấm & lưu ---------------- */
function grade(t, items, qs, ans, parts, mode, secs) {
  const byPart = {};
  for (const q of qs) {
    const b = (byPart[q.part] ||= [0, 0]);
    b[1]++;
    if (ans[q.q] === q.answer) b[0]++;
  }
  const ok = qs.filter((q) => ans[q.q] === q.answer).length;
  const key = [...parts].sort().join("");
  return {
    test: t.test,
    at: Date.now(),
    parts: key,
    mode,
    secs,
    ok,
    total: qs.length,
    scaled: key === "1234" && qs.length === 100 ? scaledListening(ok) : null,
    byPart,
    rows: qs.map((q) => ({ q: q.q, part: q.part, id: q.item.id, pick: ans[q.q] || "", answer: q.answer, question: q.item.part > 2 ? q.question : "" })),
  };
}
function save(update, res, items, qs, ans) {
  update((s) => {
    const quiz = { ...s.quiz };
    // ghi kết quả từng bài vào tiến độ chung để trang tổng và tab "Nghe & trả lời" thấy
    for (const x of items) {
      const list = questionsOf(x);
      const picks = {};
      for (const q of list) if (ans[q.q]) picks[q.q] = ans[q.q];
      if (!Object.keys(picks).length) continue;
      quiz[x.id] = { picks, ok: list.filter((q) => ans[q.q] === q.answer).length, total: list.length, at: res.at };
    }
    const prev = s.exams?.[res.test] || [];
    const entry = { at: res.at, parts: res.parts, mode: res.mode, secs: res.secs, ok: res.ok, total: res.total, scaled: res.scaled, byPart: res.byPart, picks: ans };
    return { ...s, quiz, exams: { ...(s.exams || {}), [res.test]: [...prev, entry].slice(-8) } };
  });
}

/* ---------------- kết quả ---------------- */
function Result({ t, items, res, onAgain }) {
  const pct = Math.round((res.ok / res.total) * 100);
  const tone = pct >= 85 ? "good" : pct >= 60 ? "mid" : "bad";
  return (
    <div className="lx rp">
      <a className="lx-back" href={`#/listening?t=${t.test}`}>
        <ArrowLeft size={15} /> Luyện nghe
      </a>
      <section className={"realm-card lx-score " + tone}>
        <Trophy size={28} />
        <div className="lx-score-main">
          <small>
            {names.long(t.test)} · {res.parts === "1234" ? names.whole : "Part " + res.parts.split("").join(", ")} · {fmt(res.secs)}
          </small>
          <b>
            {res.ok}
            <span>/{res.total} câu đúng</span>
          </b>
          <span className="lx-pct">{pct}%</span>
        </div>
        {res.scaled != null && (
          <div className="realm-sub lx-scaled" title="Quy đổi ước tính, chỉ để tham khảo">
            <b>{res.scaled}</b>
            <small>/495 · ước tính</small>
          </div>
        )}
      </section>

      <section className="realm-card rp-list">
        <h2>
          <ListChecks size={21} /> Theo từng Part
        </h2>
        <ul className="rp-rows lx-byp">
          {Object.entries(res.byPart).map(([p, [ok, n]]) => (
            <li key={p} className="rp-row">
              <span>
                <b>{PART_INFO[p][0]}</b> {PART_INFO[p][1]}
              </span>
              <span className="lx-byp-bar" aria-hidden="true">
                <i style={{ width: (ok / n) * 100 + "%" }} />
              </span>
              <b>
                {ok}/{n}
              </b>
            </li>
          ))}
        </ul>
      </section>

      <Review items={items} res={res} />

      <div className="lx-end">
        <button type="button" className="lx-primary" onClick={onAgain}>
          <RotateCcw size={15} /> Làm lại / {names.byLesson ? "bài" : "đề"} khác
        </button>
        <a href={`#/listening?t=${t.test}`}>Về trang Luyện nghe</a>
      </div>
    </div>
  );
}

/* ---------------- chữa đề: bài nghe + bản dịch + từng đáp án ---------------- */
// Bản dịch tiếng Việt & giải thích: mỗi đề một file, chỉ tải khi cần (xem listen/source.js).
const viCache = {};
function useViTest(prefix) {
  const path = prefix;
  const [vi, setVi] = useState(() => viCache[path] || null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (viCache[path]) return setVi(viCache[path]);
    if (!viLoader(path)) return setFailed(true);
    let alive = true;
    viLoader(path)().then(
      (d) => {
        viCache[path] = d;
        if (alive) setVi(d);
      },
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [path]);
  return { vi, loading: !vi && !failed };
}

// Giải thích: trích dẫn tiếng Anh “…” in nghiêng, nhãn (A)…(D) in đậm.
const richWhy = (s) =>
  s.split(/(“[^”]*”|\([A-D]\))/).map((p, i) =>
    p.startsWith("“") ? (
      <i key={i} lang="en">
        {p}
      </i>
    ) : /^\([A-D]\)$/.test(p) ? (
      <b key={i}>{p}</b>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );

const VI_PREF = "ets-lx-vi";
const stOf = (pick, answer) => (!pick ? "skip" : pick === answer ? "ok" : "no");

function Review({ items, res }) {
  const picks = useMemo(() => Object.fromEntries(res.rows.map((r) => [r.q, r.pick])), [res]);
  const isWrong = (q) => picks[q.q] !== q.answer;
  const nWrong = res.rows.filter((r) => r.pick !== r.answer).length;
  const [filter, setFilter] = useState(nWrong ? "wrong" : "all");
  const [part, setPart] = useState(0);
  const [showVi, setShowVi] = useState(() => localStorage.getItem(VI_PREF) !== "0");
  const [expand, setExpand] = useState(null); // null: mặc định (mở sẵn vài bài đầu), true/false: mở/thu gọn hết
  const { vi, loading } = useViTest(items[0]?.id.slice(0, 3) || "");
  const audio = useRef(null);
  const [playing, setPlaying] = useState("");
  useEffect(() => () => audio.current?.pause(), []);

  const toggleVi = () => {
    const v = !showVi;
    setShowVi(v);
    try {
      localStorage.setItem(VI_PREF, v ? "1" : "0");
    } catch {}
  };
  const play = (it) => {
    const a = (audio.current ||= new Audio());
    if (playing === it.id) {
      a.pause();
      return setPlaying("");
    }
    a.src = AUDIO + it.audio;
    a.onended = () => setPlaying("");
    a.play().then(
      () => setPlaying(it.id),
      () => setPlaying(""),
    );
  };

  const partsIn = [...new Set(items.map((x) => x.part))];
  const list = items.filter((x) => (!part || x.part === part) && (filter === "all" || questionsOf(x).some(isWrong)));
  const OPEN_FIRST = 3;
  return (
    <section className="realm-card rp-list">
      <div className="lx-rev-head">
        <h2>
          <Lightbulb size={21} /> Chữa đề
        </h2>
        <p>Bài nghe kèm bản dịch, từng đáp án kèm nghĩa tiếng Việt, đáp án đúng và giải thích.</p>
      </div>
      <div className="lx-rev-tools">
        <div className="ls-seg" role="group" aria-label="Lọc câu">
          <button type="button" className={filter === "wrong" ? "on" : ""} aria-pressed={filter === "wrong"} onClick={() => (setFilter("wrong"), setExpand(null))}>
            Câu sai & bỏ trống <b>{nWrong}</b>
          </button>
          <button type="button" className={filter === "all" ? "on" : ""} aria-pressed={filter === "all"} onClick={() => (setFilter("all"), setExpand(null))}>
            Tất cả <b>{res.rows.length}</b>
          </button>
        </div>
        {partsIn.length > 1 && (
          <div className="ls-seg" role="group" aria-label="Lọc theo Part">
            <button type="button" className={!part ? "on" : ""} aria-pressed={!part} onClick={() => setPart(0)}>
              Mọi Part
            </button>
            {partsIn.map((p) => (
              <button key={p} type="button" className={part === p ? "on" : ""} aria-pressed={part === p} onClick={() => setPart(p)}>
                P{p}
              </button>
            ))}
          </div>
        )}
        <span className="lx-sp" />
        <button type="button" className={"rp-row-go" + (showVi ? " on" : "")} aria-pressed={showVi} onClick={toggleVi}>
          <Languages size={14} /> Bản dịch
        </button>
        <button type="button" className="rp-row-go" onClick={() => setExpand(expand !== true)}>
          <ChevronsUpDown size={14} /> {expand === true ? "Thu gọn hết" : "Mở hết"}
        </button>
      </div>
      {loading && showVi && <p className="lx-rev-note">Đang tải bản dịch…</p>}
      {list.length ? (
        <div className="lx-rev-list" key={`${filter}-${part}-${expand}`}>
          {list.map((it, i) => (
            <ReviewItem key={it.id} it={it} v={vi?.[it.id]} picks={picks} showVi={showVi} open={expand ?? i < OPEN_FIRST} playing={playing === it.id} onPlay={() => play(it)} />
          ))}
        </div>
      ) : (
        <p className="lx-perfect">
          <CheckCircle2 size={16} /> {filter === "wrong" ? "Không sai câu nào. Xuất sắc!" : "Không có câu nào."}
        </p>
      )}
    </section>
  );
}

function ReviewItem({ it, v, picks, showVi, open, playing, onPlay }) {
  const qs = questionsOf(it);
  const solo = (it.speakers || []).length < 2;
  return (
    <details className={"realm-sub lx-rc p" + it.part} open={open}>
      <summary>
        <span className="lx-rc-part">P{it.part}</span>
        <b className="lx-rc-n">Câu {qRange(it)}</b>
        <span className="lx-rc-sub">{it.part === 2 ? it.question : PART_INFO[it.part][1]}</span>
        <span className="lx-pills">
          {qs.map((q) => {
            const st = stOf(picks[q.q], q.answer);
            const Icon = st === "ok" ? CheckCircle2 : st === "no" ? XCircle : MinusCircle;
            return (
              <span key={q.q} className={"lx-pill " + st} title={st === "ok" ? "Đúng" : st === "no" ? `Chọn ${picks[q.q]}, đáp án ${q.answer}` : `Bỏ trống, đáp án ${q.answer}`}>
                <Icon size={12} />
                {qs.length > 1 && q.q}
                {st !== "ok" && (
                  <>
                    {qs.length > 1 && " · "}
                    {st === "no" ? `${picks[q.q]}→${q.answer}` : `→${q.answer}`}
                  </>
                )}
              </span>
            );
          })}
        </span>
        <ChevronDown size={16} className="lx-rc-chev" aria-hidden="true" />
      </summary>
      <div className="lx-rc-body">
        <div className="lx-rc-tools">
          <button type="button" className={"rp-row-go" + (playing ? " on" : "")} onClick={onPlay}>
            {playing ? <Pause size={14} /> : <Volume2 size={14} />} {playing ? "Dừng" : "Nghe lại"}
          </button>
          <a className="lx-rc-link" href={`#/listening?id=${it.id}&tab=dict`}>
            Luyện chép chính tả bài này <ExternalLink size={12} />
          </a>
        </div>
        {it.image ? (
          <div className="lx-rc-p1">
            <img className="realm-sub lx-rc-photo" src={IMG + it.image} alt={`Tranh câu ${it.q}`} loading="lazy" />
            {qs.map((q) => (
              <QReview key={q.q} it={it} q={q} pick={picks[q.q]} vq={v?.qs?.[q.q]} showVi={showVi} />
            ))}
          </div>
        ) : null}
        {it.graphic && (
          <figure className="realm-sub lx-graphic">
            <img src={IMG + it.graphic} alt="Hình đi kèm" loading="lazy" />
          </figure>
        )}
        {it.turns?.length > 0 && (
          <div className="realm-sub lx-script">
            <h4>{it.part === 3 ? "Hội thoại" : "Bài nói"}</h4>
            {it.turns.map((tn, k) => (
              <p key={k} className={"lx-line" + (solo ? " solo" : "")}>
                {!solo && <span className={"lx-spk " + String(tn.s || "")[0]}>{tn.s}</span>}
                <span>
                  <span lang="en">{tn.t}</span>
                  {showVi && v?.turns?.[k] && <span className="lx-tr">{v.turns[k]}</span>}
                </span>
              </p>
            ))}
          </div>
        )}
        {!it.image &&
          qs.map((q) => (
            <QReview key={q.q} it={it} q={q} pick={picks[q.q]} vq={v?.qs?.[q.q]} showVi={showVi} />
          ))}
      </div>
    </details>
  );
}

function QReview({ it, q, pick, vq, showVi }) {
  const st = stOf(pick, q.answer);
  return (
    <div className={"lx-rq " + st}>
      <p className="lx-rq-q">
        <b>{q.q}.</b>{" "}
        {it.part === 1 ? (
          "Chọn câu mô tả đúng bức tranh"
        ) : (
          <span>
            <span lang="en">{q.question}</span>
            {showVi && vq?.question && <span className="lx-tr">{vq.question}</span>}
          </span>
        )}
      </p>
      <ul className="lx-ropts">
        {Object.keys(q.options).map((k) => {
          const ok = k === q.answer,
            mine = k === pick;
          return (
            <li key={k} className={"realm-sub" + (ok ? " is-ok" : mine ? " is-no" : "")}>
              <span className="lx-bub">{k}</span>
              <span className="lx-ro-t">
                <span lang="en">{q.options[k]}</span>
                {showVi && vq?.options?.[k] && <span className="lx-tr">{vq.options[k]}</span>}
              </span>
              {(ok || mine) && (
                <span className="lx-ans-list">
                  {ok && <em className="lx-ans ok">Đáp án</em>}
                  {mine && <em className={"lx-ans " + (ok ? "ok" : "no")}>Bạn chọn</em>}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {st === "skip" && <p className="lx-rq-skip">Bạn bỏ trống câu này.</p>}
      {vq?.why && (
        <details className="realm-sub is-warn lx-why" open={st !== "ok"}>
          <summary>
            <Lightbulb size={13} /> Giải thích <ChevronDown size={14} className="lx-why-chev" />
          </summary>
          {vq.why
            .split("\n")
            .filter((l) => l.trim())
            .map((l, i) => (
              <p key={i}>{richWhy(l)}</p>
            ))}
        </details>
      )}
    </div>
  );
}

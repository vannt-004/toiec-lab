import React, { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { result as logResult } from "./study-log.js";
import { names, qRange } from "./test-label.js";
import {
  Play, Pause, RotateCcw, RotateCw, Repeat, ChevronLeft, ChevronRight, Check, Eye, Lightbulb,
  PenLine, ListChecks, FileText, Keyboard, CheckCircle2, XCircle, Shuffle, Image as ImageIcon, RefreshCw, Volume2,
  BookOpen, Languages, ChevronDown, Trophy, Clock, ScrollText,
} from "lucide-react";
import { Title, say } from "./shared.jsx";
import { TOPICS, OTHER } from "./topics.js";
import { AUDIO, IMG, LISTEN_KEY as KEY, LISTEN_VOCAB, loadListen as loadData, viLoader } from "./listen/source.js";
import { classifyItem, topicInfo } from "./listen/topic.js";
import { ElementIcon } from "./ElementIcon.jsx";
import { RealmHead, RealmReward, Seal, useElementPower } from "./Realm.jsx";
import { buildUnits, rmsFrames, speechChunks, alignUnits, compare, clozeMask, hintOf, normWord } from "./listen/model.js";
import "./listening.css";
import { celebrate } from "./sound.js";
import { ListenExam, bestExam, countQ, examMinutes } from "./ListenExam.jsx";
import "./listen-hub.css";

const PARTS = {
  1: ["Part 1", "Mô tả tranh"],
  2: ["Part 2", "Hỏi – đáp"],
  3: ["Part 3", "Hội thoại"],
  4: ["Part 4", "Bài nói"],
};
const RATES = [0.6, 0.75, 0.85, 1, 1.15, 1.3];
const LEVELS = [
  ["easy", "Điền từ · dễ", 0.25],
  ["hard", "Điền từ · khó", 0.55],
  ["full", "Chép cả câu", 1],
];
const TABS = [
  ["quiz", "Nghe & trả lời", ListChecks, "Trả lời"],
  ["dict", "Chép chính tả", PenLine, "Chính tả"],
  ["vocab", "Từ vựng", BookOpen, "Từ vựng"],
  ["script", "Transcript", FileText, "Transcript"],
];

/* Bản dịch tiếng Việt + giải thích đáp án (xem listen/source.js) */
const viCache = {};
function useVi(item) {
  const path = item.id.slice(0, 3);
  const [all, setAll] = useState(() => viCache[path]);
  useEffect(() => {
    if (viCache[path] || !viLoader(path)) return setAll(viCache[path]);
    let alive = true;
    viLoader(path)().then(
      (d) => {
        viCache[path] = d;
        if (alive) setAll(d);
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [path]);
  return all?.[item.id] || null;
}
// Giải thích: mỗi dòng một đoạn; trích dẫn tiếng Anh “…” in nghiêng, nhãn đáp án (A)…(D) in đậm.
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
// Thu gọn được: câu trả lời đúng chỉ còn một dòng "Giải thích" để đỡ phải cuộn.
function Explain({ text, open = true }) {
  if (!text) return null;
  return (
    <details className="ls-why realm-sub is-warn" lang="vi" open={open}>
      <summary className="ls-why-h">
        <Lightbulb size={13} /> Giải thích <ChevronDown size={14} className="ls-why-chev" />
      </summary>
      {text
        .split("\n")
        .filter((l) => l.trim())
        .map((l, i) => (
          <p key={i}>{richWhy(l)}</p>
        ))}
    </details>
  );
}
const Vi = ({ children }) =>
  children ? (
    <span className="ls-tr" lang="vi">
      {children}
    </span>
  ) : null;

const go = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "")).toString();
  location.hash = "#/listening" + (q ? "?" + q : "");
};
const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
const label = (x) => `Câu ${qRange(x)}`;
const vocabOf = (x) => LISTEN_VOCAB[x.id] || [];
const TOPIC_LIST = [...TOPICS, OTHER];
function TopicTag({ k, href }) {
  const t = topicInfo(k);
  const body = (
    <>
      <i /> {href ? t.name : t.name.split(/,| &/)[0]}
    </>
  );
  return href ? (
    <a className="ls-topic" style={{ "--h": t.hue }} href={href} title="Xem các bài cùng chủ đề">
      {body}
    </a>
  ) : (
    <span className="ls-topic" style={{ "--h": t.hue }} title={t.name}>
      {body}
    </span>
  );
}
const questionsOf = (x) => (x.group ? x.questions : [{ q: x.q, question: x.question, options: x.options, answer: x.answer }]);

/* ---------------- lưu tiến độ ---------------- */
const readStore = () => {
  try {
    return { quiz: {}, dict: {}, settings: {}, exams: {}, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return { quiz: {}, dict: {}, settings: {}, exams: {} };
  }
};
function useStore() {
  const [s, setS] = useState(readStore);
  const update = (fn) =>
    setS((cur) => {
      const next = fn(cur);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  return [s, update];
}

/* ---------------- trình phát: tải audio, căn câu, phát đoạn ---------------- */
function useAudio(item, rate) {
  const elRef = useRef(null);
  if (!elRef.current) elRef.current = new Audio();
  const [st, setSt] = useState({ ready: false, playing: false, time: 0, dur: 0, error: "" });
  const [segs, setSegs] = useState(null);
  const [loop, setLoop] = useState(false);
  const [rng, setRng] = useState(null);
  const stopAt = useRef(null),
    range = useRef(null),
    loopRef = useRef(false);
  loopRef.current = loop;

  useEffect(() => {
    const el = elRef.current;
    let url = null,
      alive = true,
      raf = 0,
      last = 0;
    const src = AUDIO + item.audio;
    setSt({ ready: false, playing: false, time: 0, dur: 0, error: "" });
    setSegs(null);
    setRng(null);
    const tick = (now) => {
      if (!alive) return;
      if (stopAt.current != null && el.currentTime >= stopAt.current) {
        if (loopRef.current && range.current) el.currentTime = range.current[0];
        else {
          el.pause();
          stopAt.current = null;
        }
      }
      if (now - last > 90) {
        last = now;
        setSt((s) => ({ ...s, time: el.currentTime }));
      }
      if (!el.paused) raf = requestAnimationFrame(tick);
    };
    const on = {
      loadedmetadata: () => setSt((s) => ({ ...s, ready: true, dur: el.duration })),
      play: () => {
        setSt((s) => ({ ...s, playing: true }));
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      },
      pause: () => setSt((s) => ({ ...s, playing: false, time: el.currentTime })),
      seeked: () => setSt((s) => ({ ...s, time: el.currentTime })),
      ended: () => {
        if (loopRef.current && !range.current) {
          el.currentTime = 0;
          el.play();
        } else setSt((s) => ({ ...s, playing: false }));
      },
      error: () => setSt((s) => ({ ...s, error: "Không phát được file audio " + item.audio })),
    };
    for (const [k, f] of Object.entries(on)) el.addEventListener(k, f);
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.arrayBuffer();
      })
      .then((buf) => {
        if (!alive) return;
        url = URL.createObjectURL(new Blob([buf], { type: "audio/mpeg" }));
        el.src = url;
        const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        return Ctx ? new Ctx(1, 2, 16000).decodeAudioData(buf.slice(0)) : null;
      })
      .then((ab) => {
        if (!alive || !ab) return;
        const chunks = speechChunks(rmsFrames(ab.getChannelData(0), ab.sampleRate));
        setSegs(alignUnits(buildUnits(item, !names.byLesson), chunks, ab.duration));
      })
      .catch(() => {
        if (alive && !el.src) el.src = src; // vẫn nghe được cả bài, chỉ không tách câu
      });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      el.pause();
      for (const [k, f] of Object.entries(on)) el.removeEventListener(k, f);
      el.removeAttribute("src");
      el.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [item.id]);

  useEffect(() => {
    elRef.current.playbackRate = rate;
  }, [rate, st.ready]);

  const el = elRef.current;
  return {
    ...st,
    segs,
    rng,
    loop,
    setLoop,
    toggle() {
      if (el.paused) {
        stopAt.current = null;
        range.current = null;
        if (el.ended) el.currentTime = 0;
        setRng(null);
        el.play().catch(() => {});
      } else el.pause();
    },
    playRange(a, b) {
      el.currentTime = a;
      stopAt.current = b;
      range.current = [a, b];
      setRng([a, b]);
      el.play().catch(() => {});
    },
    playFrom(a) {
      el.currentTime = a;
      stopAt.current = null;
      range.current = null;
      setRng(null);
      el.play().catch(() => {});
    },
    seek(t) {
      el.currentTime = Math.max(0, Math.min(t, el.duration || t));
    },
    skip(d) {
      el.currentTime = Math.max(0, Math.min(el.currentTime + d, el.duration || 0));
    },
    stop() {
      el.pause();
    },
  };
}

function PlayerBar({ a, rate, setRate }) {
  const activeRange = a.rng;
  const barRef = useRef();
  const pct = a.dur ? (a.time / a.dur) * 100 : 0;
  const lines = (a.segs || []).filter((s) => s.kind === "line");
  const seekAt = (e) => {
    const r = barRef.current.getBoundingClientRect();
    a.seek(((e.clientX - r.left) / r.width) * a.dur);
  };
  return (
    <div className="realm-card is-plain ls-player" role="group" aria-label="Trình phát">
      <button type="button" className="ls-play" onClick={a.toggle} disabled={!a.ready} aria-label={a.playing ? "Tạm dừng" : "Phát"}>
        {a.playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <button type="button" className="ls-ico" onClick={() => a.skip(-3)} disabled={!a.ready} title="Lùi 3 giây">
        <RotateCcw size={15} />
      </button>
      <button type="button" className="ls-ico" onClick={() => a.skip(3)} disabled={!a.ready} title="Tiến 3 giây">
        <RotateCw size={15} />
      </button>
      <div
        className="ls-bar"
        ref={barRef}
        onClick={seekAt}
        role="slider"
        tabIndex={0}
        aria-label="Vị trí phát"
        aria-valuemin={0}
        aria-valuemax={Math.round(a.dur)}
        aria-valuenow={Math.round(a.time)}
        onKeyDown={(e) => (e.key === "ArrowLeft" ? a.skip(-3) : e.key === "ArrowRight" ? a.skip(3) : null)}
      >
        {activeRange && a.dur > 0 && (
          <span className="ls-bar-range" style={{ left: `${(activeRange[0] / a.dur) * 100}%`, width: `${((activeRange[1] - activeRange[0]) / a.dur) * 100}%` }} />
        )}
        <i style={{ width: pct + "%" }} />
        {a.dur > 0 && lines.map((s, k) => <b key={k} style={{ left: `${(s.start / a.dur) * 100}%` }} />)}
      </div>
      <span className="ls-time">
        {fmt(a.time)} / {fmt(a.dur)}
      </span>
      <select value={rate} onChange={(e) => setRate(+e.target.value)} aria-label="Tốc độ phát" title="Tốc độ">
        {RATES.map((r) => (
          <option key={r} value={r}>
            {r}×
          </option>
        ))}
      </select>
      <button type="button" className={"ls-ico" + (a.loop ? " on" : "")} aria-pressed={a.loop} onClick={() => a.setLoop(!a.loop)} title="Lặp lại">
        <Repeat size={15} />
      </button>
      {a.error && <span className="ls-err">{a.error}</span>}
    </div>
  );
}

/* ---------------- tab 1: nghe & trả lời ---------------- */
function QuizPanel({ item, a, saved, onSave, vi, showVi, setShowVi }) {
  const qs = questionsOf(item);
  const [picks, setPicks] = useState(() => saved?.picks || {});
  const [done, setDone] = useState(!!saved?.picks && Object.keys(saved.picks).length === qs.length);
  const letters = item.part === 2 ? "ABC" : "ABCD";
  const ok = qs.filter((q) => picks[q.q] === q.answer).length;
  const lineSeg = (k) => (a.segs || []).find((s) => s.kind === "line" && s.label === k);
  const check = () => {
    setDone(true);
    onSave({ picks, ok, total: qs.length, at: Date.now() });
    logResult("listening", ok, `Part ${item.part}`, { n: qs.length });
    celebrate(qs.length ? ok / qs.length : 1);
  };
  const reset = () => {
    setPicks({});
    setDone(false);
  };
  const reveal = done || item.part > 2; // Part 3–4 in sẵn câu hỏi như đề thật
  // Bản dịch: luôn hiện sau khi kiểm tra; Part 3–4 có thể bật trước để đọc hiểu câu hỏi (không lộ đáp án).
  const viOn = !!vi && (done || (item.part > 2 && showVi));
  const tv = (q) => (viOn ? vi.qs?.[q.q] : null);
  return (
    <div className={"ls-quiz p" + item.part}>
      {item.image && <img className="ls-photo realm-sub" src={IMG + item.image} alt={`Tranh câu ${item.q}`} />}
      <div className="ls-quiz-main">
      {item.graphic && (
        <figure className="ls-graphic">
          <img className="realm-sub" src={IMG + item.graphic} alt="Biểu đồ / hình đi kèm" />
          <figcaption>
            <ImageIcon size={13} /> Hình đi kèm câu “Look at the graphic”
          </figcaption>
        </figure>
      )}
      {item.part === 2 && (
        <p className="ls-q2">
          {done ? item.question : <em>Mark your answer on your answer sheet. — nghe câu hỏi và chọn câu đáp phù hợp.</em>}
          {done && <Vi>{tv(item)?.question}</Vi>}
        </p>
      )}
      {qs.map((q) => (
        <fieldset key={q.q} className={"ls-qblock" + (done ? " done" : "")}>
          {item.part > 2 && (
            <legend>
              <b>{q.q}.</b> {q.question}
              <Vi>{tv(q)?.question}</Vi>
            </legend>
          )}
          <div className={"ls-opts" + (reveal ? "" : " compact")}>
            {letters.split("").map((k) => {
              const st = done ? (k === q.answer ? "right" : picks[q.q] === k ? "wrong" : "") : picks[q.q] === k ? "sel" : "";
              const seg = done && item.part <= 2 ? lineSeg(k) : null;
              return (
                <div key={k} className={"ls-opt " + st}>
                  <button
                    type="button"
                    className={"realm-sub" + (st === "right" ? " is-ok" : st === "wrong" ? " is-no" : st ? " on" : "")}
                    disabled={done}
                    onClick={() => setPicks((p) => ({ ...p, [q.q]: k }))}
                    aria-pressed={picks[q.q] === k}
                  >
                    <span className="ls-bub">{k}</span>
                    {reveal && (
                      <span className="ls-otext">
                        {q.options[k]}
                        <Vi>{tv(q)?.options?.[k]}</Vi>
                      </span>
                    )}
                    {st === "right" && <CheckCircle2 size={16} />}
                    {st === "wrong" && <XCircle size={16} />}
                  </button>
                  {seg && (
                    <button type="button" className="ls-mini" title="Nghe lại câu này" onClick={() => a.playRange(seg.start, seg.end)}>
                      <Volume2 size={14} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {done && <Explain text={vi?.qs?.[q.q]?.why} open={picks[q.q] !== q.answer} />}
        </fieldset>
      ))}
      <div className={"ls-actions" + (done ? "" : " pending")}>
        {done ? (
          <>
            <span className={"ls-result " + (ok === qs.length ? "good" : ok ? "mid" : "bad")}>
              Đúng {ok}/{qs.length}
            </span>
            <button type="button" className="rp-row-go" onClick={reset}>
              <RefreshCw size={14} /> Làm lại
            </button>
          </>
        ) : (
          <>
            <button type="button" className="ls-primary" disabled={Object.keys(picks).length < qs.length} onClick={check}>
              <Check size={15} /> Kiểm tra
            </button>
            {vi && item.part > 2 && (
              <button type="button" className={"rp-row-go" + (showVi ? " on" : "")} aria-pressed={!!showVi} onClick={() => setShowVi(!showVi)} title="Dịch câu hỏi và phương án sang tiếng Việt">
                <Languages size={14} /> {showVi ? "Ẩn bản dịch" : "Dịch câu hỏi"}
              </button>
            )}
          </>
        )}
      </div>
      {done && !vi && <p className="ls-note">Bài này chưa có bản dịch và giải thích.</p>}
      </div>
    </div>
  );
}

/* ---------------- tab 2: chép chính tả ---------------- */
function DiffView({ result }) {
  const one = (m) =>
    m.t === "ok" ? (
      <span className="ok">{m.exp.raw}</span>
    ) : m.t === "wrong" ? (
      <span className="wrong" title={"Bạn gõ: " + m.got.raw}>
        <s>{m.got.raw}</s> <b>{m.exp.raw}</b>
      </span>
    ) : m.t === "miss" ? (
      <span className="miss" title="Bạn bỏ sót từ này">
        {m.exp.raw}
      </span>
    ) : (
      <span className="extra" title="Từ thừa">
        <s>{m.got.raw}</s>
      </span>
    );
  return (
    <p className="ls-diff" lang="en">
      {result.marks.map((m, i) => (
        <Fragment key={i}>
          {one(m)}{" "}
        </Fragment>
      ))}
    </p>
  );
}

// Ô trống chỉ chứa một từ: Space (hoặc gõ/dán có khoảng trắng trên điện thoại) nhảy sang ô kế,
// Backspace ở ô rỗng quay lại ô trước, ←/→ ở mép ô cũng chuyển ô.
function ClozeLine({ line, seed, level, value, onChange, checked, onEnter, inputRef }) {
  const words = useMemo(() => clozeMask(line.text, seed, level), [line.text, seed, level]);
  const boxRef = useRef();
  const total = words.filter((w) => w.hide).length;
  const focusBlank = (k, atEnd = false) => {
    const el = boxRef.current?.querySelector(`input[data-k="${k}"]`);
    if (!el) return false;
    el.focus({ preventScroll: true });
    const at = atEnd ? el.value.length : 0;
    el.setSelectionRange(at, atEnd ? at : el.value.length);
    return true;
  };
  const type = (k, raw) => {
    if (!/\s/.test(raw)) return onChange({ ...value, [k]: raw });
    // có khoảng trắng: từ đầu giữ ở ô này, các từ sau (khi dán cả cụm) rải sang các ô kế
    const parts = raw.split(/\s+/);
    const typed = parts.filter(Boolean);
    const nextVal = { ...value, [k]: typed[0] || "" };
    typed.slice(1).forEach((w, j) => k + 1 + j < total && (nextVal[k + 1 + j] = w));
    onChange(nextVal);
    const to = Math.min(total - 1, k + Math.max(0, typed.length - 1) + (parts[parts.length - 1] === "" ? 1 : 0));
    requestAnimationFrame(() => focusBlank(to, to === k));
  };
  let n = -1;
  return (
    <p className="ls-cloze" lang="en" ref={boxRef}>
      {words.map((w, i) => {
        if (!w.hide) return <span key={i}>{w.w} </span>;
        n++;
        const k = n,
          v = value[k] || "",
          lead = w.w.match(/^[^A-Za-z0-9]*/)[0],
          tail = w.w.match(/[^A-Za-z0-9%']*$/)[0],
          core = w.w.slice(lead.length, w.w.length - tail.length);
        const right = checked && normWord(v) === normWord(core);
        return (
          <span key={i} className="ls-blank-wrap">
            {lead}
            {checked && !right ? (
              <span className="ls-blank-fix">
                {v && <s>{v}</s>} <b>{core}</b>
              </span>
            ) : (
              <input
                ref={k === 0 ? inputRef : null}
                data-k={k}
                className={"ls-blank" + (checked ? " right" : "")}
                style={{ width: `${(Math.max(3, core.length, v.length) * 0.6 + 0.4).toFixed(2)}em` }}
                value={v}
                readOnly={checked}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck="false"
                aria-label={`Ô trống ${k + 1}`}
                onChange={(e) => type(k, e.target.value)}
                onKeyDown={(e) => {
                  const el = e.currentTarget,
                    mod = e.ctrlKey || e.metaKey || e.altKey;
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    onEnter();
                  } else if (e.key === " " && !mod && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    focusBlank(k + 1);
                  } else if (e.key === "Backspace" && !mod && !el.value && k > 0) {
                    e.preventDefault();
                    focusBlank(k - 1, true);
                  } else if (e.key === "ArrowRight" && !mod && el.selectionStart === el.value.length && el.selectionEnd === el.value.length) {
                    if (focusBlank(k + 1)) e.preventDefault();
                  } else if (e.key === "ArrowLeft" && !mod && el.selectionStart === 0 && el.selectionEnd === 0 && k > 0) {
                    if (focusBlank(k - 1, true)) e.preventDefault();
                  }
                }}
              />
            )}
            {tail}{" "}
          </span>
        );
      })}
    </p>
  );
}

const clozeScore = (line, seed, level, value) => {
  const words = clozeMask(line.text, seed, level).filter((w) => w.hide);
  const ok = words.filter((w, k) => normWord(value[k] || "") === normWord(w.w)).length;
  return { ok, total: words.length, score: words.length ? Math.round((ok / words.length) * 100) : 100 };
};

function DictPanel({ item, a, saved, onSave, settings, setSettings, apiRef }) {
  const lines = useMemo(() => {
    const segs = a.segs || buildUnits(item, !names.byLesson);
    return segs.filter((s) => s.kind === "line");
  }, [a.segs, item]);
  const level = settings.level || "easy";
  const ratio = LEVELS.find((l) => l[0] === level)[2];
  const full = level === "full";
  const [cur, setCur] = useState(0);
  const [inputs, setInputs] = useState({}); // idx -> string | {k: string}
  const [checked, setChecked] = useState({}); // idx -> score
  const [hint, setHint] = useState({});
  const inputRef = useRef();
  const line = lines[cur];
  const seed = item.id + ":" + cur;
  const timed = !!a.segs;

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, [cur, level]);

  const play = (i = cur) => {
    const l = lines[i];
    if (l && l.start != null) a.playRange(l.start, l.end);
    else a.toggle();
  };
  const result = (i) => {
    const v = inputs[i] ?? (full ? "" : {});
    if (full !== (typeof v === "string")) return full ? compare(lines[i].text, "") : clozeScore(lines[i], item.id + ":" + i, ratio, {});
    return full ? compare(lines[i].text, v) : clozeScore(lines[i], item.id + ":" + i, ratio, v);
  };
  const doCheck = () => {
    if (checked[cur] != null) return next();
    const r = result(cur);
    logResult("listening", r.ok, "Chép chính tả", { n: r.total, unit: "từ" });
    const nextChecked = { ...checked, [cur]: r.score };
    setChecked(nextChecked);
    const scores = Object.values(nextChecked);
    const all = scores.length === lines.length;
    const avg = Math.round(scores.reduce((x, y) => x + y, 0) / scores.length);
    onSave({
      level,
      lines: nextChecked,
      done: scores.length,
      total: lines.length,
      best: all ? Math.max(avg, saved?.level === level ? saved?.best || 0 : 0) : saved?.best,
      at: Date.now(),
    });
  };
  const next = () => {
    if (cur + 1 < lines.length) {
      setCur(cur + 1);
      if (settings.autoplay !== false) setTimeout(() => play(cur + 1), 120);
    }
  };
  const prev = () => cur > 0 && setCur(cur - 1);
  apiRef.current = { play: () => play(), next, prev, check: doCheck };

  const scores = Object.values(checked);
  const finished = scores.length === lines.length && lines.length > 0;
  const avg = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : 0;
  // vừa chép xong câu cuối → âm hoàn thành (không phát lại khi mở bài đã xong từ trước)
  const wasFinished = useRef(finished);
  useEffect(() => {
    if (finished && !wasFinished.current) celebrate(avg / 100);
    wasFinished.current = finished;
  }, [finished]);
  const isChecked = checked[cur] != null;
  const r = isChecked ? result(cur) : null;

  return (
    <div className="ls-dict">
      <div className="ls-dict-tools">
        <div className="ls-seg" role="radiogroup" aria-label="Mức độ">
          {LEVELS.map(([k, name]) => (
            <button key={k} type="button" role="radio" aria-checked={level === k} className={level === k ? "on" : ""} onClick={() => setSettings({ level: k })}>
              {name}
            </button>
          ))}
        </div>
        <label className="ls-check">
          <input type="checkbox" checked={settings.autoplay !== false} onChange={(e) => setSettings({ autoplay: e.target.checked })} /> Tự phát câu tiếp
        </label>
        <span className="ls-keys" title="Phím tắt">
          <Keyboard size={14} /> <kbd>Enter</kbd> kiểm tra/câu tiếp · {!full && <><kbd>Space</kbd> sang ô kế · </>}<kbd>Ctrl</kbd>+<kbd>Space</kbd> hoặc <kbd>Shift</kbd>+<kbd>Enter</kbd> nghe lại · <kbd>Ctrl</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> đổi câu
        </span>
      </div>
      {!timed && <p className="ls-note">Đang tách câu theo audio… Trong lúc chờ, nút nghe sẽ phát cả bài.</p>}

      {line && (
        <section className="ls-card realm-sub" aria-label={`Câu ${cur + 1} trên ${lines.length}`}>
          <header>
            <span className="ls-count">
              Câu {cur + 1}/{lines.length}
            </span>
            {line.speaker && <span className={"ls-spk " + line.speaker[0]}>{line.speaker}</span>}
            {line.label && <span className="ls-spk">{line.label === "Q" ? "Câu hỏi" : "(" + line.label + ")"}</span>}
            <span className="sp" />
            <button type="button" className="ls-primary ls-listen" onClick={() => play()}>
              <Play size={14} /> Nghe câu
            </button>
          </header>
          {full ? (
            isChecked ? (
              <DiffView result={r} />
            ) : (
              <textarea
                ref={inputRef}
                className="ls-input"
                rows={Math.min(4, Math.ceil(line.text.length / 70))}
                value={inputs[cur] || ""}
                placeholder="Gõ lại những gì bạn nghe được…"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck="false"
                lang="en"
                onChange={(e) => setInputs({ ...inputs, [cur]: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    doCheck();
                  }
                }}
              />
            )
          ) : (
            <ClozeLine
              line={line}
              seed={seed}
              level={ratio}
              value={inputs[cur] || {}}
              onChange={(v) => setInputs({ ...inputs, [cur]: v })}
              checked={isChecked}
              onEnter={doCheck}
              inputRef={inputRef}
            />
          )}
          {hint[cur] && !isChecked && (
            <p className="ls-hint" lang="en">
              {full ? hintOf(line.text) : line.text.split(/\s+/).length + " từ trong câu"}
            </p>
          )}
          <footer>
            {isChecked ? (
              <>
                <span className={"ls-result " + (r.score >= 90 ? "good" : r.score >= 60 ? "mid" : "bad")}>
                  {r.score}% · đúng {r.ok}/{r.total}
                </span>
                {full && <span className="ls-legend"><i className="ok" /> đúng <i className="wrong" /> sai <i className="miss" /> thiếu <i className="extra" /> thừa</span>}
                <span className="sp" />
                {cur + 1 < lines.length ? (
                  <button type="button" className="ls-primary" onClick={next}>
                    Câu tiếp <ChevronRight size={15} />
                  </button>
                ) : null}
              </>
            ) : (
              <>
                {full && (
                  <button type="button" className="rp-row-go" onClick={() => setHint({ ...hint, [cur]: true })} disabled={hint[cur]}>
                    <Lightbulb size={14} /> Gợi ý chữ cái đầu
                  </button>
                )}
                <button type="button" className="rp-row-go" onClick={doCheck} title="Chấm luôn và hiện đáp án">
                  <Eye size={14} /> Xem đáp án
                </button>
                <span className="sp" />
                <button type="button" className="ls-primary" onClick={doCheck}>
                  <Check size={15} /> Kiểm tra
                </button>
              </>
            )}
          </footer>
        </section>
      )}

      {finished && (
        <div className={"ls-summary realm-sub " + (avg >= 90 ? "is-ok" : avg >= 60 ? "is-warn" : "is-no")} role="status">
          <b>Hoàn thành bài chép: trung bình {avg}%</b>
          <span>{avg >= 90 ? "Rất tốt! Thử tăng tốc độ phát hoặc chuyển sang mức khó hơn." : avg >= 60 ? "Khá. Nghe lại các câu điểm thấp bên dưới." : "Hãy giảm tốc độ 0.75× và nghe từng câu nhiều lần."}</span>
          <button type="button" className="rp-row-go" onClick={() => (setInputs({}), setChecked({}), setHint({}), setCur(0))}>
            <RefreshCw size={14} /> Chép lại
          </button>
        </div>
      )}

      <ol className="ls-lines rp-table">
        {lines.map((l, i) => (
          <li key={i} className={(i === cur ? "cur " : "") + (checked[i] != null ? "done" : "")}>
            <button type="button" onClick={() => setCur(i)}>
              <span className="ls-ln">{i + 1}</span>
              {checked[i] != null ? (
                <span className="ls-lt" lang="en">
                  {l.text}
                </span>
              ) : (
                <span className="ls-lt ls-ghost" aria-label={`Câu ${i + 1}, chưa làm`}>
                  {l.text
                    .split(/\s+/)
                    .slice(0, 18)
                    .map((w, k) => (
                      <i key={k} style={{ width: Math.min(9, Math.max(2, w.replace(/[^A-Za-z0-9']/g, "").length)) * 6 + "px" }} />
                    ))}
                </span>
              )}
              <span className="ls-lmeta">
                {(l.speaker || l.label) && <span className={"ls-spk " + (l.speaker ? l.speaker[0] : "")}>{l.speaker || (l.label === "Q" ? "Hỏi" : l.label)}</span>}
                {checked[i] == null && <span>{l.text.split(/\s+/).length} từ</span>}
              </span>
              {checked[i] != null && <b className={checked[i] >= 90 ? "good" : checked[i] >= 60 ? "mid" : "bad"}>{checked[i]}%</b>}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------------- tab 3: transcript ---------------- */
function ScriptSentence({ i, seg, on, play, children }) {
  if (i < 0 || !seg) return <span>{children}</span>;
  return (
    <span
      className={"ls-sent" + (on ? " on" : "")}
      role="button"
      tabIndex={0}
      title="Nghe câu này"
      onClick={() => window.getSelection()?.isCollapsed !== false && play(seg.start, seg.end)}
      onKeyDown={(e) => e.key === "Enter" && play(seg.start, seg.end)}
    >
      {children}
    </span>
  );
}
function ScriptPanel({ item, a, vi, showVi, setShowVi }) {
  const segs = a.segs;
  const active = segs ? segs.findIndex((s) => a.time >= s.start && a.time < s.end) : -1;
  const segIdx = (pred) => (segs ? segs.findIndex(pred) : -1);
  const sent = (i, children) => (
    <ScriptSentence i={i} seg={segs?.[i]} on={i === active && a.playing} play={a.playRange}>
      {children}
    </ScriptSentence>
  );
  const on = !!vi && showVi;
  const tq = (q) => (on ? vi.qs?.[q] : null);
  const bar = vi && (
    <div className="ls-script-bar" lang="vi">
      <button type="button" className={"rp-row-go" + (on ? " on" : "")} aria-pressed={on} onClick={() => setShowVi(!showVi)} title="Hiện / ẩn bản dịch tiếng Việt">
        <Languages size={14} /> {on ? "Ẩn bản dịch" : "Hiện bản dịch"}
      </button>
    </div>
  );
  if (item.part <= 2) {
    const letters = item.part === 2 ? "ABC" : "ABCD";
    return (
      <div className="ls-script" lang="en">
        {bar}
        {item.part === 2 && (
          <p className="ls-turn">
            <span className="ls-spk">{item.speakers[0] || "Q"}</span>
            <span className="ls-tx">
              {sent(segIdx((s) => s.label === "Q"), item.question)}
              <Vi>{tq(item.q)?.question}</Vi>
            </span>
          </p>
        )}
        {letters.split("").map((k) => (
          <p key={k} className={"ls-turn" + (k === item.answer ? " ans" : "")}>
            <span className="ls-spk">({k})</span>
            <span className="ls-tx">
              {sent(segIdx((s) => s.label === k), item.options[k])}
              <Vi>{tq(item.q)?.options?.[k]}</Vi>
            </span>
            {k === item.answer && <CheckCircle2 size={15} />}
          </p>
        ))}
        <Explain text={vi?.qs?.[item.q]?.why} />
        <p className="ls-meta">{item.speakers.length > 0 && <>Giọng đọc: {item.speakers.join(" · ")} · </>}Bôi đen từ bất kỳ để tra nghĩa.</p>
      </div>
    );
  }
  let n = 0;
  const lineIdx = segs ? segs.map((s, i) => (s.kind === "line" ? i : -1)).filter((i) => i >= 0) : [];
  return (
    <div className="ls-script" lang="en">
      {bar}
      {item.turns.map((t, ti) => (
        <p key={ti} className="ls-turn">
          {t.s && <span className={"ls-spk " + t.s[0]}>{t.s}</span>}
          <span className="ls-tx">
            {buildUnits({ ...item, turns: [t], questions: [] })
              .filter((u) => u.kind === "line")
              .map((u, k) => (
                <React.Fragment key={k}>
                  {sent(lineIdx[n++] ?? -1, u.text)}{" "}
                </React.Fragment>
              ))}
            <Vi>{on ? vi.turns?.[ti] : null}</Vi>
          </span>
        </p>
      ))}
      <h4>Câu hỏi & đáp án</h4>
      {item.questions.map((q) => (
        <div key={q.q} className="ls-qa">
          <b>
            {q.q}. {q.question}
            <Vi>{tq(q.q)?.question}</Vi>
          </b>
          <span>
            ({q.answer}) {q.options[q.answer]}
            <Vi>{tq(q.q)?.options?.[q.answer]}</Vi>
          </span>
          <Explain text={vi?.qs?.[q.q]?.why} />
        </div>
      ))}
      <p className="ls-meta">{item.speakers.length > 0 && <>Giọng đọc: {item.speakers.join(" · ")} · </>}Bấm vào câu để nghe lại · Bôi đen từ để tra nghĩa.</p>
    </div>
  );
}

/* ---------------- tab: từ vựng của bài ---------------- */
const flatText = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const SKIP = new Set(["be", "one's", "oneself", "sb", "sth", "a", "an", "the", "~"]);
function termRegex(term) {
  const parts = term
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (SKIP.has(w) ? "[A-Za-z']+" : w.replace(/[^a-z0-9-]/g, "").replace(/(e|y|ie)$/, "").replace(/-/g, "[- ]?") + "[A-Za-z']*"))
    .filter(Boolean);
  try {
    return new RegExp("\\b(" + parts.join("\\s+") + ")", "i");
  } catch {
    return null;
  }
}
function Highlight({ text, term }) {
  const re = termRegex(term);
  const m = re && re.exec(text);
  if (!m) return text;
  return (
    <>
      {text.slice(0, m.index)}
      <mark>{m[0]}</mark>
      {text.slice(m.index + m[0].length)}
    </>
  );
}
function VocabPanel({ item, a }) {
  const list = vocabOf(item);
  const [hide, setHide] = useState(false);
  const [shown, setShown] = useState({});
  const segFor = (ex) => {
    if (!ex || !a.segs) return null;
    const e = flatText(ex);
    return a.segs.find((s) => s.text && s.start != null && (flatText(s.text).includes(e.slice(0, 40)) || e.includes(flatText(s.text)))) || null;
  };
  if (!list.length)
    return (
      <p className="rp-empty realm-sub">
        Bài này không có ô từ vựng trong sách. Mở <b>Transcript</b> và bôi đen từ bất kỳ để tra nghĩa.
      </p>
    );
  return (
    <div className="ls-vocab">
      <div className="ls-dict-tools">
        <span className="ls-count">{list.length} từ / cụm từ trong bài</span>
        <label className="ls-check">
          <input type="checkbox" checked={hide} onChange={(e) => (setHide(e.target.checked), setShown({}))} /> Ẩn nghĩa để tự kiểm tra
        </label>
        <span className="sp" />
        <a className="ls-link" href="#/vocab" title="Các từ này đã được thêm vào kho Từ vựng (lọc Part 1–4), trừ từ đã có ở ETS 2026 và từ quá cơ bản hoặc ít gặp">
          <BookOpen size={14} /> Mở kho Từ vựng
        </a>
      </div>
      <ul className="ls-vlist rp-table">
        {list.map((v, i) => {
          const seg = segFor(v.ex);
          const open = !hide || shown[i];
          return (
            <li key={i}>
              <div className="ls-vhead">
                <button type="button" className="ls-ico" onClick={() => say(v.w)} aria-label={"Phát âm " + v.w} title="Phát âm">
                  <Volume2 size={15} />
                </button>
                <b lang="en">{v.w}</b>
                {v.pos && <span className="ls-pos">{v.pos}</span>}
                {v.ipa && <span className="ls-ipa">{v.ipa}</span>}
                {v.dup && (
                  <span className="ls-dup" title="Từ này đã có trong kho từ vựng ETS 2026 nên không lặp lại trong kho của bộ này">
                    Đã có ở ETS 2026
                  </span>
                )}
                {open ? (
                  <span className="ls-vi">{v.vi}</span>
                ) : (
                  <button type="button" className="ls-reveal" onClick={() => setShown({ ...shown, [i]: true })}>
                    <Eye size={13} /> Xem nghĩa
                  </button>
                )}
              </div>
              {v.ex && (
                <p className="ls-vex" lang="en">
                  <button
                    type="button"
                    className="ls-mini"
                    disabled={!seg}
                    onClick={() => seg && a.playRange(seg.start, seg.end)}
                    aria-label="Nghe câu chứa từ này"
                    title={seg ? "Nghe câu chứa từ này" : a.segs ? "Câu này chỉ in trong đề, không có trong audio" : "Đang tách câu theo audio…"}
                  >
                    <Play size={12} />
                  </button>
                  <span>
                    <Highlight text={v.ex} term={v.w} />
                    {open && <Vi>{v.exVi}</Vi>}
                  </span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------------- màn một bài ---------------- */
function ItemView({ item, prev, next, store, update, tab }) {
  const settings = store.settings || {};
  const rate = settings.rate || 1;
  const setSettings = (p) => update((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  const a = useAudio(item, rate);
  const vi = useVi(item);
  const dictApi = useRef({});

  useEffect(() => {
    update((s) => ({ ...s, last: item.id }));
  }, [item.id]);
  useEffect(() => {
    const onKey = (e) => {
      const replay = (e.ctrlKey && e.code === "Space") || (e.shiftKey && e.key === "Enter" && tab === "dict");
      if (replay) {
        e.preventDefault();
        tab === "dict" ? dictApi.current.play?.() : a.toggle();
      } else if (tab === "dict" && e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.target.closest?.("input,textarea,button,a,select")) {
        e.preventDefault();
        dictApi.current.check?.();
      } else if (e.ctrlKey && tab === "dict" && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        e.key === "ArrowUp" ? dictApi.current.prev?.() : dictApi.current.next?.();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const nav = (x) => x && go({ id: x.id, tab });
  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  return (
    <div className="ls rp">
      <div className="ls-top">
        <a className="ls-back" href={`#/listening?t=${item.test}&p=${item.part}`} aria-label="Về danh sách bài">
          <ChevronLeft size={16} /> <span>Danh sách</span>
        </a>
        <h1>
          <span className="ls-h-ctx">
            {names.label(item.test)} · {PARTS[item.part][0]} ·{" "}
          </span>
          {label(item)}
        </h1>
        {/* điện thoại: "Test · Part" xuống dòng phụ cạnh chủ đề để tiêu đề không bị cắt */}
        <div className="ls-top-sub">
          <span className="ls-h-sub">
            {names.label(item.test)} · {PARTS[item.part][0]}
          </span>
          {item.topic && item.topic !== OTHER.key && <TopicTag k={item.topic} href={`#/listening?p=${item.part}&topic=${item.topic}`} />}
        </div>
        <span className="sp" />
        <button type="button" className="ls-ico" disabled={!prev} onClick={() => nav(prev)} aria-label="Bài trước">
          <ChevronLeft size={16} />
        </button>
        <button type="button" className="ls-ico" disabled={!next} onClick={() => nav(next)} aria-label="Bài sau">
          <ChevronRight size={16} />
        </button>
      </div>
      <PlayerBar a={a} rate={rate} setRate={(r) => setSettings({ rate: r })} />
      <section className="realm-card is-plain ls-body">
        <div className="rp-tabs ls-itabs" role="tablist">
          {TABS.map(([k, name, Icon, short]) => (
            <a
              key={k}
              role="tab"
              aria-selected={tab === k}
              className={tab === k ? "on" : ""}
              href={`#/listening?${new URLSearchParams({ id: item.id, tab: k })}`}
              onClick={() => q.get("tab") !== k && a.stop()}
            >
              <Icon size={17} />
              <span className="ls-tab-l">{name}</span>
              <span className="ls-tab-s">{short}</span>
              {k === "vocab" && vocabOf(item).length > 0 && <small className="ls-tabn">{vocabOf(item).length}</small>}
            </a>
          ))}
        </div>
        {tab === "dict" ? (
          <DictPanel
            key={settings.level || "easy"}
            item={item}
            a={a}
            saved={store.dict[item.id]}
            onSave={(v) => update((s) => ({ ...s, dict: { ...s.dict, [item.id]: v } }))}
            settings={settings}
            setSettings={setSettings}
            apiRef={dictApi}
          />
        ) : tab === "vocab" ? (
          <VocabPanel item={item} a={a} />
        ) : tab === "script" ? (
          <ScriptPanel item={item} a={a} vi={vi} showVi={settings.viScript !== false} setShowVi={(v) => setSettings({ viScript: v })} />
        ) : (
          <QuizPanel
            key={item.id}
            item={item}
            a={a}
            saved={store.quiz[item.id]}
            onSave={(v) => update((s) => ({ ...s, quiz: { ...s.quiz, [item.id]: v } }))}
            vi={vi}
            showVi={!!settings.viQuiz}
            setShowVi={(v) => setSettings({ viQuiz: v })}
          />
        )}
      </section>
      <div className="ls-foot-nav">
        {prev ? (
          <button type="button" className="rp-row-go" onClick={() => nav(prev)}>
            <ChevronLeft size={15} /> {label(prev)}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" className="ls-primary" onClick={() => nav(next)}>
            {next.test !== item.test ? `${names.label(next.test)} · ` : ""}
            {label(next)} <ChevronRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

const fmtSecs = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ---------------- trang tổng ---------------- */
function itemStatus(x, store) {
  const qz = store.quiz[x.id],
    dc = store.dict[x.id];
  return {
    quiz: qz ? (qz.ok === qz.total ? "good" : qz.ok ? "mid" : "bad") : "",
    quizText: qz ? `${qz.ok}/${qz.total}` : "",
    dict: dc ? (dc.best != null ? dc.best + "%" : `${dc.done}/${dc.total}`) : "",
  };
}

// t: số đề hoặc "all" (mọi đề, để lọc bài theo Part/chủ đề và luyện ngẫu nhiên).
function Hub({ data, flat, store, t, p, topic }) {
  const every = t === "all";
  const test = data.find((x) => x.test === t) || data[0];
  const mixed = every || !!topic;
  const inPart = flat.filter((x) => x.part === p);
  const items = topic ? inPart.filter((x) => x.topic === topic) : every ? inPart : inPart.filter((x) => x.test === test.test);
  const counts = new Map();
  for (const x of inPart) counts.set(x.topic, (counts.get(x.topic) || 0) + 1);
  const quizDone = Object.values(store.quiz);
  const qTotal = quizDone.reduce((s, x) => s + x.total, 0),
    qOk = quizDone.reduce((s, x) => s + x.ok, 0);
  const dicts = Object.values(store.dict).filter((x) => x.best != null);
  const lastItem = store.last && flat.find((x) => x.id === store.last);
  const isDone = (x) => !!(store.quiz[x.id] || store.dict[x.id]);
  const practiced = flat.filter(isDone).length;
  const pickRandom = () => {
    const pool = items.filter((x) => !isDone(x));
    const list = pool.length ? pool : items;
    go({ id: list[Math.floor(Math.random() * list.length)].id });
  };
  const href = (o) => "#/listening?" + new URLSearchParams(Object.entries({ t: every ? "all" : test.test, p, topic, ...o }).filter(([, v]) => v)).toString();
  const info = topic && topicInfo(topic);
  const partQ = (k) => test.items.filter((x) => x.part === k).reduce((s, x) => s + questionsOf(x).length, 0);
  const total = countQ(test.items);
  const power = useElementPower("thuy");
  const [showAll, setShowAll] = useState(false);
  const hist = Object.entries(store.exams || {})
    .flatMap(([n, list]) => list.map((e) => ({ ...e, test: +n })))
    .sort((a, b) => b.at - a.at);
  const grid = useRef(null);
  // chờ App đưa trang mới lên đầu (main.jsx) rồi mới cuộn xuống danh sách bài
  const showGrid = () => setTimeout(() => grid.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 120);
  const note = [
    `${data.length} ${names.many}`,
    `đã luyện ${practiced}/${flat.length} bài${names.byLesson ? " nghe" : ""}`,
    qTotal > 0 && `đúng ${Math.round((qOk / qTotal) * 100)}% của ${qTotal.toLocaleString("vi-VN")} câu`,
    dicts.length > 0 && `chép chính tả trung bình ${Math.round(dicts.reduce((s, x) => s + x.best, 0) / dicts.length)}%`,
  ];
  return (
    <div className="ls lh rp">
      <RealmHead el="thuy" title="Luyện nghe" power={power} note={note.filter(Boolean).join(" · ")} />

      <div className="rp-top">
        <section className="realm-card rp-pick" aria-label={`Chọn ${names.byLesson ? "bài" : "đề"} và Part`}>
          <nav className={"rp-cells" + (names.byLesson ? " many" : "")} aria-label={names.byLesson ? "Chọn bài" : "Chọn đề"}>
            {data.map((d) => {
              const n = d.items.filter(isDone).length, b = bestExam(store, d.test), on = !mixed && d.test === test.test;
              return (
                <a key={d.test} className={"rp-cell" + (on ? " on" : "")} aria-current={on ? "true" : undefined} title={names.byLesson ? names.long(d.test) : undefined} aria-label={`${names.byLesson ? names.long(d.test) : `Đề ${d.test}`}, đã luyện ${n}/${d.items.length} bài`} href={href({ t: d.test, topic: "" })}>
                  {on && <Seal el="thuy" />}
                  <b>{d.test}</b>
                  {b ? (
                    <small title={`${names.whole} cao nhất: ${b.ok}/${b.total}${b.scaled ? ` · ≈${b.scaled} điểm` : ""}`}>
                      <Trophy size={11} /> {b.ok}
                    </small>
                  ) : (
                    <span className="rp-done" title={`Đã luyện ${n}/${d.items.length} bài`}>
                      <i style={{ width: (n / d.items.length) * 100 + "%" }} />
                    </span>
                  )}
                </a>
              );
            })}
            <a className={"rp-cell all" + (every && !topic ? " on" : "")} aria-current={every && !topic ? "true" : undefined} href={href({ t: "all", topic: "" })}>
              {every && !topic && <Seal el="thuy" />}
              Tất cả
            </a>
          </nav>
          <hr className="rp-sep" />
          <nav className="rp-cells wide" aria-label="Chọn Part">
            {[1, 2, 3, 4].map((k) => (
              <a key={k} className={"rp-cell" + (k === p ? " on" : "")} aria-current={k === p ? "true" : undefined} href={href({ p: k })} onClick={showGrid}>
                {k === p && <Seal el="thuy" />}
                {PARTS[k][0]}
                <small>{PARTS[k][1]}</small>
              </a>
            ))}
          </nav>
        </section>

        <section className="realm-card rp-mission" aria-labelledby="lh-mission">
          <h2 id="lh-mission">
            <ElementIcon element="thuy" size={26} /> Nhiệm vụ Hành Thủy: {info ? info.name : every ? names.every : names.long(test.test)}
          </h2>
          {mixed ? (
            <>
              <div className="rp-facts">
                <span>
                  <FileText size={15} /> {items.length} bài {PARTS[p][0]}
                </span>
                <span>
                  <Check size={15} /> Đã luyện {items.filter(isDone).length}
                </span>
              </div>
              <button type="button" className="btn rp-go" disabled={!items.length} onClick={pickRandom}>
                <Shuffle size={18} /> Mở một bài ngẫu nhiên
              </button>
              <RealmReward el="thuy" power={power} />
            </>
          ) : (
            <>
              <div className="rp-facts">
                <span>
                  <FileText size={15} /> {total} câu
                </span>
                <span>
                  <Clock size={15} /> {examMinutes(test.items)} phút
                </span>
                <span>
                  <Eye size={15} /> Chấm khi nộp
                </span>
                <span>
                  <Volume2 size={15} /> Audio liên tục
                </span>
              </div>
              <a className="btn rp-go" href={`#/listening?exam=${test.test}`}>
                <Play size={18} fill="currentColor" /> Bắt đầu ngay — {total} câu · {examMinutes(test.items)}′
              </a>
              <div className="rp-also">
                <a href={`#/listening?exam=${test.test}&parts=${p}`}>
                  <Play size={14} /> Chỉ {PARTS[p][0]} · {partQ(p)} câu
                </a>
              </div>
              <RealmReward el="thuy" power={power} questions={total} />
            </>
          )}
        </section>
      </div>

      {hist.length > 0 && (
        <section className="realm-card rp-list" aria-labelledby="lh-history">
          <h2 id="lh-history">
            <ScrollText size={21} /> Lịch sử luyện nghe
          </h2>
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
                {(showAll ? hist : hist.slice(0, 4)).map((e) => {
                  const rate = e.ok / (e.total || 1), to = `#/listening?exam=${e.test}&parts=${e.parts}&at=${e.at}`;
                  return (
                    <tr key={e.test + "-" + e.at} onClick={() => (location.hash = to)}>
                      <td>
                        {names.label(e.test)} · {e.parts === "1234" ? names.whole : "Part " + e.parts.split("").join(", ")}
                      </td>
                      <td>
                        <i className={"rp-dot " + (rate >= 0.8 ? "good" : rate >= 0.5 ? "mid" : "low")} aria-hidden="true" />
                        {e.ok}/{e.total}
                        {e.scaled != null && <small>≈{e.scaled} điểm</small>}
                      </td>
                      <td>{new Date(e.at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</td>
                      <td className="rp-wide">{fmtSecs(e.secs)}</td>
                      <td>
                        <a className="rp-review" href={to} onClick={(ev) => ev.stopPropagation()}>
                          Xem lại
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {hist.length > 4 && (
            <button type="button" className="rp-more" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Thu gọn" : `Xem thêm ${hist.length - 4} lần làm`}
            </button>
          )}
        </section>
      )}

      <section className="realm-card rp-list lh-items" aria-labelledby="lh-items" ref={grid}>
        <div className="rp-list-head">
          <h2 id="lh-items">
            <ListChecks size={21} /> {PARTS[p][0]} · {info ? info.name : every ? names.every : names.long(test.test)}
          </h2>
          <div className="lh-tools">
            <label className="lh-topic">
              <span className="sr-only">Lọc theo chủ đề</span>
              <select value={topic} onChange={(e) => (location.hash = href({ topic: e.target.value }))}>
                <option value="">Mọi chủ đề · {every ? names.every : names.long(test.test)}</option>
                {TOPIC_LIST.filter((x) => counts.get(x.key)).map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.name} ({counts.get(x.key)} bài{names.byLesson ? " nghe" : ", 10 đề"})
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
            <button type="button" className="rp-row-go" onClick={pickRandom} disabled={!items.length} title="Mở một bài ngẫu nhiên chưa làm">
              <Shuffle size={14} /> Ngẫu nhiên
            </button>
          </div>
        </div>
        {lastItem && !topic && (
          <a className="lh-resume realm-sub" href={`#/listening?id=${lastItem.id}`}>
            <Play size={14} /> Tiếp tục bài đang nghe: <b>{names.label(lastItem.test)} · {label(lastItem)}</b> <ChevronRight size={14} />
          </a>
        )}
        <div className={"ls-grid lh-grid p" + p}>
          {items.map((x) => {
            const s = itemStatus(x, store);
            const nv = vocabOf(x).length;
            return (
              <a key={x.id} className={"ls-item realm-sub" + (s.quiz ? { good: " is-ok", mid: " is-warn", bad: " is-no" }[s.quiz] : "")} href={`#/listening?id=${x.id}`}>
                {x.image && <img src={IMG + x.image} alt="" loading="lazy" />}
                <span className="ls-item-h">
                  <b>
                    {mixed ? `${names.label(x.test)} · ` : ""}
                    {label(x)}
                  </b>
                  {x.graphic && <ImageIcon size={13} aria-label="Có hình" />}
                </span>
                {x.part > 2 && <span className="ls-item-q">{x.questions[0].question}</span>}
                {x.part === 2 && x.speakers.length > 0 && <span className="ls-item-q">{x.speakers.join(" → ")}</span>}
                <span className="ls-item-s">
                  {!topic && x.topic !== OTHER.key && <TopicTag k={x.topic} />}
                  {nv > 0 && (
                    <em className="voc" title="Từ vựng của bài">
                      <BookOpen size={11} /> {nv}
                    </em>
                  )}
                  {s.quiz && (
                    <em className={s.quiz} title="Kết quả trả lời">
                      {s.quizText}
                    </em>
                  )}
                  {s.dict && (
                    <em className="dict" title="Chép chính tả">
                      <PenLine size={11} /> {s.dict}
                    </em>
                  )}
                </span>
              </a>
            );
          })}
        </div>
        {!items.length && <p className="rp-empty realm-sub">Không có bài nào thuộc chủ đề này ở {PARTS[p][0]}.</p>}
        <p className="ls-tip">
          Mẹo: làm {names.byLesson ? "trọn bài" : "full test"} để biết điểm, rồi mở lại từng câu sai để nghe & trả lời, xem transcript. Sau đó dùng <b>Chép chính tả</b> — bắt đầu ở <i>Điền từ · dễ</i>{" "}
          0.85×, tăng dần tới <i>Chép cả câu</i> ở 1×.
        </p>
      </section>
    </div>
  );
}

export function Listening({ query }) {
  const [data, setData] = useState(null),
    [err, setErr] = useState("");
  const [store, update] = useStore();
  useEffect(() => {
    loadData().then(setData, () => setErr("Không tải được dữ liệu bài nghe."));
  }, []);
  const params = new URLSearchParams(query);
  const flat = useMemo(
    () => (data ? data.flatMap((d) => d.items.map((x) => ({ ...x, test: d.test, topic: classifyItem(x, vocabOf(x)) }))) : []),
    [data],
  );
  if (!data)
    return (
      <div className="ls">
        <Title title="Luyện nghe" />
        <p className="ls-note">{err || "Đang tải dữ liệu bài nghe…"}</p>
      </div>
    );
  const exam = +params.get("exam"), at = params.get("at") || "";
  if (exam) return <ListenExam key={at} at={at} data={data} test={exam} parts={params.get("parts")} mode={params.get("mode")} store={store} update={update} />;
  const id = params.get("id");
  const idx = id ? flat.findIndex((x) => x.id === id) : -1;
  if (idx >= 0) {
    const tab = TABS.some((t) => t[0] === params.get("tab")) ? params.get("tab") : "quiz";
    return <ItemView key={flat[idx].id} item={flat[idx]} prev={flat[idx - 1]} next={flat[idx + 1]} store={store} update={update} tab={tab} />;
  }
  const t = params.get("t") === "all" ? "all" : +params.get("t") || 1,
    p = [1, 2, 3, 4].includes(+params.get("p")) ? +params.get("p") : 1,
    topic = TOPIC_LIST.some((x) => x.key === params.get("topic")) ? params.get("topic") : "";
  return <Hub data={data} flat={flat} store={store} t={t} p={p} topic={topic} />;
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PenLine, Mail, FileText, Languages, Eye, EyeOff, Timer, Play, Pause, RotateCcw,
  Copy, NotebookPen, Lightbulb, ChevronRight, ChevronLeft, RefreshCw, Check, ListChecks, MessagesSquare, Link2,
} from "lucide-react";
import { Title } from "./shared.jsx";
import { TOPICS, topicMeta } from "./topics.js";
import { EMAILS, ESSAYS, sentenceRound } from "./writing-library.js";
import { flagWords } from "./watch.js";
import { result as logResult } from "./study-log.js";
import { checkSentence, checkEmail, checkEssay, countWords, passed, baseOf, TRANSITIONS } from "./writing-check.js";
import { Editor, Feedback, TopicChips, useStore } from "./writing-ui.jsx";
import { useAiReview, AiHint, AiStatus, AiSetup } from "./WritingAI.jsx";
import { DialogueMode, ExpressionMode } from "./WritingPlus.jsx";
import "./writing.css";

const NOTES_KEY = "ets-quick-notes-v1";
const MODES = [
  ["sentence", "Viết câu từ khóa", "Q1–5 · 1 câu với 2 từ cho sẵn", PenLine],
  ["email", "Trả lời email", "Q6–7 · phản hồi theo yêu cầu", Mail],
  ["essay", "Viết ý kiến", "Q8 · luận ngắn có lý do + ví dụ", FileText],
  ["phrase", "Viết với cụm từ", "Cụm từ · mẫu câu · cấu trúc trong đề", Link2],
  ["dialogue", "Nhập vai hội thoại", "Viết lời một vai trong hội thoại", MessagesSquare],
];

function saveToNotes(title, text) {
  try {
    const list = JSON.parse(localStorage.getItem(NOTES_KEY) || "[]");
    list.unshift({ id: crypto.randomUUID(), text: `[Luyện viết] ${title}\n${text.trim()}`, at: Date.now() });
    localStorage.setItem(NOTES_KEY, JSON.stringify(list));
    dispatchEvent(new CustomEvent("ets-notes-changed"));
    return true;
  } catch {
    return false;
  }
}

// ---- thành phần dùng chung ----
const REVIEW = [
  "Chủ ngữ và động từ hợp nhau (số ít/số nhiều)",
  "Thì của động từ đúng với thời điểm nói tới",
  "Mạo từ a / an / the và số nhiều danh từ",
  "Giới từ đi kèm đúng (in, on, at, for, to…)",
  "Chính tả và dấu câu",
  "Đã đọc lại cả bài một lần",
];
function SelfReview() {
  const [on, setOn] = useState(() => new Set());
  return (
    <div className="wt-review realm-sub">
      <h4>
        <ListChecks size={15} /> Tự rà soát ({on.size}/{REVIEW.length})
      </h4>
      {REVIEW.map((r, i) => (
        <label key={i}>
          <input type="checkbox" checked={on.has(i)} onChange={() => setOn((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; })} /> {r}
        </label>
      ))}
    </div>
  );
}

function Sample({ paras, vi, label = "Bài mẫu" }) {
  const [showVi, setShowVi] = useState(false);
  return (
    <section className="wt-sample realm-sub">
      <header>
        <h4>{label}</h4>
        <button type="button" className={"wt-btn realm-sub" + (showVi ? " on" : "")} aria-pressed={showVi} onClick={() => setShowVi(!showVi)}>
          <Languages size={14} /> Dịch
        </button>
      </header>
      {paras.map((p, i) => (
        <div key={i}>
          <p lang="en">{p}</p>
          {showVi && <p className="wt-vi">{vi[i]}</p>}
        </div>
      ))}
    </section>
  );
}

function useTimer(minutes, resetKey) {
  const [left, setLeft] = useState(minutes * 60),
    [run, setRun] = useState(false);
  useEffect(() => (setLeft(minutes * 60), setRun(false), undefined), [minutes, resetKey]);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [run]);
  return { left, run, toggle: () => setRun((r) => !r), reset: () => (setLeft(minutes * 60), setRun(false)) };
}
function TimerBar({ t }) {
  const neg = t.left < 0,
    s = Math.abs(t.left);
  return (
    <div className={`wt-timer realm-sub ${neg ? "over" : ""}`}>
      <Timer size={15} />
      <b>
        {neg ? "+" : ""}
        {String(Math.floor(s / 60)).padStart(2, "0")}:{String(s % 60).padStart(2, "0")}
      </b>
      <button type="button" className="wt-btn realm-sub" onClick={t.toggle} aria-label={t.run ? "Tạm dừng" : "Bắt đầu bấm giờ"}>
        {t.run ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <button type="button" className="wt-btn realm-sub" onClick={t.reset} aria-label="Đặt lại giờ">
        <RotateCcw size={14} />
      </button>
    </div>
  );
}

// ---- 1. Viết câu từ khóa ----
function SentenceMode({ words }) {
  const [topic, setTopic] = useState("");
  const [seed, setSeed] = useState(0);
  const round = useMemo(() => sentenceRound(words, topic, 5), [words, topic, seed]);
  const [idx, setIdx] = useState(0),
    [text, setText] = useState({}),
    [res, setRes] = useState({}),
    [store, update] = useStore();
  const timer = useTimer(8, round);
  useEffect(() => (setIdx(0), setText({}), setRes({})), [round]);
  const task = round[idx];
  const ai = useAiReview({
    id: "sen:" + task?.id,
    text: text[task?.id] || "",
    build: () => ({
      kind: "sentence",
      context: `TOEIC Writing Q1–5 (write a sentence based on two words). Topic: ${topicMeta(task.topic)?.name || task.topic}.\nExamples from the tests: ${task.words.map((w) => `${baseOf(w.w)}: "${w.ex}"`).join(" / ")}`,
      task: `Write ONE sentence that uses both words: ${task.words.map((w) => `"${baseOf(w.w)}" (${w.pos}; ${w.vi})`).join(" and ")}. The word form may change.`,
      targets: task.words.map((w) => baseOf(w.w)),
    }),
  });
  if (!task) return <p className="wt-empty realm-card">Chưa đủ từ vựng để tạo đề cho chủ đề này.</p>;
  const check = () => {
    const checks = checkSentence(text[task.id] || "", task.words);
    setRes((r) => ({ ...r, [task.id]: checks }));
    logResult("writing", passed(checks), "Viết câu");
    // Không dùng được từ khóa trong câu → cảnh báo từ đó là chưa thuộc.
    const missed = task.words.filter((_, i) => checks[i].status === "bad");
    if (missed.length) flagWords(missed.map((w) => w.id), text[task.id] || "");
    if (passed(checks)) update((s) => ({ ...s, done: { ...s.done, [task.id]: { at: Date.now(), words: countWords(text[task.id]) } } }));
  };
  const score = round.filter((t) => res[t.id] && passed(res[t.id])).length;
  const checked = round.filter((t) => res[t.id]).length;
  const meta = topicMeta(task.topic);
  return (
    <div className="wt-grid">
      <aside className="wt-side realm-card is-plain">
        <TopicChips value={topic} onChange={setTopic} />
        <div className="wt-dots" role="tablist" aria-label="Các câu trong bộ">
          {round.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={i === idx}
              className={`realm-sub ${i === idx ? "on" : ""} ${res[t.id] ? (passed(res[t.id]) ? "is-ok" : "is-no") : ""}`}
              onClick={() => setIdx(i)}
            >
              {i + 1}
            </button>
          ))}
          <button type="button" className="wt-btn realm-sub" onClick={() => setSeed((s) => s + 1)} title="Tạo bộ 5 câu mới">
            <RefreshCw size={14} /> Bộ mới
          </button>
        </div>
        <TimerBar t={timer} />
        <p className="wt-hint">Khuyến nghị: 8 phút cho cả bộ 5 câu. Bạn đã đạt {score}/{round.length}{checked < round.length ? ` (đã kiểm tra ${checked})` : ""}.</p>
      </aside>
      <section className="wt-main">
        <div className="wt-prompt realm-card is-plain" style={{ "--h": meta?.hue }}>
          <small>Câu {idx + 1} · chủ đề {meta?.name}</small>
          <h3>Viết MỘT câu có dùng cả hai từ sau, có thể đổi dạng từ.</h3>
          <div className="wt-keys">
            {task.words.map((w) => (
              <div key={w.id} className="realm-sub">
                <b>{baseOf(w.w)}</b>
                <em>{w.pos}</em>
                <span>{w.vi}</span>
              </div>
            ))}
          </div>
        </div>
        <Editor
          key={task.id}
          value={text[task.id] || ""}
          onChange={(v) => setText((t) => ({ ...t, [task.id]: v }))}
          rows={3}
          placeholder="Viết câu của bạn tại đây…"
          onCheck={check}
          extra={ai.button}
        >
          {res[task.id] && <Feedback checks={res[task.id]} />}
        </Editor>
        {ai.panel}
        {res[task.id] && (
          <section className="wt-sample realm-card is-plain">
            <header>
              <h4>Tham khảo: câu trong đề có chứa các từ này</h4>
            </header>
            {task.words.map((w) => (
              <div key={w.id}>
                <p lang="en">
                  <b>{baseOf(w.w)}</b>: “{w.ex}”
                </p>
                {w.exVi && <p className="wt-vi">{w.exVi}</p>}
              </div>
            ))}
          </section>
        )}
        <div className="wt-nav realm-card is-plain">
          <button type="button" className="btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
            <ChevronLeft size={15} /> Câu trước
          </button>
          <button type="button" className="wr-primary" disabled={idx === round.length - 1} onClick={() => setIdx(idx + 1)}>
            Câu tiếp <ChevronRight size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}

// ---- khung dùng chung cho email / luận ----
function TaskList({ tasks, done, value, onPick, topic, setTopic }) {
  const counts = useMemo(() => {
    const c = {};
    tasks.forEach((t) => (c[t.topic] = (c[t.topic] || 0) + 1));
    return c;
  }, [tasks]);
  const shown = topic ? tasks.filter((t) => t.topic === topic) : tasks;
  return (
    <aside className="wt-side realm-card is-plain">
      <TopicChips value={topic} onChange={setTopic} counts={counts} />
      <p className="wt-hint">
        Đã hoàn thành {tasks.filter((t) => done[t.id]).length}/{tasks.length} đề
      </p>
      <ul className="wt-tasks">
        {shown.map((t) => (
          <li key={t.id}>
            <button type="button" className={`realm-sub ${t.id === value ? "on" : ""} ${done[t.id] ? "done" : ""}`} style={{ "--h": topicMeta(t.topic)?.hue }} onClick={() => onPick(t.id)}>
              <i aria-hidden="true" />
              <span>{t.title}</span>
              {done[t.id] && <Check size={14} />}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Actions({ title, text }) {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(""), 2200);
    return () => clearTimeout(id);
  }, [msg]);
  return (
    <div className="wt-actions">
      <button type="button" className="wt-btn realm-sub" disabled={!text.trim()} onClick={() => setMsg(saveToNotes(title, text) ? "Đã lưu vào Ghi chú" : "Không lưu được")}>
        <NotebookPen size={14} /> Lưu vào ghi chú
      </button>
      <button
        type="button"
        className="wt-btn realm-sub"
        disabled={!text.trim()}
        onClick={() => navigator.clipboard?.writeText(text).then(() => setMsg("Đã sao chép"), () => setMsg("Không sao chép được"))}
      >
        <Copy size={14} /> Sao chép
      </button>
      <span role="status">{msg}</span>
    </div>
  );
}

function usePick(tasks) {
  const [topic, setTopic] = useState("");
  const [id, setId] = useState(() => tasks[0]?.id);
  return { topic, setTopic: (t) => (setTopic(t), setId((tasks.find((x) => !t || x.topic === t) || tasks[0])?.id)), id, setId, task: tasks.find((t) => t.id === id) || tasks[0] };
}

// ---- 2. Trả lời email ----
function EmailMode() {
  const [store, update] = useStore();
  const { topic, setTopic, id, setId, task } = usePick(EMAILS);
  const [res, setRes] = useState({}),
    [showVi, setShowVi] = useState(false),
    [sample, setSample] = useState(false),
    timer = useTimer(10, task?.id);
  useEffect(() => setSample(false), [task?.id]);
  const text = (task && store.drafts[task.id]) || "";
  const emailCtx = () => `TOEIC Writing Q6–7 (respond to an e-mail).\nE-mail received:\nFrom: ${task.from}\nSubject: ${task.subject}\n${task.body.join("\n")}`;
  const ai = useAiReview({
    id: "mail:" + task?.id,
    text,
    build: () => ({ kind: "email", context: emailCtx(), task: `${task.task} (at least ${task.minWords} words)` }),
  });
  if (!task) return <p className="wt-empty realm-card">Chưa có đề email.</p>;
  const setText = (v) => update((s) => ({ ...s, drafts: { ...s.drafts, [task.id]: v } }));
  const check = () => {
    const checks = checkEmail(text, task);
    setRes((r) => ({ ...r, [task.id]: checks }));
    logResult("writing", passed(checks), "Viết email");
    if (passed(checks)) update((s) => ({ ...s, done: { ...s.done, [task.id]: { at: Date.now(), words: countWords(text) } } }));
  };
  return (
    <div className="wt-grid">
      <TaskList tasks={EMAILS} done={store.done} value={task.id} onPick={setId} topic={topic} setTopic={setTopic} />
      <section className="wt-main">
        <article className="wt-mail realm-card is-plain" style={{ "--h": topicMeta(task.topic)?.hue }}>
          <header>
            <small>Email nhận được</small>
            <button type="button" className={"wt-btn realm-sub" + (showVi ? " on" : "")} aria-pressed={showVi} onClick={() => setShowVi(!showVi)}>
              <Languages size={14} /> Dịch
            </button>
          </header>
          <dl>
            <dt>From</dt>
            <dd>{task.from}</dd>
            <dt>Subject</dt>
            <dd>{task.subject}</dd>
          </dl>
          {task.body.map((p, i) => (
            <div key={i}>
              <p lang="en">{p}</p>
              {showVi && <p className="wt-vi">{task.bodyVi[i]}</p>}
            </div>
          ))}
        </article>
        <section className="wt-task realm-card is-plain">
          <div className="wt-task-top">
            <div>
              <strong>Yêu cầu</strong>
              <p lang="en">{task.task}</p>
              <p className="wt-vi">{task.taskVi}</p>
            </div>
            <TimerBar t={timer} />
          </div>
          <details className="wt-help realm-sub">
            <summary>
              <Lightbulb size={14} /> Cụm từ gợi ý
            </summary>
            <ul>
              {task.phrases.map((p, i) => (
                <li key={i}>
                  <b>{p.en}</b> <span>{p.vi}</span>
                </li>
              ))}
            </ul>
          </details>
          <AiHint id={"mail:" + task.id} build={() => ({ context: emailCtx(), task: task.task, bank: task.phrases.map((p) => p.en) })} />
        </section>
        <Editor value={text} onChange={setText} min={task.minWords} rows={10} placeholder={"Dear …,\n\n…"} onCheck={check} extra={ai.button}>
          <Actions title={task.title} text={text} />
          {res[task.id] && (
            <>
              <Feedback checks={res[task.id]} />
              <SelfReview />
            </>
          )}
        </Editor>
        {ai.panel}
        <section className="wt-model realm-card is-plain">
          <div className="wt-sample-toggle">
            <button type="button" className="wt-btn realm-sub" onClick={() => setSample(!sample)}>
              {sample ? <EyeOff size={14} /> : <Eye size={14} />} {sample ? "Ẩn bài mẫu" : "Xem bài mẫu"}
            </button>
            {!res[task.id] && !sample && <small>Nên tự viết trước rồi mới xem bài mẫu.</small>}
          </div>
          {sample && <Sample paras={task.sample.en} vi={task.sample.vi} />}
        </section>
      </section>
    </div>
  );
}

// ---- 3. Viết ý kiến ----
const OUTLINE = [
  ["Mở bài", "Nêu quan điểm rõ ràng", "In my opinion, … / I strongly agree that …"],
  ["Thân bài 1", "Lý do thứ nhất + ví dụ", "First, … For example, …"],
  ["Thân bài 2", "Lý do thứ hai (hoặc phản biện)", "In addition, … / However, …"],
  ["Kết bài", "Khẳng định lại quan điểm", "In conclusion, …"],
];
function EssayMode() {
  const [store, update] = useStore();
  const { topic, setTopic, id, setId, task } = usePick(ESSAYS);
  const [res, setRes] = useState({}),
    [side, setSide] = useState("agree"),
    [sample, setSample] = useState(false),
    timer = useTimer(30, task?.id);
  useEffect(() => setSample(false), [task?.id]);
  const text = (task && store.drafts[task.id]) || "";
  const ai = useAiReview({
    id: "essay:" + task?.id,
    text,
    build: () => ({
      kind: "essay",
      context: "TOEIC Writing Q8 (write an opinion essay). The real test recommends about 300 words in 30 minutes.",
      task: `${task.question} Give reasons and examples. (at least ${task.minWords} words)`,
      targets: [],
    }),
  });
  if (!task) return <p className="wt-empty realm-card">Chưa có đề luận.</p>;
  const setText = (v) => update((s) => ({ ...s, drafts: { ...s.drafts, [task.id]: v } }));
  const check = () => {
    const checks = checkEssay(text, task);
    setRes((r) => ({ ...r, [task.id]: checks }));
    logResult("writing", passed(checks), "Viết luận");
    if (passed(checks)) update((s) => ({ ...s, done: { ...s.done, [task.id]: { at: Date.now(), words: countWords(text) } } }));
  };
  return (
    <div className="wt-grid">
      <TaskList tasks={ESSAYS} done={store.done} value={task.id} onPick={setId} topic={topic} setTopic={setTopic} />
      <section className="wt-main">
        <div className="wt-prompt realm-card is-plain" style={{ "--h": topicMeta(task.topic)?.hue }}>
          <small>Đề · {topicMeta(task.topic)?.name}</small>
          <h3 lang="en">{task.question}</h3>
          <p className="wt-vi">{task.questionVi}</p>
          <div className="wt-kw">
            <span>Từ gợi ý:</span>
            {task.keywords.map((k) => (
              <code key={k}>{k}</code>
            ))}
          </div>
        </div>
        <section className="wt-task realm-card is-plain">
          <div className="wt-task-top">
            <div className="wt-hint">Mục tiêu: ít nhất {task.minWords} từ (bài thi thật khuyến nghị khoảng 300 từ). Khuyến nghị 30 phút.</div>
            <TimerBar t={timer} />
          </div>
          <details className="wt-help realm-sub">
            <summary>
              <Lightbulb size={14} /> Dàn ý và ý tưởng gợi ý
            </summary>
            <div className="wt-outline">
              {OUTLINE.map(([a, b, c]) => (
                <div key={a}>
                  <b>{a}</b>
                  <span>{b}</span>
                  <code>{c}</code>
                </div>
              ))}
            </div>
            <div className="wt-seg" role="group" aria-label="Phía quan điểm">
              <button type="button" className={"wt-btn realm-sub" + (side === "agree" ? " on" : "")} onClick={() => setSide("agree")}>
                Đồng ý
              </button>
              <button type="button" className={"wt-btn realm-sub" + (side === "disagree" ? " on" : "")} onClick={() => setSide("disagree")}>
                Không đồng ý
              </button>
            </div>
            <ul className="wt-ideas">
              {task.ideas[side].map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
            <p className="wt-hint">
              Từ nối nên dùng: {TRANSITIONS.filter((x) => /^(first|in addition|however|for example|therefore|in conclusion|as a result|on the other hand)$/.test(x)).join(", ")}
            </p>
          </details>
          <AiHint id={"essay:" + task.id + side} build={() => ({ context: "TOEIC Writing Q8 opinion essay.", task: `${task.question} The learner wants to ${side === "agree" ? "agree" : "disagree"}.`, bank: [...task.keywords, ...TRANSITIONS.slice(0, 12)] })} />
        </section>
        <Editor value={text} onChange={setText} min={task.minWords} rows={14} placeholder="Viết bài của bạn, xuống dòng để tách đoạn…" onCheck={check} extra={ai.button}>
          <Actions title={task.title} text={text} />
          {res[task.id] && (
            <>
              <Feedback checks={res[task.id]} />
              <SelfReview />
            </>
          )}
        </Editor>
        {ai.panel}
        <section className="wt-model realm-card is-plain">
          <div className="wt-sample-toggle">
            <button type="button" className="wt-btn realm-sub" onClick={() => setSample(!sample)}>
              {sample ? <EyeOff size={14} /> : <Eye size={14} />} {sample ? "Ẩn bài mẫu" : "Xem bài mẫu"}
            </button>
            {!res[task.id] && !sample && <small>Nên tự viết trước rồi mới xem bài mẫu.</small>}
          </div>
          {sample && <Sample paras={task.sample.en} vi={task.sample.vi} label={`Bài mẫu (${task.sample.stance === "agree" ? "đồng ý" : "không đồng ý"})`} />}
        </section>
      </section>
    </div>
  );
}

export function Writing({ words }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [mode, setMode] = useState(() => new URLSearchParams(location.hash.split("?")[1] || "").get("m") || "sentence");
  useEffect(() => {
    const f = () => setMode(new URLSearchParams(location.hash.split("?")[1] || "").get("m") || "sentence");
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const m = MODES.some((x) => x[0] === mode) ? mode : "sentence";
  return (
    <div className="writing-page">
      <div className="wt-top">
        <Title title="Luyện viết">
          Ba dạng bài TOEIC Writing cùng hai dạng luyện với cụm từ, mẫu câu, cấu trúc và hội thoại trong đề. Bài được lưu nháp tự động; AI (Google Gemini) chấm điểm, sửa lỗi và gợi ý cách viết hay hơn.
        </Title>
        <AiStatus open={aiOpen} onToggle={() => setAiOpen(!aiOpen)} />
      </div>
      {aiOpen && (
        <section className="wa-panel realm-card">
          <AiSetup onDone={() => setTimeout(() => setAiOpen(false), 900)} />
        </section>
      )}
      <div className="wt-modes realm-card is-plain" role="tablist">
        {MODES.map(([k, name, sub, Icon]) => (
          <button key={k} type="button" role="tab" aria-selected={m === k} className={"realm-sub" + (m === k ? " on" : "")} onClick={() => (location.hash = `#/writing?m=${k}`)}>
            <Icon size={18} />
            <span>
              <b>{name}</b>
              <small>{sub}</small>
            </span>
          </button>
        ))}
      </div>
      {m === "sentence" ? <SentenceMode words={words} /> : m === "email" ? <EmailMode /> : m === "essay" ? <EssayMode /> : m === "phrase" ? <ExpressionMode /> : <DialogueMode />}
    </div>
  );
}

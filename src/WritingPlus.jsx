// Hai dạng luyện viết dựa trên ngữ liệu có sẵn:
// - DialogueMode "Nhập vai hội thoại": hội thoại của Bài đọc và Part 3 Luyện nghe; người học viết lời của một vai.
// - ExpressionMode "Viết với cụm từ": đặt câu với cụm từ, mẫu câu email/thông báo, cấu trúc ngữ pháp trong đề.
// Cả hai dùng AI (Gemini) để chữa; không có AI vẫn luyện được (so với câu gốc / kiểm tra cục bộ).
import { loadListen as loadListenData, viLoader } from "./listen/source.js";
import { names, qRange } from "./test-label.js";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Volume2, Eye, EyeOff, ChevronLeft, ChevronRight, RefreshCw, Check, Languages, MessagesSquare, RotateCcw, Shuffle, Repeat2, BookOpenText, Headphones } from "lucide-react";
import { TOPIC_LIB } from "./topic-library.js";
import { TOPICS, topicMeta } from "./topics.js";
import { grammarData, fold, shuffle, phraseCore, stripHtml } from "./grammar-data.js";
import { countWords, passed } from "./writing-check.js";
import { result as logResult } from "./study-log.js";
import { say } from "./shared.jsx";
import { Editor, Feedback, TopicChips, useStore } from "./writing-ui.jsx";
import { useAiReview } from "./WritingAI.jsx";

// ghi nhật ký học đúng một lần cho mỗi lượt viết (dù kiểm tra cục bộ hay AI chữa trước)
const logged = new Set();
const logOnce = (key, ok, sub) => {
  if (logged.has(key)) return;
  logged.add(key);
  logResult("writing", ok, sub);
};

// ---------- gợi ý cụm từ / mẫu câu xuất hiện trong một câu ----------
let bank = null;
function expressionBank() {
  if (bank) return bank;
  const d = grammarData();
  const out = [];
  for (const x of d.phrases.all) {
    const core = phraseCore(x.en);
    if (core.split(/\s+/).length >= 2) out.push({ en: x.en, vi: x.vi, key: " " + fold(core).replace(/[^a-z0-9']+/g, " ").trim() + " " });
  }
  for (const x of d.patterns.all) {
    const head = String(x.en).split(/\.{3}|…|\[/)[0].trim();
    if (head.split(/\s+/).length >= 3) out.push({ en: x.en, vi: x.vi, key: " " + fold(head).replace(/[^a-z0-9']+/g, " ").trim() + " " });
  }
  return (bank = out.sort((a, b) => b.key.length - a.key.length));
}
function suggestFor(line, n = 3) {
  const t = " " + fold(line).replace(/[^a-z0-9']+/g, " ").trim() + " ";
  const out = [];
  for (const x of expressionBank()) {
    if (t.includes(x.key) && !out.some((o) => o.key.includes(x.key))) out.push(x);
    if (out.length >= n) break;
  }
  return out;
}

// ======================================================================
// Nhập vai hội thoại
// ======================================================================
const READ_DLG = Object.entries(TOPIC_LIB).flatMap(([topic, lib]) =>
  lib.dialogues.map((d, n) => ({ id: `r.${topic}.${n}`, src: "read", topic, title: d.title, lines: d.lines.map(([s, en, vi]) => ({ s, en, vi })) })),
);
let listenP = null;
const loadListen = () =>
  (listenP ??= loadListenData().then((data) =>
    data.flatMap((t) =>
      t.items
        .filter((it) => it.part === 3 && it.turns?.length >= 3)
        .map((it) => ({ id: `l.${it.id}`, src: "listen", topic: it.topic || "other", title: `${names.label(t.test)} · Câu ${qRange(it)}`, item: it, lines: it.turns.map((x) => ({ s: x.s, en: x.t, vi: "" })) })),
    ),
  ));
async function withVi(conv) {
  if (conv.src !== "listen") return conv;
  const f = viLoader(conv.item.id.slice(0, 3));
  if (!f) return conv;
  const v = (await f())?.[conv.item.id];
  return v?.turns ? { ...conv, lines: conv.lines.map((l, i) => ({ ...l, vi: v.turns[i] || "" })) } : conv;
}
// Part 3 ghi người nói là W/M/W1/M2 → tên hiển thị
const nameOf = (s) => {
  const m = /^([WM])(\d?)$/.exec(s);
  if (!m) return { vi: s, en: s };
  return { vi: (m[1] === "W" ? "Người nữ" : "Người nam") + (m[2] ? " " + m[2] : ""), en: (m[1] === "W" ? "Woman" : "Man") + (m[2] ? " " + m[2] : "") };
};
const VI_PREF = "ets-wr-dlg-vi";

export function DialogueMode() {
  const [store, update] = useStore();
  const [src, setSrc] = useState("read"),
    [topic, setTopic] = useState(""),
    [listen, setListen] = useState(null),
    [cid, setCid] = useState(READ_DLG[0]?.id),
    [conv, setConv] = useState(null),
    [role, setRole] = useState(null),
    [step, setStep] = useState(0),
    [drafts, setDrafts] = useState({}),
    [revealed, setRevealed] = useState({}),
    [self, setSelf] = useState({}),
    [showVi, setShowVi] = useState(() => localStorage.getItem(VI_PREF) !== "0"),
    [partnerVi, setPartnerVi] = useState(false);
  const chatEnd = useRef(null);

  useEffect(() => {
    if (src === "listen" && !listen) loadListen().then(setListen);
  }, [src, listen]);
  const list = src === "read" ? READ_DLG : listen || [];
  const counts = useMemo(() => list.reduce((c, x) => ((c[x.topic] = (c[x.topic] || 0) + 1), c), {}), [list]);
  const shown = topic ? list.filter((c) => c.topic === topic) : list;
  const base = list.find((c) => c.id === cid) || shown[0] || null;

  useEffect(() => {
    let live = true;
    setConv(null);
    if (base) withVi(base).then((c) => live && setConv(c));
    return () => (live = false);
  }, [base?.id]);
  const speakers = useMemo(() => (conv ? [...new Set(conv.lines.map((l) => l.s))] : []), [conv]);
  useEffect(() => {
    setRole(speakers[1] || speakers[0] || null);
  }, [conv?.id]);
  useEffect(() => {
    setStep(0);
    setDrafts({});
    setRevealed({});
    setSelf({});
  }, [conv?.id, role]);

  const mine = conv && role ? conv.lines.map((l, i) => (l.s === role ? i : -1)).filter((i) => i >= 0) : [];
  const finished = conv && step >= mine.length;
  const cur = finished ? -1 : mine[step];
  const line = conv?.lines[cur];
  const text = drafts[cur] || "";
  const sugg = useMemo(() => (line ? suggestFor(line.en) : []), [line?.en]);
  const who = (s) => (conv?.src === "listen" ? nameOf(s) : { vi: s, en: s });
  const turnKey = `dlg:${conv?.id}:${role}:${cur}`;

  const ai = useAiReview({
    id: turnKey,
    text,
    build: () => {
      const before = conv.lines.slice(0, cur).map((l) => `${who(l.s).en}: ${l.en}`);
      const next = conv.lines[cur + 1];
      return {
        kind: "dialogue",
        context: `${conv.src === "listen" ? "TOEIC Part 3 conversation" : "Workplace conversation"} (topic: ${topicMeta(conv.topic)?.name || conv.topic}).\n${before.length ? before.join("\n") : "(The learner opens the conversation.)"}${next ? `\n[After the learner's line, ${who(next.s).en} says: ${next.en}]` : ""}`,
        task: `Write the next line for ${who(role).en}.${line.vi ? ` Intended meaning (Vietnamese): "${line.vi}".` : ""} Reference line from the original: "${line.en}".${sugg.length ? ` Suggested expressions (optional): ${sugg.map((x) => x.en).join(" | ")}.` : ""}`,
        targets: [],
        alternatives: true,
      };
    },
    onResult: (res, ok) => {
      setRevealed((r) => ({ ...r, [cur]: true }));
      logOnce(turnKey, ok, "Nhập vai hội thoại");
    },
  });

  // chỉ cuộn theo khi đang viết dở (không kéo trang xuống lúc vừa mở hội thoại)
  useEffect(() => {
    if (step > 0 || revealed[cur]) chatEnd.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [step, revealed[cur]]);

  const next = () => {
    if (step + 1 >= mine.length) update((s) => ({ ...s, done: { ...s.done, ["dlg:" + conv.id]: { at: Date.now() } } }));
    setStep(step + 1);
  };
  const reveal = () => setRevealed((r) => ({ ...r, [cur]: true }));
  const judge = (ok) => {
    setSelf((s) => ({ ...s, [cur]: ok }));
    logOnce(turnKey, ok, "Nhập vai hội thoại");
  };
  const pickConv = (id) => setCid(id);
  const restart = () => (setStep(0), setDrafts({}), setRevealed({}), setSelf({}));

  const visible = conv ? conv.lines.slice(0, finished ? conv.lines.length : cur + 1) : [];
  return (
    <div className="wt-grid">
      <aside className="wt-side realm-card is-plain">
        <div className="wt-seg wd-src" role="tablist" aria-label="Nguồn hội thoại">
          <button type="button" role="tab" aria-selected={src === "read"} className={"wt-btn realm-sub" + (src === "read" ? " on" : "")} onClick={() => (setSrc("read"), setTopic(""), setCid(READ_DLG[0]?.id))}>
            <BookOpenText size={14} /> Bài đọc
          </button>
          <button type="button" role="tab" aria-selected={src === "listen"} className={"wt-btn realm-sub" + (src === "listen" ? " on" : "")} onClick={() => (setSrc("listen"), setTopic(""), setCid(null))}>
            <Headphones size={14} /> Part 3
          </button>
        </div>
        <TopicChips value={topic} onChange={(t) => (setTopic(t), setCid((t ? list.find((c) => c.topic === t) : list[0])?.id))} counts={counts} />
        <p className="wt-hint">
          Đã hoàn thành {list.filter((c) => store.done["dlg:" + c.id]).length}/{list.length} hội thoại
        </p>
        <ul className="wt-tasks">
          {src === "listen" && !listen && <li className="wt-hint">Đang tải hội thoại Part 3…</li>}
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" className={`realm-sub ${c.id === base?.id ? "on" : ""} ${store.done["dlg:" + c.id] ? "done" : ""}`} style={{ "--h": topicMeta(c.topic)?.hue }} onClick={() => pickConv(c.id)}>
                <i aria-hidden="true" />
                <span>{c.title}</span>
                {store.done["dlg:" + c.id] && <Check size={14} />}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="wt-main">
        {!conv ? (
          <p className="wt-empty realm-card">Đang tải hội thoại…</p>
        ) : (
          <>
            <div className="wt-prompt realm-card is-plain" style={{ "--h": topicMeta(conv.topic)?.hue }}>
              <small>
                {conv.src === "listen" ? "Hội thoại Part 3" : "Hội thoại"} · {topicMeta(conv.topic)?.name || "Chủ đề khác"}
              </small>
              <h3>{conv.title}</h3>
              <div className="wd-roles" role="radiogroup" aria-label="Chọn vai">
                <span>Bạn nhập vai:</span>
                {speakers.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={role === s} className={"wt-btn realm-sub" + (role === s ? " on" : "")} onClick={() => setRole(s)}>
                    {who(s).vi}
                  </button>
                ))}
              </div>
              <div className="wd-opts">
                <label>
                  <input
                    type="checkbox"
                    checked={showVi}
                    onChange={(e) => (setShowVi(e.target.checked), localStorage.setItem(VI_PREF, e.target.checked ? "1" : "0"))}
                  />{" "}
                  Gợi ý ý cần nói (tiếng Việt)
                </label>
                <label>
                  <input type="checkbox" checked={partnerVi} onChange={(e) => setPartnerVi(e.target.checked)} /> Dịch lời người kia
                </label>
              </div>
            </div>

            <ol className="wd-chat realm-card is-plain" aria-label="Hội thoại">
              {visible.map((l, i) => {
                const me = l.s === role;
                if (!me)
                  return (
                    <li key={i} className="wd-line them">
                      <span className="wd-who">{who(l.s).vi}</span>
                      <div className="wd-bubble realm-sub">
                        <p lang="en">
                          {l.en}{" "}
                          <button type="button" className="wd-spk" onClick={() => say(l.en)} aria-label="Nghe câu này">
                            <Volume2 size={13} />
                          </button>
                        </p>
                        {partnerVi && l.vi && <p className="wd-vi">{l.vi}</p>}
                      </div>
                    </li>
                  );
                if (i === cur)
                  return (
                    <li key={i} className="wd-line me now">
                      <span className="wd-who">Bạn · {who(l.s).vi}</span>
                      <div className="wd-bubble realm-sub">
                        {revealed[i] ? (
                          <p className="wd-orig" lang="en">
                            <small>Câu gốc</small> {l.en}{" "}
                            <button type="button" className="wd-spk" onClick={() => say(l.en)} aria-label="Nghe câu gốc">
                              <Volume2 size={13} />
                            </button>
                          </p>
                        ) : (
                          <p className="wd-turn">Đến lượt bạn…</p>
                        )}
                        {showVi && l.vi && (
                          <p className="wd-vi">
                            <Languages size={13} /> {l.vi}
                          </p>
                        )}
                        {sugg.length > 0 && (
                          <div className="wd-sugg">
                            <span>Thử dùng:</span>
                            {sugg.map((x) => (
                              <code key={x.key} title={x.vi} lang="en">
                                {x.en}
                              </code>
                            ))}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                return (
                  <li key={i} className="wd-line me">
                    <span className="wd-who">Bạn · {who(l.s).vi}</span>
                    <div className="wd-bubble realm-sub">
                      <p lang="en">{drafts[i]?.trim() || <em>(bỏ qua)</em>}</p>
                      <p className="wd-orig" lang="en">
                        <small>Câu gốc</small> {l.en}
                      </p>
                    </div>
                  </li>
                );
              })}
              <li ref={chatEnd} aria-hidden="true" className="wd-end" />
            </ol>

            {finished ? (
              <div className="wd-done realm-card is-plain">
                <MessagesSquare size={20} />
                <div>
                  <b>Xong hội thoại!</b>
                  <small>Thử đổi vai để viết lời của người kia, hoặc chọn hội thoại khác.</small>
                </div>
                <button type="button" className="btn ghost" onClick={restart}>
                  <RotateCcw size={14} /> Viết lại
                </button>
                {speakers.length > 1 && (
                  <button type="button" className="wr-primary" onClick={() => setRole(speakers[(speakers.indexOf(role) + 1) % speakers.length])}>
                    <Repeat2 size={14} /> Đổi vai
                  </button>
                )}
              </div>
            ) : (
              <>
                <Editor
                  key={turnKey}
                  value={text}
                  onChange={(v) => setDrafts((d) => ({ ...d, [cur]: v }))}
                  rows={3}
                  placeholder={`Viết lời của ${who(role).vi} bằng tiếng Anh…`}
                  onCheck={next}
                  checkLabel={step + 1 >= mine.length ? "Hoàn thành" : "Lượt tiếp"}
                  extra={
                    <>
                      {!revealed[cur] && (
                        <button type="button" className="btn ghost" onClick={reveal}>
                          <Eye size={14} /> Xem câu gốc
                        </button>
                      )}
                      {ai.button}
                    </>
                  }
                >
                  {revealed[cur] && !ai.entry && !ai.busy && text.trim() && self[cur] === undefined && (
                    <div className="wd-self realm-sub" role="group" aria-label="Tự đánh giá">
                      <span>So với câu gốc, bạn đã nói đúng ý chưa?</span>
                      <button type="button" className="wt-btn realm-sub" onClick={() => judge(true)}>
                        <Check size={14} /> Đúng ý
                      </button>
                      <button type="button" className="wt-btn realm-sub" onClick={() => judge(false)}>
                        Chưa đúng
                      </button>
                    </div>
                  )}
                </Editor>
                {ai.panel}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}

// ======================================================================
// Viết với cụm từ · mẫu câu · cấu trúc
// ======================================================================
const SOURCES = [
  ["phrases", "Cụm từ"],
  ["patterns", "Mẫu câu"],
  ["structures", "Cấu trúc"],
];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// cụm có xuất hiện trong câu không (từ đầu được đổi dạng: look → looking/looked; giữa các từ được chen tối đa 2 từ)
function hasPhrase(text, phrase) {
  const w = fold(phrase).replace(/[^a-z0-9' ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  if (!w.length) return true;
  const first = /^[a-z]{3,}$/.test(w[0]) ? esc(w[0].replace(/(e|y)$/, "")) + "[a-z]*" : esc(w[0]);
  const re = new RegExp("\\b" + [first, ...w.slice(1).map(esc)].join("(?:\\s+\\S+){0,2}?\\s+") + "\\b");
  return re.test(fold(text));
}
const chunksOf = (pattern) =>
  String(pattern)
    .split(/\.{3}|…|\[[^\]]*\]|\([^)]*\)/)
    .map((s) => s.replace(/[.,!?]+$/, "").trim())
    .filter((s) => s.split(/\s+/).length >= 2);
function overlap(a, b) {
  const A = new Set(fold(a).match(/[a-z0-9']+/g) || []),
    B = fold(b).match(/[a-z0-9']+/g) || [];
  if (!B.length) return 0;
  return B.filter((x) => A.has(x)).length / B.length;
}
function checkExpression(text, src, x) {
  const t = text.trim(),
    n = countWords(t),
    checks = [];
  if (src === "phrases") {
    const core = phraseCore(x.en);
    const ok = hasPhrase(t, core);
    checks.push({ status: ok ? "ok" : "bad", label: `Có dùng “${core}”`, detail: "Chưa thấy cụm này trong câu (động từ được đổi dạng)." });
  } else if (src === "patterns") {
    const ch = chunksOf(x.en);
    const ok = ch.every((c) => hasPhrase(t, c));
    checks.push({ status: ok ? "ok" : "bad", label: "Giữ đúng khung mẫu câu", detail: `Câu cần có: ${ch.map((c) => `“${c}”`).join(", ")}.` });
  } else {
    const sim = x.ex ? overlap(t, stripHtml(x.ex)) : 0;
    checks.push({ status: sim < 0.75 ? "ok" : "warn", label: "Câu của riêng bạn", detail: "Câu gần giống hệt ví dụ; hãy đổi tình huống, chủ ngữ hoặc nội dung." });
  }
  checks.push({ status: n >= 6 ? "ok" : n >= 4 ? "warn" : "bad", label: "Câu đủ ý", detail: "Nên viết câu hoàn chỉnh, khoảng 8–25 từ." });
  checks.push({ status: /^["“']?[A-Z0-9]/.test(t) && /[.!?]["”']?$/.test(t) ? "ok" : "warn", label: "Viết hoa đầu câu, có dấu câu ở cuối", detail: "Bắt đầu bằng chữ hoa và kết thúc bằng . ! hoặc ?" });
  return checks;
}
const TASK_TEXT = {
  phrases: "Viết MỘT câu tiếng Anh có dùng cụm này đúng cấu trúc và nghĩa.",
  patterns: "Viết MỘT câu hoàn chỉnh theo mẫu, tự điền phần “…” cho hợp tình huống.",
  structures: "Viết MỘT câu MỚI áp dụng cấu trúc này (đừng chép câu ví dụ).",
};
const usable = (src) => (x) => (src === "structures" ? x.en && x.ex : x.en);

export function ExpressionMode() {
  const data = useMemo(grammarData, []);
  const [src, setSrc] = useState("phrases"),
    [gid, setGid] = useState(() => data.phrases.groups[0]?.id),
    [seed, setSeed] = useState(0),
    [idx, setIdx] = useState(0),
    [text, setText] = useState({}),
    [res, setRes] = useState({}),
    [ex, setEx] = useState(false),
    [ctx, setCtx] = useState(0);
  const groups = data[src].groups;
  const g = groups.find((x) => x.id === gid) || groups[0];
  const round = useMemo(() => (g ? shuffle(g.items.filter(usable(src))).slice(0, 5) : []), [g, src, seed]);
  useEffect(() => (setIdx(0), setText({}), setRes({})), [round]);
  useEffect(() => setEx(src === "structures"), [src, idx, round]);
  const x = round[idx];
  const key = x ? `${src}:${x.k}` : "";
  const topic = TOPICS[((x?.k || 0) + ctx) % TOPICS.length];
  const value = text[key] || "";

  const ai = useAiReview({
    id: "expr:" + key + ":" + seed,
    text: value,
    build: () => ({
      kind: "expression",
      context: [
        `Source: ${src === "phrases" ? "collocation/phrase" : src === "patterns" ? "email/notice sentence pattern" : "grammar structure tested in TOEIC Part 5/6"} from real TOEIC tests.`,
        `Target: ${stripHtml(x.en)}${x.vi ? ` — ${x.vi}` : ""}`,
        x.use ? `Situation: ${x.use}` : "",
        x.ex ? `Example from the test: ${stripHtml(x.ex)}` : "",
        `Suggested context (optional): ${topic?.name}`,
      ]
        .filter(Boolean)
        .join("\n"),
      task: src === "structures" ? "Write ONE new sentence that applies the target structure correctly (do not copy the example)." : src === "patterns" ? "Write ONE complete sentence based on the pattern, filling the blank part naturally." : "Write ONE sentence that uses the target expression correctly.",
      targets: [src === "phrases" ? phraseCore(x.en) || x.en : stripHtml(x.en)],
      alternatives: false,
    }),
    onResult: (r, ok) => logOnce("expr:" + key + ":" + seed, ok, "Viết với cụm từ"),
  });
  if (!g) return <p className="wt-empty realm-card">Bộ nội dung này chưa có cụm từ, mẫu câu hay cấu trúc.</p>;
  const check = () => {
    const c = checkExpression(value, src, x);
    setRes((r) => ({ ...r, [key]: c }));
    logOnce("expr:" + key + ":" + seed, passed(c), "Viết với cụm từ");
  };
  const done = round.filter((it) => res[`${src}:${it.k}`] && passed(res[`${src}:${it.k}`])).length;
  return (
    <div className="wt-grid">
      <aside className="wt-side realm-card is-plain">
        <div className="wt-seg wx-src" role="tablist" aria-label="Loại ngữ liệu">
          {SOURCES.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={src === k} className={"wt-btn realm-sub" + (src === k ? " on" : "")} onClick={() => (setSrc(k), setGid(data[k].groups[0]?.id))}>
              {l}
            </button>
          ))}
        </div>
        <ul className="wt-tasks">
          {groups.map((x) => (
            <li key={x.id}>
              <button type="button" className={"realm-sub" + (x.id === g.id ? " on" : "")} onClick={() => setGid(x.id)}>
                <span>{x.label}</span>
                <small>{x.items.filter(usable(src)).length}</small>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="wt-main">
        <div className="wt-dots realm-card is-plain" role="tablist" aria-label="Các câu trong bộ">
          {round.map((it, i) => {
            const r = res[`${src}:${it.k}`];
            return (
              <button key={it.k} type="button" role="tab" aria-selected={i === idx} className={`realm-sub ${i === idx ? "on" : ""} ${r ? (passed(r) ? "is-ok" : "is-no") : ""}`} onClick={() => setIdx(i)}>
                {i + 1}
              </button>
            );
          })}
          <span className="wt-hint wx-score">
            Đạt {done}/{round.length}
          </span>
          <button type="button" className="wt-btn realm-sub" onClick={() => setSeed((s) => s + 1)} title="Lấy 5 mục khác trong nhóm">
            <RefreshCw size={14} /> Bộ mới
          </button>
        </div>
        {x && (
          <>
            <div className="wt-prompt realm-card is-plain">
              <small>
                {SOURCES.find((s) => s[0] === src)[1]} · {g.label}
              </small>
              <h3 className="wx-target" lang="en">
                {stripHtml(x.en)}
              </h3>
              {x.vi && <p className="wx-vi">{x.vi}</p>}
              {x.use && <p className="wx-use">Tình huống: {x.use}</p>}
              <p className="wx-task">{TASK_TEXT[src]}</p>
              <div className="wx-ctx">
                <span>
                  Gợi ý bối cảnh: <b>{topic?.name}</b>
                </span>
                <button type="button" className="wa-mini realm-sub" onClick={() => setCtx((c) => c + 1)} aria-label="Đổi bối cảnh gợi ý">
                  <Shuffle size={13} />
                </button>
                {x.ex && (
                  <button type="button" className="wt-btn realm-sub" onClick={() => setEx(!ex)}>
                    {ex ? <EyeOff size={13} /> : <Eye size={13} />} {ex ? "Ẩn ví dụ" : "Xem ví dụ trong đề"}
                  </button>
                )}
              </div>
              {ex && x.ex && (
                <p className="wx-ex realm-sub" lang="en">
                  {stripHtml(x.ex)}{" "}
                  <button type="button" className="wd-spk" onClick={() => say(stripHtml(x.ex))} aria-label="Nghe ví dụ">
                    <Volume2 size={13} />
                  </button>
                </p>
              )}
            </div>
            <Editor key={key} value={value} onChange={(v) => setText((t) => ({ ...t, [key]: v }))} rows={3} placeholder="Viết câu của bạn tại đây…" onCheck={check} extra={ai.button}>
              {res[key] && <Feedback checks={res[key]} note="Máy chỉ kiểm tra cụm/khung câu, độ dài và dấu câu. Bấm “Chữa bằng AI” để biết câu đã đúng ngữ pháp và tự nhiên chưa." />}
            </Editor>
            {ai.panel}
            <div className="wt-nav realm-card is-plain">
              <button type="button" className="btn ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                <ChevronLeft size={15} /> Câu trước
              </button>
              <button type="button" className="wr-primary" disabled={idx === round.length - 1} onClick={() => setIdx(idx + 1)}>
                Câu tiếp <ChevronRight size={15} />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

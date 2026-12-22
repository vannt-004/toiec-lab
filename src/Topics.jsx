import React, { useMemo, useState } from "react";
import {
  Users,
  Briefcase,
  Landmark,
  Megaphone,
  Factory,
  Plane,
  UtensilsCrossed,
  Building2,
  Cpu,
  HeartPulse,
  Scale,
  Newspaper,
  Shapes,
  ChevronLeft,
  ChevronRight,
  Layers,
  Target,
  Search,
  Eye,
  EyeOff,
  Languages,
  Volume2,
  BookOpenText,
  MessageSquareText,
  ListChecks,
} from "lucide-react";
import { status } from "./model.js";
import { Title, say } from "./shared.jsx";
import { shuffled } from "./Quiz.jsx";
import { TOPICS, OTHER, groupByTopic, topicMeta, buildIndex, segment } from "./topics.js";
import { TOPIC_LIB, libLines } from "./topic-library.js";
import { Illust } from "./Illust.jsx";

export const ICONS = { Users, Briefcase, Landmark, Megaphone, Factory, Plane, UtensilsCrossed, Building2, Cpu, HeartPulse, Scale, Newspaper, Shapes };
const PAGE = 60;
const nf = (n) => n.toLocaleString("vi-VN");

function stats(list, state) {
  const c = { new: 0, review: 0, known: 0 };
  list.forEach((w) => c[status(state.srs?.[w.id])]++);
  return c;
}

// Một đoạn văn bản có từ vựng được tô sáng. Từ thuộc chủ đề nổi bật hơn từ vựng chung.
function Marked({ text, idx, own, hide, revealed, reveal, pick }) {
  return segment(text, idx).map((p, i) => {
    if (typeof p === "string") return <React.Fragment key={i}>{p}</React.Fragment>;
    const mine = own.has(p.word.id);
    const hidden = hide && mine && !revealed.has(p.word.id);
    return (
      <button
        key={i}
        type="button"
        className={`tp-hit ${mine ? "mine" : "other"} ${hidden ? "hidden" : ""}`}
        onClick={() => (hidden ? reveal(p.word.id) : pick(p.word))}
        title={hidden ? "Chạm để hiện từ" : p.word.vi}
      >
        {hidden ? "_".repeat(Math.max(4, Math.min(12, p.text.length))) : p.text}
      </button>
    );
  });
}

export function TextTab({ topic, texts, idx, own, open, kind }) {
  const [vi, V] = useState(false),
    [hide, H] = useState(false),
    [revealed, R] = useState(() => new Set()),
    [picked, K] = useState(null);
  const [n, N] = useState(0);
  const list = texts[kind === "passage" ? "passages" : "dialogues"];
  const item = list[Math.min(n, list.length - 1)];
  const reveal = (id) => R((s) => new Set(s).add(id));
  const props = { idx, own, hide, revealed, reveal, pick: K };
  const mineCount = useMemo(() => {
    const s = new Set();
    const lines = kind === "passage" ? item.en : item.lines.map((l) => l[1]);
    lines.forEach((t) => segment(t, idx).forEach((p) => p.word && p.group.forEach((g) => own.has(g.id) && s.add(g.id))));
    return s.size;
  }, [item, kind, idx, own]);
  const pick = (i) => (N(i), R(new Set()), K(null));
  return (
    <section className="tp-reader" style={{ "--h": topic.hue }}>
      {list.length > 1 && (
        <div className="tp-pick" role="tablist" aria-label="Chọn bài">
          {list.map((x, i) => (
            <button key={i} role="tab" aria-selected={i === n} className={i === n ? "on" : ""} onClick={() => pick(i)} title={x.title}>
              {i + 1}
            </button>
          ))}
          <span>
            Bài {n + 1}/{list.length}
          </span>
        </div>
      )}
      <div className="tp-reader-bar">
        <span>
          <b>{mineCount}</b> từ của chủ đề xuất hiện trong bài
        </span>
        <button className={vi ? "on" : ""} aria-pressed={vi} onClick={() => V(!vi)}>
          <Languages size={15} /> Dịch tiếng Việt
        </button>
        <button
          className={hide ? "on" : ""}
          aria-pressed={hide}
          onClick={() => (H(!hide), R(new Set()))}
          title="Che từ vựng của chủ đề, đoán nghĩa theo ngữ cảnh rồi chạm để xem"
        >
          {hide ? <EyeOff size={15} /> : <Eye size={15} />} Tự kiểm tra
        </button>
      </div>
      <article className="tp-doc">
        <header>
          <small>{kind === "passage" ? item.kind : "Hội thoại"}</small>
          <h3>{item.title}</h3>
        </header>
        {kind === "passage" ? (
          item.en.map((p, i) => (
            <div key={i} className="tp-para">
              <p lang="en">
                <Marked text={p} {...props} />
              </p>
              {vi && <p className="tp-vi">{item.vi[i]}</p>}
            </div>
          ))
        ) : (
          <ul className="tp-chat">
            {item.lines.map(([who, en, viText], i) => (
              <li key={i} className={i % 2 ? "right" : ""}>
                <b>{who}</b>
                <div>
                  <p lang="en">
                    <Marked text={en} {...props} />
                  </p>
                  {vi && <p className="tp-vi">{viText}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>
      <aside className={`tp-peek ${picked ? "open" : ""}`} aria-live="polite">
        {picked ? (
          <>
            <div>
              <b>{picked.w}</b> <em>{picked.pos}</em>
              <button className="icon-button" aria-label="Phát âm" onClick={() => say(picked.w)}>
                <Volume2 size={16} />
              </button>
              <p>{picked.vi}</p>
              {picked.ex && <small>“{picked.ex}”</small>}
            </div>
            <button className="tp-link" onClick={() => open(picked)}>
              Chi tiết
            </button>
          </>
        ) : (
          <span>Chạm vào từ được tô sáng để xem nghĩa. Màu đậm là từ của chủ đề này, gạch chấm là từ vựng khác trong bộ đề.</span>
        )}
      </aside>
    </section>
  );
}

// Khối chủ đề trong màn Từ vựng: tiến độ, nút học/kiểm tra, và các bài đọc + hội thoại dùng từ của chủ đề.
export function TopicPanel({ tkey, words, list, state, start, open }) {
  const topic = topicMeta(tkey);
  const texts = TOPIC_LIB[tkey];
  const [kind, K] = useState("passage");
  const idx = useMemo(() => buildIndex(words), [words]);
  const own = useMemo(() => new Set(list.map((w) => w.id)), [list]);
  const covered = useMemo(() => {
    const s = new Set();
    if (texts) libLines(texts).forEach((t) => segment(t, idx).forEach((p) => p.word && own.has(p.word.id) && s.add(p.word.id)));
    return s;
  }, [texts, idx, own]);
  const c = stats(list, state);
  const Icon = ICONS[topic.icon] || Shapes;
  const todo = list.filter((w) => status(state.srs?.[w.id]) !== "known");
  return (
    <section className="tp-detail tp-inline" style={{ "--h": topic.hue }}>
      <header className="tp-hero">
        <span className="tp-icon big">
          <Icon size={30} />
        </span>
        <div>
          <h2>{topic.name}</h2>
          <p>{topic.desc}</p>
          <div className="tp-progress">
            <div className="tp-bar">
              <i style={{ width: `${list.length ? (c.known / list.length) * 100 : 0}%` }} />
            </div>
            <span>
              {c.known}/{list.length} đã thuộc · {c.review} đang ôn · {c.new} chưa học
            </span>
            {texts && (
              <span className="tp-cover">
                <BookOpenText size={12} /> {covered.size}/{list.length}
              </span>
            )}
          </div>
        </div>
        <div className="tp-actions">
          <button className="primary" disabled={!todo.length} onClick={() => start("flash", todo.slice(0, 20))}>
            <Layers size={16} /> Học {Math.min(20, todo.length)} thẻ
          </button>
          <button
            className="ghost"
            disabled={list.length < 4}
            onClick={() => start("quiz", Object.assign(shuffled(list).slice(0, 15), { mode: "en" }))}
          >
            <Target size={16} /> Kiểm tra nhanh
          </button>
        </div>
      </header>
      {texts ? (
        <a className="tp-readlink" href={`#/reading?t=${tkey}`}>
          <span className="tp-readthumbs">
            {[...texts.passages.slice(0, 2), ...texts.dialogues.slice(0, 1)].map((x, i) => (
              <Illust key={i} title={x.title} topic={tkey} hue={topic.hue} kind={i === 2 ? "dialogue" : "passage"} />
            ))}
          </span>
          <span className="tp-readtxt">
            <b>
              <BookOpenText size={15} /> Bài đọc
            </b>
            <small>
              {texts.passages.length} <BookOpenText size={12} /> · {texts.dialogues.length} <MessageSquareText size={12} />
            </small>
          </span>
          <ChevronRight size={18} />
        </a>
      ) : null}
    </section>
  );
}

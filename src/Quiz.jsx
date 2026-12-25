import React, { useState, useRef, useEffect } from "react";
import { play, celebrate } from "./sound.js";
import {
  ArrowRight,
  CheckCircle2,
  Target,
  ArrowLeftRight,
  Languages,
  TextCursorInput,
  Clock3,
  Zap,
  Trophy,
  RotateCcw,
  BookOpenText,
  Trash2,
} from "lucide-react";
import { maskExample } from "./model.js";
import { sentenceIndex } from "./sentences.js";
import { stem } from "./exposure.js";
import { wordsInSentence } from "./watch.js";
import { trashWords } from "./trash.js";
import { useKeys, Title, Filters, filterWords, Example, Pronounce } from "./shared.jsx";
export const modes = [
  ["en", "Anh → Việt", "Nhận diện nghĩa của từ", Languages],
  ["vi", "Việt → Anh", "Chủ động gọi tên từ vựng", ArrowLeftRight],
  ["cloze", "Ngữ cảnh Part 5", "Điền từ vào câu ví dụ", TextCursorInput],
  ["sent", "Câu thật trong đề", "Điền từ vào câu lấy từ Part 5, 6, 7", BookOpenText],
];
// Từ có làm được dạng câu hỏi này không (cloze cần câu ví dụ, sent cần câu thật trong đề).
export const fitsMode = (w, m) => (m === "sent" ? sentenceIndex().has(w) : m !== "cloze" || !!maskExample(w));
export const fitsAny = (w, list) => list.some((m) => fitsMode(w, m));
// Bật/tắt một dạng trong danh sách chọn nhiều, luôn giữ ít nhất một dạng.
export const toggleMode = (list, id) =>
  list.includes(id) ? (list.length > 1 ? list.filter((x) => x !== id) : list) : modes.map((m) => m[0]).filter((x) => x === id || list.includes(x));
export function QuizSetup({ words, start }) {
  const [filter, F] = useState({}),
    [sel, M] = useState(["en"]),
    [count, N] = useState(10);
  const pool = filterWords(words, filter),
    eligible = pool.filter((w) => fitsAny(w, sel));
  const go = () =>
    eligible.length &&
    start(
      "quiz",
      Object.assign(
        shuffled(eligible).slice(0, Math.max(1, Math.min(50, +count || 10))),
        { modes: sel },
      ),
    );
  useKeys((e) => {
    const n = ["1", "2", "3", "4"].indexOf(e.key);
    if (n >= 0) return M((l) => toggleMode(l, modes[n][0])), true;
    if (e.key === "Enter") return go(), true;
    return false;
  });
  return (
    <>
      <Title title="Kiểm tra từ">
        Thử thách trí nhớ. Khám phá điều bạn đã thực sự nắm vững.
      </Title>
      <section className="quiz-welcome">
        <span className="arena-symbol">
          <Target size={32} />
        </span>
        <div>
          <span className="section-kicker">
            A LITTLE CHALLENGE. A BIG CONFIDENCE BOOST.
          </span>
          <h2>Bạn đã sẵn sàng thử sức?</h2>
          <p>
            Mỗi câu hỏi là một cơ hội củng cố trí nhớ. Sai cũng là một bước học.
          </p>
        </div>
        <span className="arena-time">
          <Clock3 size={16} /> ~5 phút
        </span>
      </section>
      <div className="quiz-mode-grid">
        {modes.map(([id, title, desc, Icon]) => (
          <button
            key={id}
            aria-pressed={sel.includes(id)}
            className={`quiz-mode ${sel.includes(id) ? "active" : ""}`}
            onClick={() => M((l) => toggleMode(l, id))}
          >
            <span className="stat-icon">
              <Icon size={22} />
            </span>
            <b>{title}</b>
            <kbd>{modes.findIndex((m) => m[0] === id) + 1}</kbd>
            <p>{desc}</p>
            <span className="mode-check">
              {sel.includes(id) && <CheckCircle2 size={18} />}
            </span>
          </button>
        ))}
      </div>
      <section className="panel">
        <h3>Chọn bộ thử thách</h3>
        <Filters filter={filter} setFilter={F} extra={false} />
        <div className="quiz-setup-footer">
          <label>
            Số câu hỏi
            <input
              type="number"
              min="1"
              max="50"
              value={count}
              onChange={(e) => N(e.target.value)}
            />
          </label>
          <span>{eligible.length.toLocaleString("vi-VN")} từ phù hợp</span>
          <button
            className="primary"
            disabled={!eligible.length}
            onClick={() =>
              start(
                "quiz",
                Object.assign(
                  shuffled(eligible).slice(
                    0,
                    Math.max(1, Math.min(50, +count || 10)),
                  ),
                  { modes: sel },
                ),
              )
            }
          >
            Bắt đầu kiểm tra <kbd>Enter</kbd> <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </>
  );
}
export const shuffled = (a) =>
  [...a]
    .map((v) => ({ v, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map((x) => x.v);
export function QuizArena({ words, pool, record, flag }) {
  const sel = words.modes || [words.mode || "en"];
  const [qs] = useState(() =>
    words
      .map((w) => {
        const can = sel.filter((m) => fitsMode(w, m));
        const mode = can[Math.floor(Math.random() * can.length)] || "en";
        if (mode === "sent") {
          const found = sentenceIndex().find(w, 8);
          if (!found.length) return { w, mode, options: [] };
          const sentence = found[Math.floor(Math.random() * found.length)];
          const base = stem(w.w.toLowerCase().split(/\s+/)[0]);
          const posKey = (x) => (x.pos || "").split(/[\/,]/)[0].trim();
          const others = shuffled(pool).filter(
            (x) => x.w !== w.w && stem(x.w.toLowerCase().split(/\s+/)[0]) !== base,
          );
          // Ưu tiên từ cùng từ loại để đáp án nhiễu hợp lý, không lộ đáp án qua ngữ pháp.
          const same = others.filter((x) => posKey(x) && posKey(x) === posKey(w));
          const distract = [
            ...new Map(
              [...same, ...others].map((x) => [x.w.toLowerCase(), x]),
            ).values(),
          ].slice(0, 3);
          return { w, mode, sentence, options: shuffled([w, ...distract]) };
        }
        const unique = [
          ...new Map(
            shuffled(pool)
              .filter((x) => x.w !== w.w && x.vi !== w.vi)
              .map((x) => [mode === "en" ? x.vi : x.w, x]),
          ).values(),
        ];
        return { w, mode, options: shuffled([w, ...unique.slice(0, 3)]) };
      })
      .filter((q) => q.options.length === 4),
  );
  const [i, I] = useState(0),
    [cur, Cur] = useState(0),
    [picked, P] = useState(null),
    [score, S] = useState(0),
    [wrong, W] = useState([]),
    [flagged, setFlagged] = useState({}),
    [dumped, setDumped] = useState(() => new Set()),
    [allFlagged, setAllFlagged] = useState(() => new Map());
  const locked = useRef(false),
    q = qs[i],
    mode = q?.mode || "en";
  const next = () => {
    I(i + 1);
    P(null);
    Cur(0);
    locked.current = false;
  };
  // Bàn phím: ↑/↓ (hoặc ←/→) di chuyển, Enter chọn; 1–4 hoặc A–D chọn nhanh; sau khi chọn Enter/Space = câu tiếp.
  useKeys((e) => {
    if (!q) return false;
    if (picked !== null) {
      if (["Enter", " ", "ArrowRight", "ArrowDown"].includes(e.key)) return next(), true;
      return false;
    }
    const n = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
    if (e.key.length === 1 && n >= 0) return answer(q.options[n]), true;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") return Cur((c) => (c + 1) % 4), true;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") return Cur((c) => (c + 3) % 4), true;
    if (e.key === "Enter" || e.key === " ") return answer(q.options[cur]), true;
    return false;
  });
  // hết câu → âm hoàn thành theo tỉ lệ đúng
  useEffect(() => {
    if (!q && qs.length) celebrate(score / qs.length);
  }, [!q]);
  if (!q)
    return (
      <section className="ses-end realm-card">
        <span className="ses-cup">
          <Trophy size={32} />
        </span>
        <span className="ses-kicker">CHALLENGE COMPLETE</span>
        <h1>
          {qs.length
            ? "Mỗi lần thử, bạn lại tiến xa hơn."
            : "Chưa đủ dữ liệu cho thử thách này"}
        </h1>
        {qs.length ? (
          <>
            <div className="ses-stats">
              <div className="realm-sub">
                <Target />
                <b>
                  {score}/{qs.length}
                </b>
                <span>Câu trả lời đúng</span>
              </div>
              <div className="realm-sub">
                <CheckCircle2 />
                <b>{Math.round((score / qs.length) * 100)}%</b>
                <span>Độ chính xác</span>
              </div>
              <div className="realm-sub">
                <Zap />
                <b>+{score * 10 + (qs.length - score) * 5}</b>
                <span>XP nhận được</span>
              </div>
            </div>
            {wrong.length ? (
              <>
                <p>{wrong.length} từ đã được chuyển vào Cần ôn tập:</p>
                <div className="ses-chips">
                  {wrong.map((w, j) => (
                    <span key={j}>
                      {w.w} · {w.vi}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p>Toàn bộ câu trả lời đều chính xác. Giữ vững nhịp học nhé!</p>
            )}
            {allFlagged.size > 0 && (
              <div className="realm-sub is-warn qz-warn">
                <b>
                  ⚠ {allFlagged.size} từ trong các câu sai bị cảnh báo chưa
                  thuộc (xem ở Bộ sưu tập từ vựng):
                </b>
                <div className="ses-chips">
                  {[...allFlagged.values()].map((x) => (
                    <span key={x.id}>{x.w}</span>
                  ))}
                </div>
              </div>
            )}
            <a className="btn ghost" href="#/flash">
              <RotateCcw size={16} /> Ôn lại bằng Flashcard
            </a>
          </>
        ) : (
          <p>
            Cần ít nhất bốn đáp án khác nhau và ví dụ có chứa từ khóa cho chế độ
            điền từ.
          </p>
        )}
      </section>
    );
  const answer = (o) => {
    if (locked.current) return;
    locked.current = true;
    P(o.id);
    play(o.id === q.w.id ? "correct" : "wrong");
    if (o.id === q.w.id) S(score + 1);
    else {
      W([...wrong, q.w]);
      // Sai ở câu có ngữ cảnh: mọi từ vựng trong câu đó bị cảnh báo "chưa thuộc".
      const text = q.sentence
        ? q.sentence.before + q.sentence.match + q.sentence.after
        : mode === "cloze"
          ? q.w.ex
          : "";
      if (text && flag) {
        const hit = wordsInSentence(text, pool);
        if (!hit.some((x) => x.id === q.w.id)) hit.push(q.w);
        flag(hit, text);
        setFlagged((f) => ({ ...f, [q.w.id]: hit }));
        setAllFlagged((f) => new Map([...f, ...hit.map((x) => [x.id, x])]));
      }
    }
    record(q.w, o.id === q.w.id ? 1 : 0, "quiz");
  };
  return (
    <div className="ses qz">
      <div className="ses-bar">
        <span>
          <Target size={18} /> QUIZ ARENA
        </span>
        <span className="ses-prog">
          <span className="realm-bar">
            <i style={{ width: `${(i / qs.length) * 100}%` }} />
          </span>
          <span>
            <b>{i + 1}</b> / {qs.length}
          </span>
        </span>
        <span className="qz-score">
          <CheckCircle2 size={16} />
          {score} đúng
        </span>
      </div>
      <section className="realm-card is-plain qz-card">
        <span className="qz-label">
          {mode === "cloze" || mode === "sent"
            ? "CHỌN TỪ PHÙ HỢP NHẤT VỚI NGỮ CẢNH"
            : mode === "vi"
              ? "TỪ NÀO CÓ NGHĨA SAU ĐÂY?"
              : "CHỌN NGHĨA ĐÚNG CỦA TỪ"}
        </span>
        {mode === "sent" ? (
          <p className="example sent-question">
            {q.sentence.before}
            <b className="blank-word">
              {picked !== null ? q.sentence.match : "_____"}
            </b>
            {q.sentence.after}
            <small className="sent-src">{q.sentence.src}</small>
          </p>
        ) : mode === "cloze" ? (
          <Example word={q.w} blank />
        ) : (
          <h2>
            {mode === "vi" ? q.w.vi : q.w.w}
            {mode === "en" && <Pronounce word={q.w.w} />}
          </h2>
        )}
        <p className="kb-hint">
          <kbd>↑</kbd><kbd>↓</kbd> di chuyển · <kbd>Enter</kbd> chọn · <kbd>1</kbd>–<kbd>4</kbd> chọn nhanh
        </p>
        <div className="qz-opts">
          {q.options.map((o, k) => (
            <button
              key={o.id}
              disabled={picked !== null}
              className={
                "realm-sub" +
                (picked !== null
                  ? o.id === q.w.id
                    ? " is-ok"
                    : o.id === picked
                      ? " is-no"
                      : ""
                  : k === cur
                    ? " cur"
                    : "")
              }
              onClick={() => answer(o)}
            >
              <span>{"ABCD"[k]}</span>
              {mode === "en" ? o.vi : o.w}
              {picked !== null && o.id === q.w.id && <CheckCircle2 size={18} />}
            </button>
          ))}
        </div>
        {picked !== null && (
          <div
            aria-live="polite"
            className={`realm-sub qz-fb ${picked === q.w.id ? "is-ok" : "is-no"}`}
          >
            <b>
              {picked === q.w.id
                ? "Chính xác! Bạn đang làm rất tốt."
                : "Thêm một cơ hội để ghi nhớ."}
            </b>
            {picked !== q.w.id && (
              <p>
                Từ này đã được thêm vào Cần ôn tập. Hãy nhìn lại nghĩa của bốn
                đáp án:
              </p>
            )}
            {picked !== q.w.id && flagged[q.w.id]?.length > 0 && (
              <div className="realm-sub is-warn qz-warn" role="status">
                <b>⚠ Cảnh báo chưa thuộc — các từ trong câu này:</b>
                <div className="ses-chips">
                  {flagged[q.w.id].map((x) => (
                    <span key={x.id}>
                      {x.w} · {x.vi}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="qz-why">
              {q.options.map((o) => (
                <p key={o.id}>
                  <strong>{o.w}</strong> <span>({o.pos})</span> — {o.vi}
                </p>
              ))}
            </div>
            <button
              type="button"
              className="ses-danger"
              disabled={dumped.has(q.w.id)}
              onClick={() => {
                trashWords([q.w]);
                setDumped((s) => new Set(s).add(q.w.id));
              }}
            >
              <Trash2 size={13} /> {dumped.has(q.w.id) ? "Đã chuyển vào thùng rác" : "Không ôn từ “" + q.w.w + "” nữa"}
            </button>
            <button
              className="btn"
              onClick={next}
            >
              {i + 1 === qs.length ? "Xem kết quả" : "Câu tiếp theo"} <kbd>Enter</kbd>
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
export const Quiz = QuizArena;

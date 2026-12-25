import React, { useState } from "react";
import {
  ArrowRight,
  RotateCcw,
  Sparkles,
  Target,
  Languages,
  ArrowLeftRight,
  TextCursorInput,
  BookOpenText,
  Layers,
  CheckCircle2,
  Puzzle,
  ListFilter,
} from "lucide-react";
import { pickMatchWords } from "./MatchGame.jsx";
import { isDue } from "./model.js";
import { shuffled, fitsAny, toggleMode } from "./Quiz.jsx";
import { Title, Filters, filterWords, useKeys } from "./shared.jsx";
import "./study.css";

const QUIZ_MODES = [
  ["en", "Anh → Việt", "Nhận diện nghĩa của từ", Languages],
  ["vi", "Việt → Anh", "Chủ động gọi tên từ vựng", ArrowLeftRight],
  ["cloze", "Ngữ cảnh Part 5", "Điền từ vào câu ví dụ", TextCursorInput],
  ["sent", "Câu thật trong đề", "Điền từ vào câu lấy từ Part 5, 6, 7", BookOpenText],
];
const nf = (n) => n.toLocaleString("vi-VN");

// Một màn duy nhất cho học thẻ ghi nhớ và kiểm tra từ: dùng chung bộ lọc, mỗi cách học là một lựa chọn.
export function Study({ words, state, start }) {
  const [filter, F] = useState({}),
    [count, C] = useState(20),
    [sel, M] = useState(["en"]);
  const n = Math.max(1, Math.min(100, +count || 20));
  const pool = filterWords(words, filter),
    due = pool.filter((w) => isDue(w, state)),
    fresh = pool.filter((w) => !state.srs[w.id]),
    eligible = pool.filter((w) => fitsAny(w, sel));
  const goQuiz = () =>
    eligible.length &&
    start("quiz", Object.assign(shuffled(eligible).slice(0, Math.min(50, n)), { modes: sel }));
  const flash = [
    [fresh.length, () => start("flash", fresh.slice(0, n))],
    [due.length, () => start("review", due.slice(0, 100))],
    [pool.length, () => start("flash", pool.slice(0, 20))],
  ];
  useKeys((e) => {
    const k = ["1", "2", "3"].indexOf(e.key);
    if (k >= 0 && flash[k][0]) return flash[k][1](), true;
    return false;
  });
  return (
    <div className="rp st">
      <Title title="Ôn tập">
        Học bằng thẻ ghi nhớ, rồi tự kiểm tra ngay — cùng một bộ lọc cho cả hai.
      </Title>
      <section className="realm-card st-card">
        <h2>
          <ListFilter size={21} /> Chọn bộ từ
        </h2>
        <Filters filter={filter} setFilter={F} extra={false} />
        <div className="st-size">
          <span>Số từ / câu mỗi phiên</span>
          {[10, 20, 30].map((v) => (
            <button key={v} className={"realm-sub" + (+count === v ? " on" : "")} aria-pressed={+count === v} onClick={() => C(v)}>
              {v}
            </button>
          ))}
          <input aria-label="Số lượng tùy chọn" type="number" min="1" max="100" value={count} onChange={(e) => C(e.target.value)} />
          <span>{nf(pool.length)} từ phù hợp</span>
        </div>
      </section>
      <section className="realm-card st-card">
        <h2>
          <Layers size={21} /> Thẻ ghi nhớ
        </h2>
        <div className="st-ways">
          <div className="realm-sub st-way">
            <span className="st-ico"><Sparkles size={20} /></span>
            <b>Khám phá từ mới</b>
            <p>{nf(fresh.length)} từ đang chờ bạn</p>
            <button className="btn" disabled={!fresh.length} onClick={flash[0][1]}>
              Bắt đầu học <kbd>1</kbd> <ArrowRight size={16} />
            </button>
          </div>
          <div className="realm-sub st-way">
            <span className="st-ico"><RotateCcw size={20} /></span>
            <b>Đến lúc ôn tập</b>
            <p>{nf(due.length)} từ cần củng cố hôm nay</p>
            <button className="btn ghost" disabled={!due.length} onClick={flash[1][1]}>
              Ôn tập ngay <kbd>2</kbd> <ArrowRight size={16} />
            </button>
          </div>
          <div className="realm-sub st-way">
            <span className="st-ico"><Target size={20} /></span>
            <b>Luyện thêm một chút</b>
            <p>Chủ động nhớ lại các từ quen thuộc</p>
            <button className="btn ghost" disabled={!pool.length} onClick={flash[2][1]}>
              Luyện 20 từ <kbd>3</kbd> <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>
      <section className="realm-card st-card st-match">
        <span className="st-ico">
          <Puzzle size={22} />
        </span>
        <div>
          <h2>Ghép đôi</h2>
          <small>
            {Math.min(18, pool.length)} từ · {nf(due.length)} đến hạn
          </small>
        </div>
        <button className="btn" disabled={pool.length < 2} onClick={() => start("match", pickMatchWords(pool, state))}>
          <Puzzle size={16} /> Chơi
        </button>
      </section>
      <section className="realm-card st-card">
        <h2>
          <Target size={21} /> Kiểm tra từ
        </h2>
        <div className="st-modes">
          {QUIZ_MODES.map(([id, title, desc, Icon]) => (
            <button key={id} aria-pressed={sel.includes(id)} className={"realm-sub st-mode" + (sel.includes(id) ? " on" : "")} onClick={() => M((l) => toggleMode(l, id))}>
              <span className="st-ico"><Icon size={20} /></span>
              <b>{title}</b>
              <p>{desc}</p>
              <span className="st-tick">{sel.includes(id) && <CheckCircle2 size={18} />}</span>
            </button>
          ))}
        </div>
        <div className="st-foot">
          <span>{nf(eligible.length)} từ{sel.length > 1 ? ` · trộn ${sel.length} dạng` : ""}</span>
          <button className="btn" disabled={!eligible.length} onClick={goQuiz}>
            Bắt đầu kiểm tra {Math.min(50, n)} câu <ArrowRight size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}

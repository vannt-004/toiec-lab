import { SentenceList } from "./SentenceList.jsx";
import React, { Suspense, useState, useEffect, useRef } from "react";
// hình động minh hoạ nghĩa trên mặt sau thẻ (Two.js nặng → tải lười)
const WordStage = React.lazy(() => import("./WordStage.jsx"));
import { play, celebrate } from "./sound.js";
import {
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Layers,
  Clock3,
  Sparkles,
  Target,
  Zap,
  Trophy,
  X,
  Trash2,
} from "lucide-react";
import { rating, isDue } from "./model.js";
import { trashWords } from "./trash.js";
import {
  SharedWordBadge,
  say,
  Title,
  Filters,
  filterWords,
  Example,
  useKeys,
  Pronounce,
  sayOnFlip,
} from "./shared.jsx";
export function Setup({ words, state, start }) {
  const [filter, F] = useState({}),
    [count, C] = useState(20);
  const pool = filterWords(words, filter),
    due = pool.filter((w) => isDue(w, state)),
    fresh = pool.filter((w) => !state.srs[w.id]);
  const actions = [
    [fresh.length, () => start("flash", fresh.slice(0, Math.max(1, Math.min(100, +count || 20))))],
    [due.length, () => start("review", due.slice(0, 100))],
    [pool.length, () => start("flash", pool.slice(0, 20))],
  ];
  useKeys((e) => {
    const n = ["1", "2", "3"].indexOf(e.key);
    const pick = n >= 0 ? actions[n] : e.key === "Enter" ? actions.find((a) => a[0]) : null;
    if (!pick || !pick[0]) return false;
    pick[1]();
    return true;
  });
  return (
    <>
      <Title title="Thẻ ghi nhớ">
        Tập trung một chút. Ghi nhớ thật lâu.
      </Title>
      <div className="studio-setup-grid">
        <section className="studio-welcome">
          <div>
            <span className="section-kicker">YOUR DAILY BRAIN WORKOUT</span>
            <h2>
              Biến từ mới thành
              <br />
              phản xạ tự nhiên.
            </h2>
            <p>
              Học trong ngữ cảnh, tự kiểm tra và để lịch ôn
              <br />
              ngắt quãng giúp bạn giữ lại điều đã học.
            </p>
            <div className="studio-tags">
              <span>
                <Clock3 size={14} /> 5–10 phút mỗi phiên
              </span>
              <span>
                <Zap size={14} /> +15 XP / từ đã thuộc
              </span>
            </div>
          </div>
          <div className="card-illustration" aria-hidden="true">
            <div className="mini-card back-mini" />
            <div className="mini-card">
              <Layers size={27} />
              <strong>one word.</strong>
              <span>one step forward.</span>
              <div className="mini-dots">● ● ●</div>
            </div>
            <span className="floating-star">✦</span>
          </div>
        </section>
        <section className="panel studio-controls">
          <h3>Thiết lập phiên học</h3>
          <Filters filter={filter} setFilter={F} extra={false} />
          <div className="session-size">
            <span>Số từ mỗi phiên</span>
            {[10, 20, 30].map((n) => (
              <button
                key={n}
                className={+count === n ? "selected-size" : ""}
                onClick={() => C(n)}
              >
                {n} từ
              </button>
            ))}
            <input
              aria-label="Số từ tùy chọn"
              type="number"
              min="1"
              max="100"
              value={count}
              onChange={(e) => C(e.target.value)}
            />
          </div>
          <div className="study-start-options">
            <div>
              <span className="stat-icon">
                <Sparkles size={20} />
              </span>
              <b>Khám phá từ mới</b>
              <p>{fresh.length.toLocaleString("vi-VN")} từ đang chờ bạn</p>
              <button
                className="primary"
                disabled={!fresh.length}
                onClick={() =>
                  start(
                    "flash",
                    fresh.slice(0, Math.max(1, Math.min(100, +count || 20))),
                  )
                }
              >
                Bắt đầu học <kbd>1</kbd> <ArrowRight size={16} />
              </button>
            </div>
            <div>
              <span className="stat-icon amber">
                <RotateCcw size={20} />
              </span>
              <b>Đến lúc ôn tập</b>
              <p>{due.length.toLocaleString("vi-VN")} từ cần củng cố hôm nay</p>
              <button
                disabled={!due.length}
                onClick={() => start("review", due.slice(0, 100))}
              >
                Ôn tập ngay <kbd>2</kbd> <ArrowRight size={16} />
              </button>
            </div>
            <div>
              <span className="stat-icon emerald">
                <Target size={20} />
              </span>
              <b>Luyện thêm một chút</b>
              <p>Chủ động nhớ lại các từ quen thuộc</p>
              <button
                disabled={!pool.length}
                onClick={() => start("flash", pool.slice(0, 20))}
              >
                Luyện 20 từ <kbd>3</kbd> <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
function WordChips({ value, onPick }) {
  return (
    <div className="word-chips">
      {(value || "")
        .split(/[,;•]/)
        .filter(Boolean)
        .map((t, i) => (
          <button key={i} onClick={() => onPick(t.trim())}>
            {t.trim()} <ArrowRight size={11} />
          </button>
        ))}
    </div>
  );
}
function Summary({ words, grades, next, dumped = 0 }) {
  const correct = grades.filter((g) => g === 2).length,
    xp = grades.reduce((sum, g) => sum + (g === 2 ? 15 : g === 1 ? 10 : 5), 0);
  // hoàn thành phiên ôn: "nhớ" = 1, "mơ hồ" = ½, "quên" = 0
  useEffect(() => {
    if (grades.length) celebrate(grades.reduce((s, g) => s + g / 2, 0) / grades.length);
  }, []);
  return (
    <section className="session-summary">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => (
          <i
            key={i}
            style={{
              "--i": i,
              "--x": `${(i * 37) % 100}%`,
              "--color": ["#6366f1", "#10b981", "#f59e0b", "#f472b6"][i % 4],
            }}
          />
        ))}
      </div>
      <span className="trophy-orbit">
        <Trophy size={44} />
      </span>
      <span className="section-kicker">SMALL STEPS, BIG PROGRESS</span>
      <h1>Thêm một phiên học đáng tự hào!</h1>
      <p>Bạn vừa dành thời gian cho phiên bản tốt hơn của mình.</p>
      <div className="summary-stats">
        <div>
          <CheckCircle2 />
          <b>{words.length - dumped}</b>
          <span>Thẻ đã hoàn thành</span>
        </div>
        <div>
          <Target />
          <b>
            {grades.length ? Math.round((correct / grades.length) * 100) : 0}%
          </b>
          <span>Tự đánh giá đã thuộc</span>
        </div>
        <div>
          <Zap />
          <b>+{xp}</b>
          <span>XP nhận được</span>
        </div>
      </div>
      <p className="summary-detail">
        {grades.filter((g) => g === 0).length} từ cần ôn sau 10 phút ·{" "}
        {grades.filter((g) => g === 1).length} từ ôn vào ngày mai
        {dumped > 0 && <> · {dumped} từ đã chuyển vào thùng rác</>}
      </p>
      <button className="primary" onClick={next}>
        Học tiếp 20 từ nữa <ArrowRight size={17} />
      </button>
      <a href="#/schedule">Xem tiến độ hôm nay</a>
    </section>
  );
}
export function FlashcardStudio({ words, state, record, review, next }) {
  const [i, I] = useState(0),
    [flipped, F] = useState(false),
    [reverse, R] = useState(false),
    [sel, Sel] = useState(1),
    [grades, G] = useState([]),
    [detail, D] = useState(null),
    [dumped, Dm] = useState(0),
    [speaking, Sp] = useState(false); // đang đọc từ vừa lật → chưa cho chuyển sang thẻ mới
  const w = words[i],
    lock = useRef(false),
    timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const rate = (g) => {
    if (!w || !flipped || lock.current || speaking) return;
    lock.current = true;
    record(w, g, review ? "review" : "learn");
    G((old) => [...old, g]);
    F(false);
    timer.current = setTimeout(() => {
      I((n) => n + 1);
      lock.current = false;
    }, 220);
  };
  // Từ không cần ôn nữa: chuyển vào thùng rác và sang thẻ kế tiếp (không tính điểm cho thẻ này).
  const dump = () => {
    if (!w || lock.current) return;
    lock.current = true;
    trashWords([w]);
    Dm((n) => n + 1);
    F(false);
    timer.current = setTimeout(() => {
      I((n) => n + 1);
      lock.current = false;
    }, 220);
  };
  useEffect(() => Sel(1), [i, flipped]);
  // lật sang mặt sau → đọc từ tiếng Anh; nút đánh giá mở lại khi đã đọc xong
  useEffect(() => {
    if (!flipped) return;
    play("flip");
    Sp(true);
    const cancel = sayOnFlip(w?.w, () => Sp(false));
    return () => {
      cancel();
      Sp(false);
    };
  }, [flipped]);
  // Bàn phím: Enter/Space/↑/↓ lật thẻ; sau khi lật: ←/→ chọn mức, Enter xác nhận, 1/2/3 chọn nhanh; R nghe lại.
  useKeys((e) => {
    if (!w) return false;
    if (e.key.toLowerCase() === "r") return say(w.w), true;
    if (e.key === "Delete") return dump(), true;
    if (!flipped) {
      if (["Enter", " ", "ArrowUp", "ArrowDown"].includes(e.key)) return F(true), true;
      return false;
    }
    if (["1", "2", "3"].includes(e.key)) return rate(+e.key - 1), true;
    if (e.key === "ArrowLeft") return Sel((g) => Math.max(0, g - 1)), true;
    if (e.key === "ArrowRight") return Sel((g) => Math.min(2, g + 1)), true;
    if (e.key === "Enter") return rate(sel), true;
    if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") return F(false), true;
    return false;
  }, !detail);
  if (!w) return <Summary words={words} grades={grades} next={next} dumped={dumped} />;
  return (
    <div className="flash-studio">
      {/* một hàng gọn: đảo mặt · tiến độ + số thẻ · bỏ từ — để thẻ + nút đánh giá vừa một màn hình */}
      <div className="studio-bar">
        <label className="studio-rev" title="Mặt trước hiện nghĩa tiếng Việt, đoán từ tiếng Anh">
          <input
            type="checkbox"
            checked={reverse}
            onChange={(e) => {
              R(e.target.checked);
              F(false);
            }}
          />
          Đảo mặt <span>VI → EN</span>
        </label>
        <div className="studio-prog" title={review ? "Ôn lại theo lịch" : "Học mới"}>
          <div className="progress-track session-progress">
            <span style={{ width: `${(i / words.length) * 100}%` }} />
          </div>
          <span className="session-counter">
            <Layers size={15} />
            <b>{i + 1}</b> / {words.length}
          </span>
        </div>
        <button
          type="button"
          className="trash-btn icon-only"
          title="Không ôn từ này nữa (Del) — từ sẽ không xuất hiện trong thẻ ghi nhớ, kiểm tra và lịch học (khôi phục được ở mục Thùng rác)"
          aria-label="Không ôn từ này nữa"
          onClick={dump}
        >
          <Trash2 size={15} />
        </button>
      </div>
      <div className={`flip-scene ${flipped ? "is-flipped" : ""}`}>
        <div className="flip-inner">
          <section
            className="flash-face flash-front"
            aria-hidden={flipped}
            inert={flipped ? true : undefined}
            onClick={(e) => {
              if (!e.target.closest("button")) F(true);
            }}
          >
            <div className="face-topline">
              <span>
                <i /> {reverse ? "NHÌN NGHĨA, NHỚ TỪ" : "NHỚ TỪ THEO NGỮ CẢNH"}
              </span>
              <span>{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className="face-content">
              <SharedWordBadge word={w} />
              <span className="pos-badge">{w.pos}</span>
              <h2>{reverse ? w.vi : w.w}</h2>
              {!reverse && (
                <>
                  <p className="ipa">{w.ipa || ""}</p>
                  <div className="accent-buttons">
                    <Pronounce word={w.w} label="US" />
                    <Pronounce word={w.w} accent="en-GB" label="UK" />
                  </div>
                  <div className="context-label">
                    {w.mock ? "TOEIC PRACTICE CONTEXT" : "NGỮ CẢNH TRONG BỘ ĐỀ"}
                  </div>
                  <Example word={w} blank />
                </>
              )}
            </div>
            <button className="flip-hint" onClick={() => F(true)}>
              <RotateCcw size={15} /> Chạm để khám phá nghĩa <kbd>Space</kbd>
            </button>
          </section>
          <section
            className="flash-face flash-back"
            aria-hidden={!flipped}
            inert={!flipped ? true : undefined}
          >
            <div className="face-topline">
              <span>
                <CheckCircle2 size={13} /> KẾT NỐI VÀ GHI NHỚ
              </span>
              <button className="back" onClick={() => F(false)}>
                <RotateCcw size={14} /> Lật lại
              </button>
            </div>
            <div className="back-head">
              <Suspense fallback={null}>
                <WordStage word={w} active={flipped} />
              </Suspense>
              <div className="back-text">
                <h2>{reverse ? w.w : w.vi}</h2>
                <div className="answer-word">
                  {w.pos && !reverse && <span className="aw-pos">{w.pos}</span>}
                  <b>{reverse ? w.vi : w.w}</b>
                  {w.ipa && !reverse && <span className="aw-ipa">{w.ipa}</span>}
                  <Pronounce word={w.w} />
                </div>
                <Example word={w} />
              </div>
            </div>
            <div className="back-label">Câu trong đề thi</div>
            <SentenceList word={w} limit={2} />
            <div className="toeic-context">
              <BookContext />
              <div>
                <b>Góc ngữ cảnh TOEIC</b>
                <p>
                  {w.context ||
                    `Nguồn: Test ${w.tests.join(", ")} · Part ${w.parts.join(", ")}. Đọc câu ví dụ và chú ý vị trí của ${w.w} (${w.pos || "từ vựng"}) để nhận biết cách dùng.`}
                </p>
              </div>
            </div>
            {/* họ từ + đồng nghĩa: một dòng chip gọn, chỉ hiện phần có dữ liệu */}
            {(w.fam || w.syn) && (
              <div className="family-synonyms">
                {w.fam && (
                  <div>
                    <h3>Họ từ</h3>
                    <WordChips value={w.fam} onPick={D} />
                  </div>
                )}
                {w.syn && (
                  <div>
                    <h3>Đồng nghĩa</h3>
                    <WordChips value={w.syn} onPick={D} />
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
      <div
        className={"rating-grid" + (flipped && speaking ? " is-waiting" : "")}
        role="group"
        aria-label="Bạn nhớ từ này ở mức nào?"
        aria-busy={flipped && speaking}
        title={!flipped ? "Lật thẻ trước khi chọn mức" : speaking ? "Đang phát âm… chọn mức khi đọc xong" : "Bạn nhớ từ này ở mức nào? (1/2/3 hoặc ←/→ rồi Enter)"}
      >
        {[
          ["Quên rồi", "again"],
          ["Hơi nhớ", "hard"],
          ["Đã thuộc", "easy"],
        ].map(([label, key], g) => {
          const mins = (rating(state.srs[w.id], g).due - Date.now()) / 60000;
          return (
            <button
              key={g}
              className={`rate-${key} ${flipped && sel === g ? "kb-sel" : ""}`}
              disabled={!flipped || speaking}
              onClick={() => rate(g)}
            >
              <span>
                <kbd>{g + 1}</kbd>
                <b>{label}</b>
              </span>
              <small>
                {mins < 60
                  ? "10 phút nữa"
                  : g === 1
                    ? "Ngày mai"
                    : `${Math.round(mins / 1440)} ngày sau`}
              </small>
            </button>
          );
        })}
      </div>
      {detail && (
        <ChipDialog close={() => D(null)}>
          <button
            className="back"
            aria-label="Đóng họ từ"
            onClick={() => D(null)}
          >
            <X size={17} />
          </button>
          <h3>{detail}</h3>
          <p>
            Liên hệ với <b>{w.w}</b> — {w.vi}.
          </p>
          <p>
            {w.fam?.includes(detail)
              ? "Thành viên trong họ từ hoặc cụm từ liên quan. Chú ý từ loại khi làm câu hỏi điền từ."
              : "Từ/cụm từ đồng nghĩa gần; cách thay thế phụ thuộc ngữ cảnh."}
          </p>
          <Pronounce
            word={detail.replace(/\([^)]*\)/g, "").trim()}
            label="Nghe phát âm"
          />
        </ChipDialog>
      )}
    </div>
  );
}
function BookContext() {
  return <Sparkles size={18} />;
}
export const Flash = FlashcardStudio;

function ChipDialog({ children, close }) {
  const ref = useRef();
  useEffect(() => {
    const focused = document.activeElement;
    ref.current.showModal();
    return () => focused?.focus();
  }, []);
  return (
    <dialog
      className="chip-popover"
      ref={ref}
      aria-label="Chi tiết họ từ"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {children}
    </dialog>
  );
}

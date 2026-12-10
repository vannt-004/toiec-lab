import React, { useState, useEffect, useRef } from "react";
import {
  Star,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  ArrowUpRight,
  EyeOff,
  Eye,
  Volume2,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Clock3,
} from "lucide-react";
import { status, SAMPLE_WORDS } from "./model.js";
import { useMastery } from "./use-mastery.js";
import { SentenceList } from "./SentenceList.jsx";
import {
  SharedWordBadge,
  say,
  labels,
  IconButton,
  Title,
  Filters,
  filterWords,
  Example,
  Ring,
  Pronounce,
} from "./shared.jsx";
function Progress({ words, state }) {
  const counts = { new: 0, review: 0, known: 0 };
  words.forEach((w) => counts[status(state.srs[w.id])]++);
  return (
    <section className="hub-stats">
      {[
        ["new", "Chưa học", BookOpen, "Bắt đầu từ điều nhỏ nhất"],
        ["review", "Đang ôn tập", Clock3, "Củng cố trí nhớ mỗi ngày"],
        ["known", "Đã thuộc", CheckCircle2, "Những từ đã trở nên quen thuộc"],
      ].map(([key, title, Icon, caption]) => (
        <div className={`hub-stat ${key}-stat`} key={key}>
          <span className="stat-icon">
            <Icon size={20} />
          </span>
          <div>
            <span>{title}</span>
            <strong>
              {counts[key].toLocaleString("vi-VN")}
              <small>từ</small>
            </strong>
            <p>{caption}</p>
          </div>
          <div className="stat-bottom-line">
            <i
              style={{
                width: `${words.length ? (counts[key] / words.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
function FocusMeaning({ meaning, hidden }) {
  const [revealed, R] = useState(false);
  useEffect(() => R(false), [hidden]);
  return (
    <button
      className={`focus-meaning ${hidden && !revealed ? "is-hidden" : ""}`}
      aria-label={hidden && !revealed ? "Hé lộ nghĩa" : meaning}
      aria-pressed={revealed}
      onClick={(e) => {
        e.stopPropagation();
        R(!revealed);
      }}
    >
      <span>{meaning}</span>
      {hidden && !revealed && <small>Di chuột hoặc chạm để hé lộ</small>}
    </button>
  );
}
export function VocabListView({ words, state, update, start }) {
  const [filter, F] = useState({
      part: new URLSearchParams(location.hash.split("?")[1]).get("part") || "",
    }),
    [kind, K] = useState("all"),
    [focus, H] = useState(false),
    [page, P] = useState(0),
    [pageSize, PageSize] = useState(8),
    [selected, D] = useState(null);
  const meta = useMastery(words, state);
  const list = filterWords(words, filter).filter(
    (w) =>
      kind === "all" ||
      (kind === "star" && state.stars?.[w.id]) ||
      (kind === "shared" && w.sharedSources?.length > 1) ||
      kind === status(state.srs[w.id]),
  );
  useEffect(() => P(0), [filter, kind]);
  const star = (w) =>
    update((s) => ({ ...s, stars: { ...s.stars, [w.id]: !s.stars?.[w.id] } }));
  useEffect(() => P(0), [pageSize]);
  const visible = list.slice(page * pageSize, page * pageSize + pageSize);
  return (
    <>
      <div className="heading-with-action">
        <Title title="Một từ mới. Một bước tiến.">
          Khám phá, ghi nhớ và biến vốn từ thành lợi thế của bạn.
        </Title>
        <button
          className="primary"
          disabled={!list.length}
          onClick={() => start("flash", list.slice(0, 20))}
        >
          <Layers size={17} /> Học nhanh {Math.min(20, list.length)} từ{" "}
          <ArrowRight size={16} />
        </button>
      </div>
      <Progress words={words} state={state} />
      <section className="vocabulary-collection">
        <div className="collection-header">
          <div>
            <span className="section-kicker">YOUR WORD COLLECTION</span>
            <h2>
              Thư viện từ vựng{" "}
              <span>{words.length.toLocaleString("vi-VN")}</span>
            </h2>
          </div>
          <button
            className={`focus-toggle ${focus ? "active" : ""}`}
            aria-pressed={focus}
            onClick={() => H(!focus)}
          >
            {focus ? <EyeOff size={16} /> : <Eye size={16} />} Focus Mode{" "}
            <span>{focus ? "Bật" : "Tắt"}</span>
          </button>
        </div>
        <div className="filter-panel">
          <Filters filter={filter} setFilter={F} />
          <div
            className="collection-tabs"
            role="group"
            aria-label="Trạng thái học"
          >
            {[
              ["all", "Tất cả"],
              ["new", "Chưa học"],
              ["review", "Cần ôn tập"],
              ["known", "Đã thuộc"],
              ["star", "Từ khó"],
              ["shared", "Trùng giữa các bộ"],
            ].map(([key, label]) => (
              <button
                key={key}
                aria-pressed={kind === key}
                className={kind === key ? "active" : ""}
                onClick={() => K(key)}
              >
                {key === "star" && <Star size={13} />} {label}
              </button>
            ))}
            <span>{list.length.toLocaleString("vi-VN")} từ phù hợp</span>
          </div>
        </div>
        <div className="pagination">
          <label className="page-size-control">
            Mỗi trang{" "}
            <select
              aria-label="Số từ mỗi trang"
              value={pageSize}
              onChange={(e) => PageSize(+e.target.value)}
            >
              {[8, 20, 40].map((n) => (
                <option key={n} value={n}>
                  {n} từ
                </option>
              ))}
            </select>
          </label>
          <span>
            Hiển thị {list.length ? page * pageSize + 1 : 0}–
            {Math.min((page + 1) * pageSize, list.length)} trong {list.length}{" "}
            từ
          </span>
          <div>
            <button
              disabled={!page}
              onClick={() => P(page - 1)}
              aria-label="Trang trước"
            >
              <ChevronLeft size={16} />
            </button>
            <b>
              {Math.min(page + 1, Math.ceil(list.length / pageSize))}{" "}
              <i>/ {Math.ceil(list.length / pageSize)}</i>
            </b>
            <button
              disabled={(page + 1) * pageSize >= list.length}
              onClick={() => P(page + 1)}
              aria-label="Trang sau"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="word-row-labels">
          <span>TỪ VỰNG & ĐỘ THÀNH THẠO</span>
          <span>NGHĨA & NGỮ CẢNH</span>
          <span>GHI NHỚ</span>
        </div>
        <div className="word-row-list">
          {visible.map((w) => (
            <article
              className={`vocabulary-row ${w.sharedSources?.length > 1 ? "shared-word-row" : ""}`}
              key={w.id}
              onClick={(e) => {
                if (!e.target.closest("button")) D(w);
              }}
            >
              <div className="word-identity">
                <Ring value={meta(w).score} label size={45} />
                <div>
                  <div className="word-line">
                    <button className="word-link" onClick={() => D(w)}>
                      {w.w}
                    </button>
                    <Pronounce word={w.w} />
                    <span
                      className={`pos-badge pos-${(w.pos || "").replace(/[^a-z]/g, "").slice(0, 3)}`}
                    >
                      {w.pos || "từ"}
                    </span>
                  </div>
                  <span className="ipa">{w.ipa || "IPA đang cập nhật"}</span>
                  <small className="source-tag">
                    Test {w.tests.join(", ")} <i /> Part {w.parts.join(", ")}
                  </small>
                </div>
              </div>
              <div className="word-meaning">
                <SharedWordBadge word={w} />
                <FocusMeaning meaning={w.vi} hidden={focus} />
                <Example word={w} />
                {w.fam && (
                  <small className="family-preview">Họ từ: {w.fam}</small>
                )}
              </div>
              <div className="word-actions">
                <IconButton
                  aria-label={`Gắn sao ${w.w}`}
                  aria-pressed={!!state.stars?.[w.id]}
                  onClick={() => star(w)}
                >
                  <Star
                    size={18}
                    className={state.stars?.[w.id] ? "starred" : ""}
                    fill={state.stars?.[w.id] ? "currentColor" : "none"}
                  />
                </IconButton>
                <button
                  className="quick-word"
                  title={`Học nhanh ${w.w}`}
                  aria-label={`Học nhanh ${w.w}`}
                  onClick={() => start("flash", [w])}
                >
                  <ArrowUpRight size={17} />
                </button>
                <span className={`word-status ${status(state.srs[w.id])}`}>
                  {labels[status(state.srs[w.id])]}
                </span>
              </div>
            </article>
          ))}
        </div>
        {!list.length && (
          <div className="empty-state">
            <SearchIcon />
            <h3>Chưa tìm thấy từ phù hợp</h3>
            <p>Thử thay đổi từ khóa hoặc bộ lọc của bạn.</p>
            <button
              onClick={() => {
                F({});
                K("all");
              }}
            >
              Đặt lại bộ lọc
            </button>
          </div>
        )}
      </section>
      <div className="study-tip">
        <Sparkles size={19} />
        <span>
          <b>Nhớ lâu hơn với một chút thử thách.</b> Bật Focus Mode, đoán nghĩa
          trước khi hé lộ — một cách nhỏ để luyện trí nhớ chủ động.
        </span>
        <span>01 / 03</span>
      </div>
      {selected && (
        <WordDetail
          word={selected}
          state={state}
          update={update}
          close={() => D(null)}
        />
      )}
    </>
  );
}
function SearchIcon() {
  return <BookOpen size={32} />;
}
export const Vocabulary = VocabListView;
export function WordDetail({ word: w, state, update, close }) {
  const ref = useRef();
  useEffect(() => {
    const prev = document.activeElement;
    ref.current.showModal();
    return () => prev?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      className="word-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="flex justify-between items-center">
        <span className="eyebrow">CHI TIẾT TỪ VỰNG</span>
        <IconButton aria-label="Đóng chi tiết" onClick={close}>
          <X />
        </IconButton>
      </div>
      <h2>
        {w.w}{" "}
        <IconButton aria-label="Phát âm" onClick={() => say(w.w)}>
          <Volume2 />
        </IconButton>
      </h2>
      <p>
        {w.pos} · {w.ipa || "Chưa có phiên âm IPA trong dữ liệu gốc"}
      </p>
      <SharedWordBadge word={w} />
      <h3>Nghĩa tiếng Việt</h3>
      <p>{w.vi}</p>
      <h3>Ví dụ</h3>
      <p>{w.ex || "Chưa có ví dụ trong dữ liệu gốc."}</p>
      {w.exVi && <p className="example-translation">{w.exVi}</p>}
      {(w.sourceExamples || w.examples || []).length > 1 && (
        <details className="source-examples">
          <summary>
            Xem đầy đủ {(w.sourceExamples || w.examples).length} ví dụ theo
            nguồn
          </summary>
          {(w.sourceExamples || w.examples).map((ex, i) => (
            <div key={i}>
              <small>{ex.src}</small>
              <p>{ex.ex}</p>
              {ex.vi && <p className="example-translation">{ex.vi}</p>}
            </div>
          ))}
        </details>
      )}
      <h3>Câu trong đề chứa từ này</h3>
      <SentenceList word={w} limit={5} />
      <h3>Họ từ / Word family</h3>
      <p>{w.fam || "Chưa có dữ liệu họ từ."}</p>
      <h3>Đồng nghĩa TOEIC</h3>
      <p>{w.syn || "Chưa có dữ liệu đồng nghĩa."}</p>
      <label className="block mt-5">
        Ghi chú cá nhân
        <textarea
          className="w-full mt-2"
          rows={4}
          value={state.notes?.[w.id] || ""}
          onChange={(e) =>
            update((s) => ({
              ...s,
              notes: { ...s.notes, [w.id]: e.target.value },
            }))
          }
          placeholder="Mẹo ghi nhớ, ngữ cảnh sử dụng…"
        />
      </label>
      <small>Ghi chú được lưu tự động trên trình duyệt.</small>
    </dialog>
  );
}

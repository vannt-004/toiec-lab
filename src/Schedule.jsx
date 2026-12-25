import { vocabTests } from "./SourceSwitcher.jsx";
import { names } from "./test-label.js";
import React, { useState, useMemo } from "react";
import {
  CalendarDays,
  ArrowRight,
  BookOpen,
  RotateCcw,
  Target,
  ChevronRight,
  Check,
  CheckCircle2,
  Volume2,
  Clock3,
  Flag,
  ArrowUpRight,
} from "lucide-react";
import {
  dateKey,
  addDays,
  parseDate,
  dates,
  allocate,
  isDue,
} from "./model.js";
import { Title, say } from "./shared.jsx";
import "./schedule.css";
function HeatmapTooltip({ value }) {
  if (!value) return null;
  return (
    <div
      className="realm-pop sch-tip"
      role="tooltip"
      style={{
        left: Math.max(12, Math.min(value.x, window.innerWidth - 252)),
        top: value.y,
      }}
    >
      <b>
        {parseDate(value.date).toLocaleDateString("vi-VN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </b>
      <p>
        {value.count} / {value.target} từ đã học{" "}
        <span>· {value.reviews} ôn tập</span>
      </p>
      <small>
        {value.date > dateKey()
          ? "Một bước tiến đang chờ bạn"
          : value.count >= value.target && value.target
            ? "Đạt mục tiêu 🎉"
            : value.target
              ? `Còn thiếu ${Math.max(0, value.target - value.count)} từ`
              : "Ngày nghỉ"}
      </small>
    </div>
  );
}
// Các đề của nhóm từ trong ngày: "T1, T2" (bộ theo bài: "Bài 1–3")
const sources = (words) => {
  const tests = [...new Set(words.flatMap((w) => w.tests))];
  return names.byLesson ? tests.length && names.list(tests) : tests.map((t) => "T" + t).join(", ");
};
export function StudyHeatmapView({ words, state, update, start, demo }) {
  const today = dateKey(),
    defaultStart = addDays(today, demo ? -29 : 0),
    defaultEnd = addDays(today, demo ? 30 : 59);
  const [begin, B] = useState(state.plan?.start || defaultStart),
    [end, E] = useState(state.plan?.end || defaultEnd),
    [tests, T] = useState(
      state.plan?.tests || (state.plan?.test ? [+state.plan.test] : []),
    ),
    [weekend, W] = useState(state.plan?.weekend || "even"),
    [selected, D] = useState(today),
    [err, Err] = useState(""),
    [message, M] = useState(""),
    [hover, H] = useState(null);
  const fallback = useMemo(
    () => ({
      start: defaultStart,
      end: defaultEnd,
      tests: [],
      weekend: "even",
      days: allocate(words, defaultStart, defaultEnd),
    }),
    [words, demo],
  );
  const plan = state.plan || fallback,
    ds = dates(begin, end),
    pool = words.filter(
      (w) => !tests.length || w.tests.some((t) => tests.includes(t)),
    ),
    valid = ds.length > 0 && ds.length <= 1096;
  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const assigned = (plan.days[selected] || [])
      .map((id) => byId.get(id))
      .filter(Boolean),
    activity = state.activity?.[selected] || {
      learned: [],
      reviews: 0,
      quiz: 0,
    };
  const globalLearned = new Set(
      Object.values(state.activity || {}).flatMap((a) => a.learned || []),
    ),
    remaining = assigned.filter((w) => !globalLearned.has(w.id));
  const cutoff =
      selected === today
        ? Date.now()
        : parseDate(selected).getTime() + 12 * 3600000 - 1,
    due = words.filter((w) => isDue(w, state, cutoff));
  const make = () => {
    try {
      if (!pool.length) throw Error(`Nhóm ${names.one} đã chọn chưa có từ vựng.`);
      const days = allocate(pool, begin, end, weekend);
      update((s) => ({
        ...s,
        plan: { start: begin, end, tests, weekend, days },
      }));
      Err("");
      M("Lộ trình đã sẵn sàng. Hẹn gặp bạn mỗi ngày!");
    } catch (e) {
      Err(e.message);
      M("");
    }
  };
  const all = dates(plan.start, plan.end),
    offset = (parseDate(plan.start).getDay() + 6) % 7,
    cells = [...Array(offset).fill(null), ...all];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  );
  const monthGroups = [];
  weeks.forEach((week, index) => {
    const anchor = week.find((d) => d?.endsWith("-01")) || week.find(Boolean);
    const key = anchor.slice(0, 7);
    const prev = monthGroups.at(-1);
    if (prev?.key === key) prev.span++;
    else
      monthGroups.push({
        key,
        index,
        span: 1,
        label: parseDate(anchor).toLocaleDateString("vi-VN", {
          month: "long",
          year: "numeric",
        }),
      });
  });
  const selectedDateLabel = parseDate(selected).toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const countFor = (d) => new Set(state.activity?.[d]?.learned || []).size;
  const level = (d) => {
    const goal = (plan.days[d] || []).length,
      c = countFor(d);
    if (d > today || !goal) return "future";
    if (!c) return d === today ? "future" : "missed";
    return `level${c >= goal ? 4 : Math.max(1, Math.min(3, Math.ceil((c / goal) * 4)))}`;
  };
  const progress = assigned.length
    ? Math.round(((assigned.length - remaining.length) / assigned.length) * 100)
    : 0;
  const plannedCount = Object.values(plan.days).flat().length,
    completed = Object.values(plan.days)
      .flat()
      .filter((id) => globalLearned.has(id)).length;
  const showTooltip = (e, d) => {
    const rect = e.currentTarget.getBoundingClientRect();
    H({
      date: d,
      count: countFor(d),
      target: (plan.days[d] || []).length,
      reviews: state.activity?.[d]?.reviews || 0,
      x: rect.left - 90,
      y: rect.top > 160 ? rect.top - 112 : rect.bottom + 12,
    });
  };
  const remainingDays =
    plan.end >= today
      ? dates(today > plan.start ? today : plan.start, plan.end).length
      : 0;
  return (
    <div className="sch">
      <Title title="Lịch học">
        Một kế hoạch vừa sức. Một nhịp học bền vững. Một mục tiêu trong tầm tay.
      </Title>
      <section className="realm-card sch-plan">
        <h2>
          <CalendarDays size={20} /> Lộ trình đến ngày thi
        </h2>
        <div className="sch-fields">
          <label>
            Ngày bắt đầu
            <input
              type="date"
              value={begin}
              onChange={(e) => B(e.target.value)}
            />
          </label>
          <label>
            Ngày thi
            <input
              type="date"
              value={end}
              onChange={(e) => E(e.target.value)}
            />
          </label>
          <div className="sch-picker">
            <label>Phạm vi</label>
            <details>
              <summary>
                {tests.length
                  ? names.list([...tests].sort((a, b) => a - b))
                  : `Tất cả ${words.length.toLocaleString("vi-VN")} từ`}
                <ChevronRight size={13} />
              </summary>
              <div className="realm-pop sch-picker-list">
                <label>
                  <input
                    type="checkbox"
                    checked={!tests.length}
                    onChange={() => T([])}
                  />{" "}
                  Tất cả các {names.one === "Test" ? "Test" : names.many}
                </label>
                {vocabTests.map((t) => (
                  <label key={t}>
                    <input
                      type="checkbox"
                      checked={tests.includes(t)}
                      onChange={() =>
                        T(
                          tests.includes(t)
                            ? tests.filter((n) => n !== t)
                            : [...tests, t],
                        )
                      }
                    />{" "}
                    {names.long(t)}
                  </label>
                ))}
              </div>
            </details>
          </div>
          <label>
            Cuối tuần
            <select value={weekend} onChange={(e) => W(e.target.value)}>
              <option value="even">Học đều</option>
              <option value="light">Giảm 50%</option>
            </select>
          </label>
        </div>
        <div className="sch-plan-foot">
          <span>
            <CheckCircle2 size={15} />{" "}
            {valid
              ? `${ds.length} ngày · ${pool.length.toLocaleString("vi-VN")} từ `
              : "Khoảng ngày chưa hợp lệ"}
          </span>
          <button className="primary" onClick={make}>
            Áp dụng <ArrowRight size={16} />
          </button>
        </div>
        {err && (
          <p role="alert" className="realm-sub is-no sch-msg">
            {err}
          </p>
        )}
        {message && (
          <p role="status" className="realm-sub is-ok sch-msg">
            <Check size={15} />
            {message}
          </p>
        )}
      </section>
      <section className="sch-kpis">
        <div className="realm-card is-plain">
          <span className="sch-ico">
            <Clock3 size={20} />
          </span>
          <div>
            <span>Còn lại</span>
            <strong>
              {remainingDays}
              <small>ngày</small>
            </strong>
          </div>
        </div>
        <div className="realm-card is-plain">
          <span className="sch-ico">
            <BookOpen size={20} />
          </span>
          <div>
            <span>Mỗi ngày</span>
            <strong>
              {valid ? Math.ceil(pool.length / ds.length) : "—"}
              <small>từ mới</small>
            </strong>
            <p>
              +{" "}
              {Math.ceil(
                words.filter((w) => isDue(w, state)).length /
                  Math.max(1, remainingDays),
              )}{" "}
              ôn
            </p>
          </div>
        </div>
        <div className="realm-card is-plain">
          <span className="sch-ico">
            <Flag size={20} />
          </span>
          <div>
            <span>Hoàn thành</span>
            <strong>
              {valid ? parseDate(end).toLocaleDateString("vi-VN") : "—"}
            </strong>
          </div>
        </div>
      </section>
      <section className="realm-card sch-map">
        <div className="sch-head">
          <div>
            <h2>
              <CheckCircle2 size={20} /> Tiến độ
            </h2>
            <p>
              {completed.toLocaleString("vi-VN")} /{" "}
              {plannedCount.toLocaleString("vi-VN")} từ
            </p>
          </div>
          <div className="sch-period">
            <CalendarDays size={15} />
            {parseDate(plan.start).toLocaleDateString("vi-VN")} –{" "}
            {parseDate(plan.end).toLocaleDateString("vi-VN")}
          </div>
          <button className="sch-today" onClick={() => D(today)}>
            Hôm nay <ArrowUpRight size={15} />
          </button>
        </div>
        <div className="sch-cal-scroll">
          <div className="sch-cal" style={{ "--week-count": weeks.length }}>
            <div className="sch-months">
              <span />
              {monthGroups.map((group) => (
                <div
                  key={group.key}
                  style={{
                    gridColumn: `${group.index + 2} / span ${group.span}`,
                  }}
                >
                  <b>{group.label}</b>
                </div>
              ))}
            </div>
            <div className="sch-weeks">
              <div className="sch-weekdays">
                <span>Thứ</span>
                {[
                  "Thứ Hai",
                  "Thứ Ba",
                  "Thứ Tư",
                  "Thứ Năm",
                  "Thứ Sáu",
                  "Thứ Bảy",
                  "Chủ Nhật",
                ].map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              {weeks.map((week, i) => {
                const first = week.find(Boolean),
                  last = week.findLast(Boolean);
                return (
                  <div className="sch-week" key={i}>
                    <span className="sch-week-date">
                      {parseDate(first).getDate()}–{parseDate(last).getDate()}
                      <small>/{parseDate(last).getMonth() + 1}</small>
                    </span>
                    {week.map((d, j) =>
                      d ? (
                        <button
                          key={d}
                          className={`sch-cell ${level(d)} ${d === today ? "now" : ""} ${d === selected ? "on" : ""}`}
                          aria-label={`${parseDate(d).toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}: ${countFor(d)} trên ${(plan.days[d] || []).length} từ, ${state.activity?.[d]?.reviews || 0} ôn tập`}
                          aria-pressed={d === selected}
                          onMouseEnter={(e) => showTooltip(e, d)}
                          onMouseLeave={() => H(null)}
                          onFocus={(e) => showTooltip(e, d)}
                          onBlur={() => H(null)}
                          onClick={() => {
                            D(d);
                            H(null);
                          }}
                        >
                          <b>
                            {String(parseDate(d).getDate()).padStart(2, "0")}
                            {parseDate(d).getDate() === 1 && (
                              <sup>/{parseDate(d).getMonth() + 1}</sup>
                            )}
                          </b>
                          <small>
                            {countFor(d) > 0
                              ? `${countFor(d)}/${(plan.days[d] || []).length}`
                              : `${(plan.days[d] || []).length} từ`}
                          </small>
                          {countFor(d) > 0 && (
                            <span className="sch-cell-bar">
                              <i
                                style={{
                                  width: `${Math.min(100, (countFor(d) / Math.max(1, (plan.days[d] || []).length)) * 100)}%`,
                                }}
                              />
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="sch-cell outside" key={j} />
                      ),
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="realm-sub sch-picked">
          <span className="sch-ico">
            <CalendarDays size={20} />
          </span>
          <div>
            <small>
              {selected === today
                ? "Hôm nay"
                : "Đang chọn"}
            </small>
            <b>{selectedDateLabel}</b>
          </div>
          <div className="sch-picked-nums">
            <span>
              <strong>
                {countFor(selected)}
                <em>/{assigned.length}</em>
              </strong>
              <small>Từ mới</small>
            </span>
            <span>
              <strong>{activity.reviews}</strong>
              <small>Lượt ôn</small>
            </span>
          </div>
        </div>
        <div className="sch-legend">
          <span>
            <i className="missed" />
            Bỏ lỡ
          </span>
          <span>
            <i className="future" />
            Chưa học
          </span>
          <span>
            Ít{" "}
            {[1, 2, 3, 4].map((n) => (
              <i key={n} className={`level${n}`} title={`${n * 25}%`} />
            ))}{" "}
            Nhiều
          </span>
          <span>
            <i className="now" /> Hôm nay
          </span>
        </div>
      </section>
      <section className="realm-card sch-day">
        <div className="sch-head">
          <div>
            <h2>
              <BookOpen size={20} />
              {selected === today
                ? "Kế hoạch hôm nay"
                : `Nhiệm vụ ${parseDate(selected).toLocaleDateString("vi-VN", { day: "numeric", month: "long" })}`}
              <span>
                {parseDate(selected).toLocaleDateString("vi-VN", {
                  weekday: "long",
                })}
              </span>
            </h2>
          </div>
          <button className="sch-today" onClick={() => D(today)}>
            Về hôm nay <ArrowUpRight size={15} />
          </button>
        </div>
        <div className="sch-steps">
          {[
            [
              "01",
              "Từ mới",
              `${assigned.length} từ · ${sources(assigned) || "Nghỉ"}`,
              selected < today && remaining.length
                ? "Học bù"
                : "Học",
              "flash",
              remaining,
              progress,
              BookOpen,
            ],
            [
              "02",
              "Ôn tập",
              `${due.length} từ đến hạn`,
              "Ôn",
              "review",
              due.slice(0, 100),
              activity.reviewIds?.length
                ? Math.min(
                    100,
                    (activity.reviewIds.length /
                      Math.max(1, activity.reviewIds.length + due.length)) *
                      100,
                  )
                : 0,
              RotateCcw,
            ],
            [
              "03",
              "Mini quiz",
              `${Math.min(10, assigned.length)} câu · ~5′`,
              "Làm",
              "quiz",
              assigned.slice(0, 10),
              Math.min(
                100,
                ((activity.quiz || 0) /
                  Math.max(1, Math.min(10, assigned.length))) *
                  100,
              ),
              Target,
            ],
          ].map(([num, name, desc, cta, kind, list, pct, Icon]) => (
            <article className="realm-sub sch-step" key={kind}>
              <div className="sch-step-top">
                <span className="sch-ico">
                  <Icon size={20} />
                </span>
                <b>{num}</b>
                {pct >= 100 && <CheckCircle2 size={17} />}
              </div>
              <h3>{name}</h3>
              <p>{desc}</p>
              <div className="sch-step-bar">
                <span className="realm-bar">
                  <i style={{ width: `${pct}%` }} />
                </span>
                <small>{Math.round(pct)}%</small>
              </div>
              <button
                className={kind === "flash" ? "primary" : "btn ghost"}
                disabled={!list.length}
                onClick={() => start(kind, list)}
              >
                {!list.length && kind === "flash" && assigned.length
                  ? "Xong"
                  : cta}
                <ArrowRight size={15} />
              </button>
            </article>
          ))}
        </div>
        <div className="sch-words">
          <h3>
            Từ của ngày <span>{assigned.length}</span>
          </h3>
          <div className="sch-word-list">
            {assigned.slice(0, 16).map((w) => (
              <button key={w.id} onClick={() => say(w.w)} title={w.vi}>
                <Volume2 size={12} />
                {w.w}
              </button>
            ))}
          </div>
          {assigned.length > 16 && (
            <details>
              <summary>+ {assigned.length - 16} từ khác</summary>
              <div className="sch-word-list">
                {assigned.slice(16).map((w) => (
                  <button key={w.id} onClick={() => say(w.w)} title={w.vi}>
                    <Volume2 size={12} />
                    {w.w}
                  </button>
                ))}
              </div>
            </details>
          )}
          {!assigned.length && (
            <p>—</p>
          )}
        </div>
      </section>
      <HeatmapTooltip value={hover} />
    </div>
  );
}
export const Schedule = StudyHeatmapView;

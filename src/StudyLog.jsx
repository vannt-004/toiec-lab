import React, { useEffect, useMemo, useState } from "react";
import { Timer, ChevronRight, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { dateKey, addDays, parseDate } from "./model.js";
import { GROUPS, groupDay, readLog, pendingToday, dayTotal, errRate, fmtDur } from "./study-log.js";
import "./study-log.css";

const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const dayLabel = (d, today) =>
  d === today ? "Hôm nay" : d === addDays(today, -1) ? "Hôm qua" : parseDate(d).toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric" });

// Đọc lại nhật ký khi có ghi mới, và mỗi 15 giây để thời gian hôm nay chạy theo.
export function useStudyLog(every = 15000) {
  const [log, setLog] = useState(readLog);
  const [extra, setExtra] = useState(pendingToday);
  useEffect(() => {
    const f = () => (setLog(readLog()), setExtra(pendingToday()));
    addEventListener("ets-study-log", f);
    addEventListener("storage", f);
    const t = setInterval(f, every);
    return () => {
      removeEventListener("ets-study-log", f);
      removeEventListener("storage", f);
      clearInterval(t);
    };
  }, [every]);
  return { log, extra };
}

// Tỉ lệ sai: dưới 15% tốt, dưới 35% cần chú ý, từ 35% trở lên đáng lo. Luôn kèm icon + chữ.
function ErrPill({ b, unit }) {
  const r = errRate(b);
  if (r == null) return null;
  const [cls, Icon] = r < 15 ? ["good", CheckCircle2] : r < 35 ? ["warn", AlertTriangle] : ["bad", XCircle];
  return (
    <span className={"slog-err " + cls} title={`${b.ok} đúng · ${b.no} sai${unit ? " (" + unit + ")" : ""}`}>
      <Icon size={13} /> Sai {r}%
      <small>
        {b.no}/{b.ok + b.no} {unit}
      </small>
    </span>
  );
}

// Trục thời gian: bước tròn (phút) sao cho có 2–4 vạch
function axis(maxSecs) {
  const m = Math.max(20, maxSecs / 60);
  const step = [5, 10, 15, 30, 60, 120, 180, 240, 360].find((x) => m / x <= 4) || 480;
  const n = Math.ceil(m / step);
  return { top: n * step, ticks: Array.from({ length: n + 1 }, (_, i) => i * step) };
}
const tickLabel = (m) => (m && m % 60 === 0 ? `${m / 60} giờ` : m ? `${m} ph` : "0");

// Vòng tròn: tỉ trọng từng nhóm trong ngày, tổng thời gian ở giữa
function Donut({ groups, total }) {
  const R = 52, C = 2 * Math.PI * R;
  const shown = groups.filter((g) => g.s >= 1);
  const sum = shown.reduce((t, g) => t + g.s, 0);
  const gap = shown.length > 1 ? 3 : 0;
  let at = 0;
  return (
    <div className="slog-donut">
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle cx="64" cy="64" r={R} />
        {shown.map((g) => {
          const len = (g.s / sum) * C;
          const arc = <circle key={g.el} data-el={g.el} cx="64" cy="64" r={R} strokeDasharray={`${Math.max(1.5, len - gap)} ${C}`} strokeDashoffset={-at} />;
          at += len;
          return arc;
        })}
      </svg>
      <p>
        <b>{fmtDur(total)}</b>
      </p>
    </div>
  );
}

export function StudyLog() {
  const { log, extra } = useStudyLog();
  const today = dateKey();
  const [span, setSpan] = useState(7);
  const [sel, setSel] = useState(today);
  const days = useMemo(() => Array.from({ length: span }, (_, i) => addDays(today, i - span + 1)), [today, span]);
  const totalOf = (d) => dayTotal(log.days[d]) + (d === today ? extra : 0);
  const sum = days.reduce((t, d) => t + totalOf(d), 0);
  const studied = days.filter((d) => totalOf(d) >= 60);
  const avg = studied.length ? studied.reduce((t, d) => t + totalOf(d), 0) / studied.length : 0;
  const { top, ticks } = axis(Math.max(...days.map(totalOf)));
  const groups = groupDay(log.days[sel]);
  const pickSpan = (n) => {
    setSpan(n);
    if (sel < addDays(today, 1 - n)) setSel(today);
  };

  return (
    <section className="realm-card slog" id="study-log" aria-labelledby="slog-title">
      <header className="slog-head">
        <h2 id="slog-title" title="Chỉ đếm lúc bạn đang thao tác hoặc đang nghe audio. Ngồi yên quá 90 giây thì ngừng đếm.">
          <Timer size={20} /> Thời gian học
        </h2>
        <div className="slog-span" role="group" aria-label="Khoảng thời gian">
          {[7, 30].map((n) => (
            <button key={n} type="button" className={span === n ? "on" : ""} aria-pressed={span === n} onClick={() => pickSpan(n)}>
              {n} ngày
            </button>
          ))}
        </div>
      </header>

      <div className="slog-main">
        <div className="slog-left">
          <dl className="slog-kpis">
            <div>
              <dt>Tổng {span} ngày</dt>
              <dd>{fmtDur(sum, true)}</dd>
            </div>
            <div>
              <dt>Trung bình mỗi ngày có học</dt>
              <dd>{fmtDur(avg, true)}</dd>
            </div>
            <div>
              <dt>Số ngày có học</dt>
              <dd>
                {studied.length}
                <small>/{span}</small>
              </dd>
            </div>
          </dl>
          <div className={"slog-chart" + (span > 7 ? " many" : "")} style={{ "--n": span }} role="group" aria-label={`Thời gian học ${span} ngày gần nhất, bấm một cột để xem chi tiết`}>
            <div className="slog-grid" aria-hidden="true">
              {ticks.map((t) => (
                <span key={t} style={{ bottom: `${(t / top) * 100}%` }} data-v={tickLabel(t)} />
              ))}
            </div>
            {days.map((d, i) => {
              const t = totalOf(d);
              const parts = groupDay(log.days[d]).filter((g) => g.s >= 1);
              const date = parseDate(d);
              const side = i < span * 0.2 ? " l" : i >= span * 0.8 ? " r" : "";
              return (
                <button
                  key={d}
                  type="button"
                  className={"slog-col" + (d === sel ? " on" : "") + (d === today ? " now" : "") + ((span - 1 - i) % 5 ? "" : " tick")}
                  aria-pressed={d === sel}
                  aria-label={`${dayLabel(d, today)}: ${fmtDur(t, true)}`}
                  onClick={() => setSel(d)}
                >
                  <span className="slog-bar">
                    {t > 0 && (
                      <span className="slog-stack" style={{ height: `${Math.min(100, (t / 60 / top) * 100)}%` }}>
                        {span <= 7 && t >= 60 && <b>{fmtDur(t)}</b>}
                        <span>
                          {parts.map((g) => (
                            <i key={g.el} data-el={g.el} style={{ flexGrow: g.s }} />
                          ))}
                        </span>
                      </span>
                    )}
                    {t >= 60 && (
                      <span className={"realm-pop slog-tip" + side} role="tooltip">
                        <b>
                          {dayLabel(d, today)} · {fmtDur(t, true)}
                        </b>
                        {parts.map((g) => (
                          <span key={g.el} data-el={g.el}>
                            <i /> {g.label} <em>{fmtDur(g.s)}</em>
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <small>
                    <span>{WD[date.getDay()]}</span>
                    <em>{date.getDate()}</em>
                  </small>
                </button>
              );
            })}
          </div>
        </div>

        <div className="realm-sub slog-day">
          <h3>{dayLabel(sel, today)}</h3>
          <Donut groups={groups} total={totalOf(sel)} />
          <div className="slog-rows">
            {groups.map((g) => {
              // nhóm hai trang thì có thêm dòng từng trang; nhóm một trang mở ra thẳng chi tiết
              const lines = g.secs.flatMap(({ sec, b }) => [
                ...(g.secs.length > 1 ? [{ key: sec.key, name: sec.label, x: b, unit: sec.unit, page: true }] : []),
                ...Object.entries(b.sub || {})
                  .filter(([, x]) => x.s >= 1 || x.ok + x.no > 0)
                  .sort((p, q) => q[1].s - p[1].s || q[1].ok + q[1].no - (p[1].ok + p[1].no))
                  .map(([name, x]) => ({ key: sec.key + name, name, x, unit: x.unit || sec.unit, nested: g.secs.length > 1 })),
              ]);
              const head = (
                <>
                  <span className="slog-name">
                    <i /> {g.label}
                  </span>
                  <b className="slog-time">{g.s >= 1 ? fmtDur(g.s) : "–"}</b>
                </>
              );
              if (!lines.length)
                return (
                  <div key={g.el} className={"slog-row" + (g.secs.length ? "" : " off")} data-el={g.el}>
                    <div className="slog-sum">{head}</div>
                    <ErrPill b={g} unit={g.unit} />
                  </div>
                );
              return (
                <details key={g.el} className="slog-row" data-el={g.el}>
                  <summary className="slog-sum">
                    {head}
                    <ChevronRight size={16} className="slog-chev" />
                  </summary>
                  <ErrPill b={g} unit={g.unit} />
                  <ul className="slog-subs">
                    {lines.map((l) => (
                      <li key={l.key} className={l.page ? "page" : l.nested ? "nested" : ""}>
                        <span>{l.name}</span>
                        <b>{l.x.s >= 1 ? fmtDur(l.x.s) : "–"}</b>
                        <ErrPill b={l.x} unit={l.unit} />
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

// Chip trên thanh trên cùng: thời gian học hôm nay, bấm để xem nhật ký.
export function TodayTime() {
  const { log, extra } = useStudyLog(20000);
  const secs = dayTotal(log.days[dateKey()]) + extra;
  const m = Math.round(secs / 60);
  return (
    <a className="hb-time" href="#/" title={`Thời gian học hôm nay: ${fmtDur(secs, true)}`} aria-label={`Thời gian học hôm nay ${fmtDur(secs, true)}`}>
      <Timer size={15} />
      <b>
        {m >= 60 ? Math.floor(m / 60) : m}
        <i>{m >= 60 ? "g" + String(m % 60).padStart(2, "0") : "ph"}</i>
      </b>
    </a>
  );
}

import React, { useEffect, useMemo, useState } from "react";
import { Timer, ChevronRight, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { dateKey, addDays, parseDate } from "./model.js";
import { GROUPS, groupDay, readLog, pendingToday, dayTotal, errRate, fmtDur } from "./study-log.js";
import "./study-log.css";

const SPAN = 14; // số ngày trên biểu đồ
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
  if (r == null) return <span className="slog-err none">Chưa chấm</span>;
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

export function StudyLog() {
  const { log, extra } = useStudyLog();
  const today = dateKey();
  const [sel, setSel] = useState(today);
  const days = useMemo(() => Array.from({ length: SPAN }, (_, i) => addDays(today, i - SPAN + 1)), [today]);
  const totalOf = (d) => dayTotal(log.days[d]) + (d === today ? extra : 0);
  const week = days.slice(-7).reduce((t, d) => t + totalOf(d), 0);
  const studied = days.filter((d) => totalOf(d) >= 60);
  const avg = studied.length ? studied.reduce((t, d) => t + totalOf(d), 0) / studied.length : 0;
  const max = Math.max(15 * 60, ...days.map(totalOf));
  const top = Math.ceil(max / 60 / 30) * 30; // trục: bội số 30 phút để mốc giữa tròn 15 phút
  const day = log.days[sel] || {};
  const dayTot = totalOf(sel);
  // mở từ chip thời gian trên thanh trên cùng (#/schedule?log=1) → cuộn tới bảng
  useEffect(() => {
    if (new URLSearchParams(location.hash.split("?")[1] || "").has("log"))
      requestAnimationFrame(() => document.getElementById("study-log")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }, []);
  const rows = groupDay(day).filter((g) => g.secs.length);

  return (
    <section className="panel slog" id="study-log" aria-labelledby="slog-title">
      <header className="slog-head">
        <div className="slog-title">
          <span className="stat-icon">
            <Timer size={20} />
          </span>
          <div>
            <h2 id="slog-title">Thời gian học</h2>
            <p>Chỉ đếm lúc bạn đang thao tác hoặc đang nghe audio. Ngồi yên quá 90 giây thì ngừng đếm.</p>
          </div>
        </div>
        <dl className="slog-kpis">
          <div>
            <dt>Hôm nay</dt>
            <dd>{fmtDur(totalOf(today))}</dd>
          </div>
          <div>
            <dt>7 ngày</dt>
            <dd>{fmtDur(week)}</dd>
          </div>
          <div>
            <dt title="Trung bình mỗi ngày có học">TB/ngày</dt>
            <dd>{fmtDur(avg)}</dd>
          </div>
        </dl>
      </header>

      <ul className="slog-legend" aria-label="Chú thích màu">
        {GROUPS.map((g) => (
          <li key={g.el} data-el={g.el}>
            <i /> {g.label}
          </li>
        ))}
      </ul>
      <div className="slog-chart" role="group" aria-label={`Thời gian học ${SPAN} ngày gần nhất, bấm một cột để xem chi tiết`}>
        <div className="slog-grid" aria-hidden="true">
          <span data-v={`${top} ph`} />
          <span data-v={`${top / 2} ph`} />
          <span data-v="0" />
        </div>
        {days.map((d) => {
          const t = totalOf(d);
          const parts = groupDay(log.days[d]).filter((g) => g.s >= 1);
          const date = parseDate(d);
          return (
            <button
              key={d}
              type="button"
              className={"slog-col" + (d === sel ? " on" : "") + (d === today ? " today" : "")}
              aria-pressed={d === sel}
              aria-label={`${dayLabel(d, today)}: ${fmtDur(t, true)}`}
              onClick={() => setSel(d)}
            >
              <span className="slog-bar">
                <span className="slog-stack" style={{ height: `${Math.min(100, (t / 60 / top) * 100)}%` }}>
                  {parts.map((g) => (
                    <i key={g.el} data-el={g.el} style={{ flexGrow: g.s }} />
                  ))}
                </span>
                {t >= 60 && (
                  <span className="slog-tip" role="tooltip">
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
                {WD[date.getDay()]}
                <em>{date.getDate()}</em>
              </small>
            </button>
          );
        })}
      </div>

      <div className="slog-day">
        <h3>
          {dayLabel(sel, today)} <span>{fmtDur(dayTot, true)}</span>
        </h3>
        {!rows.length ? (
          <p className="slog-empty">Chưa ghi nhận buổi học nào trong ngày này.</p>
        ) : (
          rows.map((g) => {
            const share = dayTot ? Math.round((g.s / dayTot) * 100) : 0;
            // nhóm một trang (ngữ pháp, luyện đề) thì mở ra thẳng chi tiết; nhóm hai trang thì có thêm dòng từng trang
            const lines = g.secs.flatMap(({ sec, b }) => [
              ...(g.secs.length > 1 ? [{ key: sec.key, name: sec.label, x: b, unit: sec.unit, page: true }] : []),
              ...Object.entries(b.sub || {})
                .filter(([, x]) => x.s >= 1 || x.ok + x.no > 0)
                .sort((p, q) => q[1].s - p[1].s || q[1].ok + q[1].no - (p[1].ok + p[1].no))
                .map(([name, x]) => ({ key: sec.key + name, name, x, unit: x.unit || sec.unit, nested: g.secs.length > 1 })),
            ]);
            return (
              <details key={g.el} className="slog-row" data-el={g.el}>
                <summary>
                  <span className="slog-name">
                    <i /> {g.label}
                  </span>
                  <span className="slog-share" aria-hidden="true">
                    <i style={{ width: `${share}%` }} />
                  </span>
                  <b className="slog-time">{fmtDur(g.s)}</b>
                  <ErrPill b={g} unit={g.unit} />
                  {lines.length > 0 && <ChevronRight size={16} className="slog-chev" />}
                </summary>
                {lines.length > 0 && (
                  <ul className="slog-subs">
                    {lines.map((l) => (
                      <li key={l.key} className={l.page ? "page" : l.nested ? "nested" : ""}>
                        <span>{l.name}</span>
                        <b>{l.x.s >= 1 ? fmtDur(l.x.s) : "–"}</b>
                        <ErrPill b={l.x} unit={l.unit} />
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            );
          })
        )}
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
    <a className="hb-time" href="#/schedule?log=1" title={`Thời gian học hôm nay: ${fmtDur(secs, true)}`} aria-label={`Thời gian học hôm nay ${fmtDur(secs, true)}`}>
      <Timer size={15} />
      <b>
        {m >= 60 ? Math.floor(m / 60) : m}
        <i>{m >= 60 ? "g" + String(m % 60).padStart(2, "0") : "ph"}</i>
      </b>
    </a>
  );
}

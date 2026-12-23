import React, { useState } from "react";
import {
  ArrowRight, ArrowUpRight, AudioLines, BookOpen, CalendarDays, CheckSquare,
  ChevronRight, Flame, GraduationCap, Headphones, Layers, Link2, NotebookPen,
  Puzzle, ScrollText, Target, Timer, Trophy, Waypoints,
} from "lucide-react";
import { real } from "./shared.jsx";
import { currentStreak, isDue, status } from "./model.js";
import { activeWords } from "./trash.js";
import { activeSource } from "./SourceSwitcher.jsx";
import { AtlasLandscape, ElementPrint } from "./AtlasArt.jsx";

const paths = [
  ["kim", "Kim", "金", "Lịch học", "#/schedule"],
  ["moc", "Mộc", "木", "Từ vựng", "#/vocab"],
  ["thuy", "Thủy", "水", "Luyện nghe", "#/listening"],
  ["hoa", "Hỏa", "火", "Luyện đề", "#/practice"],
  ["tho", "Thổ", "土", "Ngữ pháp", "#/grammar"],
];

const shortcuts = [
  ["Thẻ nhớ", "#/flash", Layers], ["Kiểm tra", "#/vquiz", CheckSquare],
  ["Ghép đôi", "#/flash?match=1", Puzzle], ["Bài đọc", "#/reading", BookOpen],
  ["Lịch học", "#/schedule", CalendarDays], ["Luyện đề", "#/practice", Timer],
  ["Ngữ pháp", "#/grammar", GraduationCap], ["Cụm từ", "#/phrases", Link2],
  ["Mẫu câu", "#/patterns", ScrollText], ["Luyện nghe", "#/listening", Headphones],
  ["Dịch", "#/translate", AudioLines],
];

function AtlasMap() {
  const [preview, setPreview] = useState(null);
  return <>
      <header className="atlas-hero">
        <AtlasLandscape preview={preview} />
        <div className="atlas-intro">
          <span className="atlas-source"><BookOpen size={15} />{activeSource.label}</span>
          <h1>Hành trình <em>ngũ hành</em></h1>
          <a href="#/flash?today=1" className="btn atlas-start">Học hôm nay <ArrowRight size={16} /></a>
        </div>
      </header>
      <section aria-labelledby="atlas-paths">
        <h2 id="atlas-paths"><Waypoints /> Khám phá ngũ hành</h2>
        <div className="atlas-paths">
          {paths.map(([element, name, glyph, topic, href]) => (
            <a key={element} data-element={element} href={href} className="atlas-path" aria-label={name + " · " + topic}
              onPointerEnter={() => setPreview(element)} onPointerLeave={() => setPreview(null)}
              onFocus={() => setPreview(element)} onBlur={() => setPreview(null)}>
              <span className="atlas-print"><ElementPrint element={element} /><i aria-hidden="true">{glyph}</i></span>
              <span className="atlas-caption">
                <span><strong>{name}</strong><small>{topic}</small></span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </section>
  </>;
}

export function Home({ state, best, accuracy, answers, weak, reset }) {
  const words = activeWords(real, state);
  const total = words.length;
  const known = words.filter((w) => status(state.srs?.[w.id]) === "known").length;
  const due = words.filter((w) => isDue(w, state)).length;
  const streak = currentStreak(state);
  return (
    <div className="atlas">
      <AtlasMap />
      <section aria-labelledby="atlas-progress">
        <h2 id="atlas-progress"><Target /> Tiến độ học tập</h2>
        <div className="atlas-stats">
          <a href="#/vocab"><Layers /><span>Từ đã thuộc<b>{known.toLocaleString("vi-VN")} <small>/ {total.toLocaleString("vi-VN")}</small></b></span></a>
          <a href="#/practice"><Trophy /><span>{best == null ? "Độ chính xác" : "Điểm Reading cao nhất"}<b>{best ?? (accuracy == null ? "—" : accuracy + "%")} <small>{best == null ? answers + " câu đã làm" : "/ 495"}</small></b></span></a>
          <a href="#/schedule"><Flame /><span>Chuỗi ngày học<b>{streak} <small>ngày liên tiếp</small></b></span></a>
        </div>
      </section>
      <section aria-labelledby="atlas-tools">
        <h2 id="atlas-tools"><NotebookPen /> Luyện tập nhanh</h2>
        <div className="atlas-shortcuts">
          {shortcuts.map(([label, href, Icon]) => <a key={href} href={href}><Icon size={16} />{label}{href === "#/flash" && due > 0 && <b>{due}</b>}</a>)}
        </div>
      </section>
      {weak.length > 0 && <section><h2><Target /> Cần luyện thêm</h2>
        <div className="atlas-shortcuts">{weak.map(({ id, label, ok, n }) => <a key={id} href={"#/practice?topic=" + encodeURIComponent(id)}>{label}<b>{ok}/{n}</b><ChevronRight size={14} /></a>)}</div>
      </section>}
      <button className="atlas-reset" onClick={reset}>Xoá tiến độ</button>
    </div>
  );
}

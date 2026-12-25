import { SourceSwitcher } from "./SourceSwitcher.jsx";
import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Library,
  BookOpenText,
  CalendarDays,
  Layers,
  ArrowLeftRight,
  GraduationCap,
  ListTree,
  Link2,
  NotebookPen,
  Timer,
  Languages,
  Headphones,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
  VolumeX,
  Settings,
} from "lucide-react";
import { soundOn, setSound } from "./sound.js";
import { ElementIcon } from "./ElementIcon.jsx";
import { EL_META } from "./element-art.js";

// Mỗi hành một nhóm: [hành, các mục]; mỗi mục: [url, nhãn, icon, alias]
const groups = [
  ["kim", [
    ["/", "Tổng quan", LayoutDashboard],
    ["/schedule", "Lịch học", CalendarDays],
    ["/settings", "Cài đặt", Settings, ["/settings", "/sound"]],
  ]],
  ["moc", [
    ["/vocab", "Từ vựng", Library, ["/vocab", "/topics", "/mastery"]],
    ["/reading", "Bài đọc", BookOpenText],
    ["/flash", "Ôn tập", Layers, ["/flash", "/vquiz"]],
    ["/p7", "Đồng nghĩa", ArrowLeftRight],
  ]],
  ["tho", [
    ["/grammar", "Ngữ pháp", GraduationCap],
    ["/structures", "Cấu trúc", ListTree],
    ["/phrases", "Cụm từ", Link2],
    ["/patterns", "Mẫu câu", NotebookPen],
  ]],
  ["hoa", [["/practice", "Luyện đề", Timer]]],
  ["thuy", [
    ["/listening", "Luyện nghe", Headphones],
    ["/translate", "Dịch & viết", Languages, ["/translate", "/writing"]],
  ]],
];

// Logo TOEIC Lab: hoa năm cánh; cánh ứng với khu vực đang học sáng lên.
const PETALS = ["moc", "hoa", "tho", "kim", "thuy"];
function BrandLogo() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg className="brand-logo" viewBox="0 0 36 36" width="36" height="36">
        {PETALS.map((e, i) => (
          <g key={e} transform={`rotate(${i * 72} 18 18)`}>
            <path data-el={e} className="bl-petal" d="M18 17.4C13.9 14.6 13.2 8.6 18 2.6c4.8 6 4.1 12 0 14.8z" />
          </g>
        ))}
        <circle cx="18" cy="18" r="2.2" className="bl-core" />
      </svg>
    </span>
  );
}

export function Sidebar({ due = 0 }) {
  const [collapsed, C] = useState(() => localStorage.getItem("ets-sidebar") === "collapsed"),
    [path, P] = useState(location.hash.split("?")[0] || "#/"),
    [sound, setS] = useState(soundOn);
  useEffect(() => {
    document.querySelector(".shell").classList.toggle("sidebar-collapsed", collapsed);
    localStorage.setItem("ets-sidebar", collapsed ? "collapsed" : "open");
  }, [collapsed]);
  useEffect(() => {
    const f = () => P(location.hash.split("?")[0] || "#/");
    const s = () => setS(soundOn());
    addEventListener("hashchange", f);
    addEventListener("ets-sound-changed", s);
    return () => {
      removeEventListener("hashchange", f);
      removeEventListener("ets-sound-changed", s);
    };
  }, []);
  return (
    <>
      <div className="sidebar-brand">
        <a href="#/" aria-label="TOEIC Lab — Tổng quan">
          <BrandLogo />
          <span className="brand-copy">
            TOEIC Lab
          </span>
        </a>
      </div>
      <nav className="nav" aria-label="Chính">
        {groups.map(([el, links]) => (
          <div className="nav-group" key={el} data-realm={el} role="group" aria-labelledby={"nav-" + el}>
            <h6 id={"nav-" + el}>
              <ElementIcon element={el} size={18} /> {EL_META[el].name}
            </h6>
            {links.map(([url, name, Icon, alias]) => {
              const on = url === "/" ? path === "#/" : (alias || [url]).some((u) => path.startsWith("#" + u));
              return (
                <a key={url} href={"#" + url} className={on ? "on" : ""} title={name} data-el={el} aria-current={on ? "page" : undefined}>
                  <span className="nav-ico">
                    <Icon size={16} strokeWidth={2.1} />
                  </span>
                  <span className="nav-label">{name}</span>
                  {url === "/flash" && due > 0 && <span className="due-badge">{due > 99 ? "99+" : due}</span>}
                </a>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="side-foot">
        <SourceSwitcher />
        <div className="side-tools">
          <button
            type="button"
            className="icon-btn"
            aria-label={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            title={sound ? "Tắt âm thanh" : "Bật âm thanh"}
            aria-pressed={sound}
            onClick={() => setSound(!sound)}
          >
            {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={collapsed ? "Mở rộng thanh bên" : "Thu gọn thanh bên"}
            title={collapsed ? "Mở rộng" : "Thu gọn"}
            aria-expanded={!collapsed}
            onClick={() => C(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>
      </div>
    </>
  );
}

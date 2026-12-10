import { SourceSwitcher, activeSource } from "./SourceSwitcher.jsx";
import React, { useEffect, useState } from "react";
import {
  BookOpen,
  LayoutDashboard,
  Library,
  CalendarDays,
  Layers,
  Target,
  ArrowLeftRight,
  GraduationCap,
  ListTree,
  Link2,
  NotebookPen,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
  Flame,
  ChevronRight,
  Sparkles,
  Award,
} from "lucide-react";
const groups = [
  ["KHÔNG GIAN HỌC TẬP", [["/", "Tổng quan", LayoutDashboard]]],
  [
    "TỪ VỰNG",
    [
      ["/vocab", "Danh sách từ", Library],
      ["/mastery", "Thẻ thông thạo", Award, "Mới"],
      ["/schedule", "Lịch học từ", CalendarDays],
      ["/flash", "Thẻ ghi nhớ", Layers],
      ["/vquiz", "Kiểm tra từ", Target],
      ["/p7", "Đồng nghĩa Part 7", ArrowLeftRight],
    ],
  ],
  [
    "NGỮ PHÁP & MẪU CÂU",
    [
      ["/grammar", "Ngữ pháp", GraduationCap],
      ["/structures", "Cấu trúc theo câu", ListTree],
      ["/phrases", "Cụm từ & cấu trúc", Link2],
      ["/patterns", "Mẫu câu", NotebookPen],
    ],
  ],
  ["LUYỆN TẬP", [["/practice", "Luyện đề", ClipboardList]]],
];
export function Sidebar({ due = 0, streak = 0 }) {
  const [collapsed, C] = useState(
      () => localStorage.getItem("ets-sidebar") === "collapsed",
    ),
    [path, P] = useState(location.hash.split("?")[0] || "#/");
  useEffect(() => {
    document
      .querySelector(".shell")
      .classList.toggle("sidebar-collapsed", collapsed);
    localStorage.setItem("ets-sidebar", collapsed ? "collapsed" : "open");
  }, [collapsed]);
  useEffect(() => {
    const f = () => P(location.hash.split("?")[0] || "#/");
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return (
    <>
      <div className="sidebar-brand">
        <a href="#/" aria-label="ETS Reading 2026">
          <span className="brand-mark">
            <BookOpen size={23} />
          </span>
          <span className="brand-copy">
            ETS Reading<small>2026 EDITION</small>
          </span>
        </a>
        <button
          className="collapse-toggle"
          aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
          aria-expanded={!collapsed}
          onClick={() => C(!collapsed)}
        >
          {collapsed ? (
            <PanelLeftOpen size={17} />
          ) : (
            <PanelLeftClose size={17} />
          )}
        </button>
      </div>
      <SourceSwitcher />
      <nav className="nav" aria-label="Chính">
        {groups.map(([title, links]) => (
          <div className="nav-group" key={title}>
            <h6>{title}</h6>
            {links.map(([url, name, Icon, badge]) => (
              <a
                key={url}
                href={"#" + url}
                className={
                  (url === "/" ? path === "#/" : path.startsWith("#" + url))
                    ? "on"
                    : ""
                }
                title={name}
              >
                <Icon size={18} />
                <span className="nav-label">{name}</span>
                {badge && <span className="new-badge">{badge}</span>}
                {url === "/flash" && due > 0 && (
                  <span className="due-badge">{due > 99 ? "99+" : due}</span>
                )}
              </a>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="streak-note">
          <Flame size={21} />
          <span>
            {streak ? `${streak} ngày giữ nhịp!` : "Bắt đầu chuỗi ngày mới"}
            <small>Mỗi ngày một bước tiến.</small>
          </span>
        </div>
        <a className="sidebar-cta" href="#/flash">
          <Sparkles size={15} /> Học một chút hôm nay <ChevronRight size={14} />
        </a>
        <div className="profile">
          <span>YOU</span>
          <div>
            Học theo nhịp của bạn<small>Tiến độ lưu trên thiết bị</small>
          </div>
          <span className="online-dot" />
        </div>
      </div>
    </>
  );
}

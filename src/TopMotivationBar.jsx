import React, { useState, useEffect } from "react";
import { Search, Flame, Beaker, Settings } from "lucide-react";
import { snapshot as cloudSnapshot } from "./cloud-sync.js";
import "./header.css";
import { currentStreak, status, dateKey, isDue } from "./model.js";
import { Sidebar } from "./Sidebar.jsx";
import { QuickNotes } from "./QuickNotes.jsx";
import { VoiceStatus } from "./VoiceSettings.jsx";
import { CloudSync } from "./CloudSync.jsx";
import { TodayTime } from "./StudyLog.jsx";
import { Ring, real, offLibrary } from "./shared.jsx";
import { activeWords, viewState } from "./trash.js";
const key = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
function stored() {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}
// Thanh trạng thái gọn kiểu iOS: chỉ icon + con số, nhãn nằm trong title/aria-label.
function DemoToggle({ demo }) {
  const [on, setOn] = useState(() => sessionStorage.getItem("ets-demo") === "true");
  useEffect(() => setOn(!!demo), [demo]);
  return (
    <button
      type="button"
      className={"global-lookup-trigger demo-top" + (on ? " on" : "")}
      aria-pressed={on}
      aria-label="Chế độ xem thử"
      title="Xem thử: dữ liệu mẫu, mô phỏng lịch 60 ngày. Tiến độ demo tách riêng dữ liệu thật."
      onClick={() => {
        const next = !on;
        sessionStorage.setItem("ets-demo", String(next));
        setOn(next);
        dispatchEvent(new CustomEvent("ets-demo-set", { detail: next }));
      }}
    >
      <Beaker size={16} />
    </button>
  );
}
// Đã đăng nhập Google (đồng bộ Drive) hay chưa.
function useSignedIn() {
  const [on, setOn] = useState(() => !!cloudSnapshot().user);
  useEffect(() => {
    const f = (e) => setOn(!!e.detail?.user);
    addEventListener("ets-cloud", f);
    return () => removeEventListener("ets-cloud", f);
  }, []);
  return on;
}
export function TopMotivationBar({ state, words, demo }) {
  const today = dateKey(),
    learned = new Set(state.activity?.[today]?.learned || []).size,
    target = state.plan?.days?.[today]?.length ?? 20,
    known = words.filter((w) => status(state.srs?.[w.id]) === "known").length,
    streak = currentStreak(state, today),
    signedIn = useSignedIn();
  // Đã đăng nhập thì không dùng chế độ xem thử: tắt nếu đang bật để không lẫn dữ liệu.
  useEffect(() => {
    if (signedIn && demo) {
      sessionStorage.setItem("ets-demo", "false");
      dispatchEvent(new CustomEvent("ets-demo-set", { detail: false }));
    }
  }, [signedIn, demo]);
  return (
    <div className="motivation-bar">
      <div className="breadcrumb">{demo && <em>DEMO</em>}</div>
      <div className="motivation-metrics hb">
        <div className="hb-group hb-tools" role="toolbar" aria-label="Công cụ">
          <QuickNotes />
          <button
            type="button"
            className="global-lookup-trigger"
            onClick={() => dispatchEvent(new CustomEvent("ets-lookup"))}
            aria-label="Tra từ (Ctrl/⌘ K)"
            title="Tra từ · Ctrl/⌘ K"
          >
            <Search size={17} />
          </button>
          {!signedIn && <DemoToggle demo={demo} />}
          <a className="global-lookup-trigger hb-settings" href="#/settings" aria-label="Cài đặt" title="Cài đặt: giọng đọc, âm thanh, âm nền">
            <Settings size={17} />
          </a>
        </div>
        <div className="hb-group hb-stats">
          <TodayTime />
          <span className={"streak-pill" + (streak ? " lit" : "")} title={`${streak} ngày liên tiếp`} aria-label={`${streak} ngày liên tiếp`}>
            <Flame size={16} fill="currentColor" />
            <b>{streak}</b>
            <i className="hb-unit">ngày</i>
          </span>
          <a
            className="daily-goal"
            href="#/flash?today=1"
            title="Mục tiêu hôm nay"
            aria-label={`Mục tiêu hôm nay ${learned}/${target}`}
            onClick={() => dispatchEvent(new CustomEvent("ets-resume-today"))}
          >
            <Ring value={target ? (learned / target) * 100 : 100} size={26} />
            <b>
              {learned}
              <i>/{target}</i>
            </b>
          </a>
          <div className="overall-mastery" title="Từ đã thuộc">
            <b>
              {known.toLocaleString("vi-VN")}
              <i>/{words.length.toLocaleString("vi-VN")}</i>
            </b>
            <div className="progress-track">
              <span className="known" style={{ width: `${words.length ? (known / words.length) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
        <CloudSync />
        <VoiceStatus />
      </div>
    </div>
  );
}
export function PersistentChrome({ area }) {
  // Từ trong thùng rác không tính vào số từ, lịch học và số từ đến hạn ôn.
  const fromStorage = () => {
    const st = stored();
    return { state: viewState(st, offLibrary), words: activeWords(real, st), demo: false };
  };
  const [snapshot, S] = useState(fromStorage);
  useEffect(() => {
    const update = (e) => S(e.detail);
    const reload = () => {
      if (
        !["#/vocab", "#/flash", "#/vquiz", "#/schedule", "#/mastery", "#/topics", "#/writing", "#/practice", "#/translate"].includes(
          location.hash.split("?")[0],
        )
      )
        S(fromStorage());
    };
    addEventListener("ets-progress", update);
    addEventListener("hashchange", reload);
    addEventListener("storage", reload);
    return () => {
      removeEventListener("ets-progress", update);
      removeEventListener("hashchange", reload);
      removeEventListener("storage", reload);
    };
  }, []);
  return area === "sidebar" ? (
    <Sidebar due={snapshot.words.filter((w) => isDue(w, snapshot.state)).length} />
  ) : (
    <TopMotivationBar {...snapshot} />
  );
}

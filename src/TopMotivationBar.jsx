import { activeSource } from "./SourceSwitcher.jsx";
import React, { useState, useEffect } from "react";
import {
  Search,
  Flame,
  ChevronRight,
  Check,
  BookOpen,
  Sun,
  ArrowUpRight,
} from "lucide-react";
import { currentStreak, status, dateKey, isDue } from "./model.js";
import { Sidebar } from "./Sidebar.jsx";
import { Ring, real } from "./shared.jsx";
const key = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
function stored() {
  try {
    return JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}
export function TopMotivationBar({ state, words, demo }) {
  const today = dateKey(),
    learned = new Set(state.activity?.[today]?.learned || []).size,
    target = state.plan?.days?.[today]?.length ?? 20,
    known = words.filter((w) => status(state.srs?.[w.id]) === "known").length,
    streak = currentStreak(state, today);
  return (
    <div className="motivation-bar">
      <div className="breadcrumb">
        <BookOpen size={15} />
        <span>{activeSource.label}</span>
        <ChevronRight size={13} />
        <b>Học mỗi ngày</b>
        {demo && <em>DEMO</em>}
      </div>
      <div className="motivation-metrics">
        <button
          className="global-lookup-trigger"
          onClick={() => dispatchEvent(new CustomEvent("ets-lookup"))}
          aria-label="Tra từ trong thư viện"
        >
          <Search size={15} />
          <span>Tra từ</span>
          <kbd>⌘ K</kbd>
        </button>
        <span className="streak-pill">
          <Flame size={19} fill="currentColor" />
          <b>{streak}</b>
          <span>ngày</span>
        </span>
        <a
          className="daily-goal"
          href="#/flash?today=1"
          title="Tiếp tục mục tiêu hôm nay"
          onClick={() => dispatchEvent(new CustomEvent("ets-resume-today"))}
        >
          <Ring value={target ? (learned / target) * 100 : 100} size={34} />
          <span>
            <b>
              {learned}
              <i>/{target}</i>
            </b>
            <small>Mục tiêu hôm nay</small>
          </span>
          <ArrowUpRight size={13} />
        </a>
        <div className="overall-mastery">
          <span>
            <b>{known.toLocaleString("vi-VN")}</b> /{" "}
            {words.length.toLocaleString("vi-VN")} <small>đã thuộc</small>
          </span>
          <div className="progress-track">
            <span
              className="known"
              style={{
                width: `${words.length ? (known / words.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
export function PersistentChrome({ area }) {
  const [snapshot, S] = useState(() => ({
    state: stored(),
    words: real,
    demo: false,
  }));
  useEffect(() => {
    const update = (e) => S(e.detail);
    const reload = () => {
      if (
        !["#/vocab", "#/flash", "#/vquiz", "#/schedule", "#/mastery"].includes(
          location.hash.split("?")[0],
        )
      )
        S({ state: stored(), words: real, demo: false });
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
    <Sidebar
      due={snapshot.words.filter((w) => isDue(w, snapshot.state)).length}
      streak={currentStreak(snapshot.state)}
    />
  ) : (
    <TopMotivationBar {...snapshot} />
  );
}

import { SourceNotice } from "./SourceSwitcher.jsx";
import { WordLookup } from "./WordLookup.jsx";
import { DropdownLayer } from "./DropdownLayer.jsx";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { BookOpen, ChevronLeft, Beaker } from "lucide-react";
import { rating, MOCK, demoState } from "./model.js";
import "./ui.css";
import "./redesign.css";
import { PersistentChrome } from "./TopMotivationBar.jsx";
import { today, real } from "./shared.jsx";
import { Vocabulary } from "./Vocabulary.jsx";
import { Setup, Flash } from "./Flash.jsx";
import { QuizSetup, Quiz } from "./Quiz.jsx";
import { Schedule } from "./Schedule.jsx";
import { Mastery } from "./Mastery.jsx";
const KEY = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
const empty = () => ({
  srs: {},
  ans: {},
  days: {},
  stars: {},
  notes: {},
  activity: {},
});
function load() {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) || "null") };
  } catch {
    return empty();
  }
}
function App() {
  const [demo, setDemo] = useState(
      () => sessionStorage.getItem("ets-demo") === "true",
    ),
    [data, setData] = useState(load),
    [demoData, setDemoData] = useState(() => demoState(today)),
    [route, setRoute] = useState(location.hash),
    [session, setSession] = useState(null),
    [notice, setNotice] = useState("");
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [route, session?.key]);
  const state = demo ? demoData : data,
    words = demo ? MOCK : real;
  const update = (fn) => {
    if (demo) setDemoData((s) => fn(s));
    else
      setData((s) => {
        const next = fn(s);
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          setNotice(
            "Không thể lưu tiến độ: bộ nhớ trình duyệt không khả dụng hoặc đã đầy.",
          );
        }
        return next;
      });
  };
  useEffect(() => {
    const f = () => {
      setRoute(location.hash);
      setSession(null);
      if (!demo) setData(load());
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, [demo]);
  const current = useRef({ state, words });
  current.current = { state, words };
  useEffect(() => {
    sessionStorage.setItem("ets-demo", String(demo));
    dispatchEvent(
      new CustomEvent("ets-progress", { detail: { state, words, demo } }),
    );
  }, [state, words, demo]);
  useEffect(() => {
    const resume = () => {
      const { state, words } = current.current;
      const ids = state.plan?.days?.[today];
      const done = state.activity?.[today]?.learned || [];
      const remaining = (
        ids
          ? words.filter((w) => ids.includes(w.id))
          : words.filter((w) => !state.srs[w.id]).slice(0, 20)
      ).filter((w) => !done.includes(w.id));
      setSession({ kind: "flash", words: remaining, key: crypto.randomUUID() });
    };
    addEventListener("ets-resume-today", resume);
    if (new URLSearchParams(route.split("?")[1]).has("today")) resume();
    return () => removeEventListener("ets-resume-today", resume);
  }, [route, demo]);
  const path = (route || "#/").split("?")[0];
  if (!["#/vocab", "#/flash", "#/vquiz", "#/schedule", "#/mastery"].includes(path))
    return null;
  const start = (kind, list) => {
    setSession({ kind, words: list, key: crypto.randomUUID() });
  };
  const record = (v, g, type = "learn") =>
    update((s) => {
      const a = s.activity?.[today] || { learned: [], reviews: 0, quiz: 0 };
      const learned =
        type === "learn" ? [...new Set([...a.learned, v.id])] : a.learned;
      return {
        ...s,
        xp: (s.xp || 0) + (g === 2 ? 15 : g === 1 ? 10 : 5),
        srs: { ...s.srs, [v.id]: rating(s.srs[v.id], g) },
        days: {
          ...s.days,
          [Math.floor(Date.now() / 864e5)]:
            (s.days?.[Math.floor(Date.now() / 864e5)] || 0) + 1,
        },
        activity: {
          ...s.activity,
          [today]: {
            learned,
            reviews: a.reviews + (type === "review" ? 1 : 0),
            reviewIds:
              type === "review"
                ? [...new Set([...(a.reviewIds || []), v.id])]
                : a.reviewIds || [],
            quiz: a.quiz + (type === "quiz" ? 1 : 0),
          },
        },
      };
    });
  return (
    <div className="edtech">
      {!session && <SourceNotice />}
      <div className="eyebrow">
        <BookOpen size={16} /> KHÔNG GIAN TỪ VỰNG{" "}
        <label className="demo-toggle">
          <input
            type="checkbox"
            checked={demo}
            onChange={(e) => {
              setDemo(e.target.checked);
              setSession(null);
            }}
          />
          <Beaker size={15} /> Xem thử 3.900 mục
        </label>
      </div>
      {demo && (
        <div className="banner">
          Không gian xem thử · 28 từ TOEIC mẫu đầy đủ thông tin, mở rộng thành
          3.900 thẻ để mô phỏng lịch học 60 ngày. Tiến độ demo tách riêng dữ
          liệu thật.
        </div>
      )}
      {notice && (
        <div role="alert" className="banner">
          {notice}
        </div>
      )}
      {session ? (
        <>
          <button className="back" onClick={() => setSession(null)}>
            <ChevronLeft size={16} /> Quay lại
          </button>
          {session.kind === "quiz" ? (
            <Quiz
              key={session.key}
              words={session.words}
              pool={words}
              record={record}
            />
          ) : (
            <Flash
              key={session.key}
              words={session.words}
              state={state}
              record={record}
              review={session.kind === "review"}
              next={() =>
                start(
                  "flash",
                  words
                    .filter((w) => !session.words.some((x) => x.id === w.id))
                    .slice(0, 20),
                )
              }
            />
          )}
        </>
      ) : path === "#/vocab" ? (
        <Vocabulary
          key={demo ? "demo" : "real"}
          words={words}
          state={state}
          update={update}
          start={start}
        />
      ) : path === "#/schedule" ? (
        <Schedule
          key={demo ? "demo" : "real"}
          words={words}
          state={state}
          update={update}
          start={start}
          demo={demo}
        />
      ) : path === "#/mastery" ? (
        <Mastery
          key={demo ? "demo" : "real"}
          words={words}
          state={state}
          update={update}
          start={start}
        />
      ) : path === "#/flash" ? (
        <Setup words={words} state={state} start={start} />
      ) : (
        <QuizSetup words={words} start={start} />
      )}
    </div>
  );
}
window.ETS_REACT = {
  dispose() {
    const host = document.getElementById("vocabulary-root");
    if (host?._root) {
      host._root.unmount();
      host._root = null;
    }
  },
  render() {
    const host = document.getElementById("vocabulary-root");
    if (host && !host._root) {
      host._root = createRoot(host);
      host._root.render(<App />);
    }
  },
};
for (const [selector, area] of [
  [".side", "sidebar"],
  ["#motivation-root", "top"],
]) {
  const host = document.querySelector(selector);
  if (host) createRoot(host).render(<PersistentChrome area={area} />);
}
window.ETS_REACT.render();
requestAnimationFrame(() => document.documentElement.classList.add("ets-ready"));

const utilitiesHost = document.createElement("div");
utilitiesHost.id = "ets-utilities";
document.body.appendChild(utilitiesHost);
createRoot(utilitiesHost).render(
  <>
    <WordLookup />
    <DropdownLayer />
  </>,
);

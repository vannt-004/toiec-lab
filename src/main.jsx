import { SourceNotice } from "./SourceSwitcher.jsx";
import { WordLookup } from "./WordLookup.jsx";
import { DropdownLayer } from "./DropdownLayer.jsx";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { finishPageTransition } from "./page-transition.js";
import { createPortal } from "react-dom";
import { BookOpen, ChevronLeft, Beaker, Trash2, Undo2, X } from "lucide-react";
import { rating, MOCK, demoState } from "./model.js";
import "./ui.css";
import "./redesign.css";
import "./theme.css";
import "./exam.css";
import "./pastel.css";
import { installSounds } from "./sound.js";
import { installAmbient } from "./ambient.js";
import { SoundSettings } from "./SoundSettings.jsx";
import { installElement } from "./element.js";
import { installElementMotion } from "./ElementMotion.jsx";
import { installCloudSync } from "./cloud-sync.js";
import { installAiKeySync } from "./ai-key-sync.js";
import { installStudyLog, result as logResult } from "./study-log.js";
installCloudSync();
installAiKeySync();
installStudyLog();
installSounds();
installAmbient();
window.ETS_SAY = (t) => sayWord(t);
installElement();
installElementMotion();
import { PersistentChrome } from "./TopMotivationBar.jsx";
import { today, real, offLibrary } from "./shared.jsx";
import { Vocabulary } from "./Vocabulary.jsx";
import { Flash } from "./Flash.jsx";
import { Study } from "./Study.jsx";
import { Quiz } from "./Quiz.jsx";
import { MatchGame, pickMatchWords } from "./MatchGame.jsx";
import "./cards.css";
import "./match.css";
import { Schedule } from "./Schedule.jsx";
import { PracticeHub } from "./Practice.jsx";
import Reading from "./Reading.jsx";
import { Listening } from "./Listening.jsx";
import { GrammarHub } from "./GrammarHub.jsx";
import { sayWord } from "./voice.js";
import "./reading.css";
import "./list-pages.css";
import { flagWords } from "./watch.js";
import { activeWords, viewState, withTrash } from "./trash.js";
import { Home } from "./Home.jsx";
import "./atlas.css";
import "./actions.css";
import "./realm.css";
import "./realm-card.css";
const KEY = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
const empty = () => ({
  srs: {},
  ans: {},
  days: {},
  stars: {},
  notes: {},
  activity: {},
  trash: {},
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
    [notice, setNotice] = useState(""),
    [toast, setToast] = useState(null);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [route, session?.key]);
  // raw = dữ liệu gốc đã lưu; state/words = phần còn ôn (đã loại từ trong thùng rác) cho mọi màn học.
  // Nút "Xem thử" nằm trên thanh trên cùng (TopMotivationBar) và bật/tắt qua sự kiện.
  useEffect(() => {
    const h = (e) => {
      setDemo(!!e.detail);
      setSession(null);
    };
    addEventListener("ets-demo-set", h);
    return () => removeEventListener("ets-demo-set", h);
  }, []);
  const raw = demo ? demoData : data,
    allWords = demo ? MOCK : real;
  const words = useMemo(() => activeWords(allWords, raw), [allWords, raw.trash]);
  const state = useMemo(() => viewState(raw, demo ? null : offLibrary), [raw, demo]);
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
  const updateRef = useRef(update);
  updateRef.current = update;
  // Bỏ từ vào / lấy từ ra khỏi thùng rác: các màn gửi sự kiện "ets-trash" (xem trash.js), ở đây lưu và báo "Hoàn tác".
  useEffect(() => {
    const onTrash = (e) => {
      const list = e.detail?.words || [];
      if (!list.length) return;
      const on = !!e.detail.on;
      updateRef.current((s) => withTrash(s, list.map((w) => w.id), on));
      const what = list.length === 1 ? "“" + list[0].w + "”" : list.length + " từ";
      setToast({
        key: Date.now(),
        text: on ? "Đã chuyển " + what + " vào thùng rác" : "Đã khôi phục " + what,
        undo: on ? list : null,
      });
    };
    addEventListener("ets-trash", onTrash);
    return () => removeEventListener("ets-trash", onTrash);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);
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
    if (new URLSearchParams(route.split("?")[1]).has("match")) {
      const { state, words } = current.current;
      setSession({ kind: "match", words: pickMatchWords(words, state), key: crypto.randomUUID() });
    }
    return () => removeEventListener("ets-resume-today", resume);
  }, [route, demo]);
  const path = (route || "#/").split("?")[0];
  const sec = path.split("/")[1];
  if (["grammar", "structures", "phrases", "patterns"].includes(sec))
    return <div className="edtech"><GrammarHub key={sec} kind={sec} /></div>;
  if (!["#/vocab", "#/flash", "#/vquiz", "#/schedule", "#/mastery", "#/topics", "#/reading", "#/writing", "#/practice", "#/translate", "#/listening", "#/settings", "#/sound"].includes(path))
    return null;
  if (path === "#/settings" || path === "#/sound") return <div className="edtech"><SoundSettings /></div>;
  if (path === "#/listening") return <div className="edtech"><Listening query={route.split("?")[1] || ""} /></div>;
  if (["#/practice", "#/translate", "#/writing"].includes(path))
    return <PracticeHub words={real} path={path} query={route.split("?")[1] || ""} />;
  const start = (kind, list) => {
    setSession({ kind, words: list, key: crypto.randomUUID() });
  };
  const record = (v, g, type = "learn") => {
    if (!demo) logResult("vocab", g > 0, { learn: "Học thẻ mới", review: "Ôn tập", quiz: "Trắc nghiệm" }[type] || null);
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
  };
  // Câu làm sai: mọi từ trong câu bị đánh dấu "chưa thuộc" (vào Cần ôn + danh sách cảnh báo).
  const flag = (list, sentence = "") => {
    if (!list.length) return;
    update((s) => ({
      ...s,
      srs: {
        ...s.srs,
        ...Object.fromEntries(list.map((w) => [w.id, rating(s.srs[w.id], 0)])),
      },
    }));
    if (!demo) flagWords(list.map((w) => w.id), sentence);
  };
  return (
    <div className="edtech">
      {!session && <SourceNotice />}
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
          {session.kind === "match" ? (
            <MatchGame
              key={session.key}
              words={session.words}
              state={state}
              record={record}
              flag={flag}
              onReplay={() => start("match", pickMatchWords(words, state))}
              onReview={(list) => start("flash", list)}
            />
          ) : session.kind === "quiz" ? (
            <Quiz
              key={session.key}
              words={session.words}
              pool={words}
              record={record}
              flag={flag}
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
      ) : ["#/vocab", "#/topics", "#/mastery"].includes(path) ? (
        <Vocabulary
          key={(demo ? "demo" : "real") + path + (new URLSearchParams(route.split("?")[1] || "").get("t") || "")}
          words={words}
          allWords={allWords}
          state={state}
          update={update}
          start={start}
        />
      ) : path === "#/reading" ? (
        <Reading words={words} query={route.split("?")[1] || ""} start={start} />
      ) : path === "#/schedule" ? (
        <Schedule
          key={demo ? "demo" : "real"}
          words={words}
          state={state}
          update={update}
          start={start}
          demo={demo}
        />
      ) : (
        <Study words={words} state={state} start={start} />
      )}
      {toast &&
        createPortal(
          <div className="trash-toast realm-pop" role="status" key={toast.key}>
            <Trash2 size={16} />
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  update((s) => withTrash(s, toast.undo.map((w) => w.id), false));
                  setToast(null);
                }}
              >
                <Undo2 size={14} /> Hoàn tác
              </button>
            )}
            <button type="button" className="trash-toast-x" aria-label="Đóng thông báo" onClick={() => setToast(null)}>
              <X size={14} />
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
}
window.ETS_REACT = {
  dispose() {
    const host = document.querySelector("#vocabulary-root, #home-root");
    if (host?._root) {
      host._root.unmount();
      host._root = null;
    }
  },
  render() {
    const host = document.querySelector("#vocabulary-root, #home-root");
    if (host && !host._root) {
      host._root = createRoot(host);
      host._root.render(host.id === "home-root" ? <Home /> : <App />);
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
finishPageTransition(); // gỡ màn chuyển cảnh (nếu vừa đổi bộ nội dung) khi app đã vẽ xong

const utilitiesHost = document.createElement("div");
utilitiesHost.id = "ets-utilities";
document.body.appendChild(utilitiesHost);
createRoot(utilitiesHost).render(
  <>
    <WordLookup />
    <DropdownLayer />
  </>,
);

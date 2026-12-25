import React, { useEffect, useRef } from "react";
import { Languages, PenLine } from "lucide-react";
import { Writing } from "./Writing.jsx";
import { Exam } from "./Exam.jsx";
import { RealmTabs } from "./Realm.jsx";
import "./translate.css";

// Nhóm Thủy: Luyện dịch / Luyện viết (chọn bằng hàng tab). Luyện đề (Hỏa) là màn thi riêng.
const MODES = [
  ["/translate", "Dịch", Languages],
  ["/writing", "Viết", PenLine],
];

// Luyện dịch là màn cũ (JS thuần) nên được nhúng vào vùng host này.
function LegacyHost({ mode, query }) {
  const ref = useRef();
  useEffect(() => {
    window.ETS_LEGACY_HOST = ref.current;
    window.ETS_LEGACY?.[mode]?.(Object.fromEntries(new URLSearchParams(query)));
    return () => {
      if (window.ETS_LEGACY_HOST === ref.current) window.ETS_LEGACY_HOST = null;
    };
  }, [mode, query]);
  // Bấm liên kết trỏ về đúng màn đang mở thì hash không đổi → tự quay về màn thiết lập.
  const onClick = (e) => {
    const a = e.target.closest("a[href]");
    if (a && a.getAttribute("href").split("?")[0] === "#/" + mode) {
      e.preventDefault();
      window.ETS_LEGACY?.[mode]?.({});
    }
  };
  return <div ref={ref} className="legacy-host" onClick={onClick} />;
}

export function PracticeHub({ words, path, query }) {
  const mode = path.replace("#/", "");
  if (mode === "practice") return <Exam key={query} query={query} />;
  // Bấm lại tab Dịch đang mở: hash không đổi → tự quay về màn thiết lập.
  const again = (e) => {
    if (mode === "translate" && e.target.closest('a[href="#/translate"]')) {
      e.preventDefault();
      window.ETS_LEGACY?.translate?.({});
    }
  };
  return (
    <>
      <div className="edtech rp ph-head" onClick={again}>
        <RealmTabs label="Dạng luyện tập" items={MODES.map(([url, label, icon]) => ({ key: url, label, icon, href: "#" + url, on: "#" + url === path }))} />
      </div>
      {mode === "writing" ? (
        <div className="edtech">
          <Writing words={words} />
        </div>
      ) : (
        <LegacyHost key={mode} mode={mode} query={query} />
      )}
    </>
  );
}

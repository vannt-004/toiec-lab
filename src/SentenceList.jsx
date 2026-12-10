import React, { useMemo } from "react";
import { sentenceIndex } from "./sentences.js";

export function SentenceList({ word, limit = 4, blank = false }) {
  const list = useMemo(() => sentenceIndex().find(word, limit), [word, limit]);
  if (!list.length)
    return <p className="sent-empty">Chưa có câu nào trong đề chứa đúng từ này.</p>;
  return (
    <ul className="sent-list">
      {list.map((s, i) => (
        <li key={i}>
          <p>
            {s.before}
            {blank ? <b className="blank-word">_____</b> : <mark>{s.match}</mark>}
            {s.after}
          </p>
          <small>{s.src}</small>
        </li>
      ))}
    </ul>
  );
}

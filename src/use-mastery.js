import { useEffect, useMemo, useState } from "react";
import { buildQuestionIndex, computeExposure, masteryScore, levelOf } from "./exposure.js";
let cache = { data: null, index: null };
const questionIndex = () => {
  const data = window.DATA;
  if (cache.data !== data) cache = { data, index: buildQuestionIndex(data?.tests || []) };
  return cache.index;
};
const EMPTY = new Map();
// Trả về hàm tra cứu { score, level, q, ok, tries } theo từ.
// Phần quét đề chạy sau khi giao diện đã vẽ (fn.ready = false cho tới lúc xong) nên không gây giật.
export function useMastery(words, state) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let dead = false;
    const id = setTimeout(() => {
      if (!dead) setStats(computeExposure(questionIndex(), words, state.ans || {}));
    }, 40);
    return () => {
      dead = true;
      clearTimeout(id);
    };
  }, [words, state.ans]);
  return useMemo(() => {
    const src = stats || EMPTY;
    const fn = (w) => {
      const e = src.get(w.id) || { q: 0, ok: 0, tries: 0, points: 0 };
      const fixed = state.mastery?.[w.id]; // chỉ chế độ xem thử có điểm cố định (model.js demoState)
      const score = fixed ?? masteryScore(state.srs?.[w.id], e);
      return { score, level: levelOf(score), ...e };
    };
    fn.ready = !!stats;
    return fn;
  }, [stats, state.srs, state.mastery]);
}

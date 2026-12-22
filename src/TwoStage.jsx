import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Two from "two.js";
import { buildDialogue, dialogueLayout } from "./stage/dialogue.js";
import { buildPassage, passageLayout } from "./stage/passage.js";
import { illustLook } from "./Illust.jsx";

// Sân khấu mô phỏng bằng Two.js cho bài đọc / hội thoại, cùng phong cách phẳng với ảnh tĩnh (Illust).
// - Hội thoại (stage/dialogue.js): hai nhân vật, mỗi câu thoại diễn 1–2 hoạt cảnh giữa hai người.
// - Đoạn văn (stage/passage.js): người dẫn + bảng trình chiếu, mỗi câu trong đoạn diễn một hoạt cảnh trên bảng.
// Props thay đổi (đoạn/câu đang diễn, đang nói hay không) được đọc qua ref trong vòng lặp vẽ.

export default function TwoStage({ kind, title = "", hue, label, count, state, onSeek }) {
  const host = useRef(null);
  const st = useRef(state);
  st.current = state;
  const live = useRef(null); // { step, L } của cảnh đang chạy — để bấm thanh tiến trình mà tua
  const seek = useRef(onSeek);
  seek.current = onSeek;
  // bề rộng thật của khung: hội thoại đổi bố cục/scale theo nó (làm tròn 8px để không dựng lại liên tục)
  const [px, setPx] = useState(0);
  useLayoutEffect(() => {
    const el = host.current;
    const measure = () => setPx(Math.round(el.clientWidth / 8) * 8);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!px) return;
    const L = kind === "dialogue" ? dialogueLayout(px) : passageLayout(px);
    const two = new Two({ width: L.W, height: L.H, autostart: true, type: Two.Types.svg });
    two.appendTo(host.current);
    const svg = two.renderer.domElement;
    svg.setAttribute("viewBox", `0 0 ${L.W} ${L.H}`);
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.style.display = "block";
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const look = illustLook(title, hue);
    const step = kind === "dialogue" ? buildDialogue(two, L, st, count, look, reduce) : buildPassage(two, L, st, count, look, label, reduce);
    live.current = { step, L };
    const t0 = performance.now();
    two.bind("update", () => step(reduce ? 0 : (performance.now() - t0) / 1000));
    return () => {
      live.current = null;
      two.pause();
      two.unbind("update");
      two.clear();
      svg.remove();
    };
  }, [kind, title, hue, label, count, px]);
  // bấm vào một đoạn của thanh tiến trình (vẽ trong SVG) → tua tới bước đó
  const click = (e) => {
    const c = live.current;
    if (!c?.step.hit) return;
    const r = host.current.getBoundingClientRect();
    const i = c.step.hit(((e.clientX - r.left) / r.width) * c.L.W, ((e.clientY - r.top) / r.height) * c.L.H);
    if (i >= 0) seek.current?.(i);
  };
  return <div className="rd-stage" ref={host} onClick={click} aria-hidden="true" />;
}

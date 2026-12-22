import React, { useEffect, useMemo, useRef } from "react";
import Two from "two.js";
import { circle, rect, solid, group } from "./stage/theme.js";
import { buildAction } from "./stage/actions.js";
import { planWord } from "./stage/vocab.js";
import { illustLook } from "./Illust.jsx";

// Khung hình động nhỏ trên mặt sau thẻ ghi nhớ: cùng phong cách phẳng với sân khấu bài đọc.
// Hoạt cảnh chọn theo nghĩa của từ (planWord); từ không có hình hợp nghĩa thì không hiện khung.
// Diễn lại mỗi lần lật thẻ; bấm vào khung để xem lại. File này tải lười (Two.js nặng) từ Flash.jsx.
const W = 240,
  H = 160;
const hueOf = (s) => ([...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 12) * 30;

export default function WordStage({ word, active }) {
  const plan = useMemo(() => planWord(word), [word.w, word.vi]);
  const host = useRef(null);
  const replay = useRef(null);
  useEffect(() => {
    if (!active || !plan) return;
    const two = new Two({ width: W, height: H, autostart: true, type: Two.Types.svg });
    two.appendTo(host.current);
    const svg = two.renderer.domElement;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    Object.assign(svg.style, { width: "100%", height: "auto", display: "block" });
    const { p } = illustLook(word.w, hueOf(word.w));
    // nền: màu nền, hai đốm trôi chậm, dải sàn
    const blobs = [
      [36, 30, 34, p.c1],
      [206, 44, 26, p.cool],
    ].map(([x, y, r, c]) => Object.assign(solid(circle(x, y, r), c, 0.55), { base: [x, y] }));
    two.add(group(solid(rect(W / 2, H / 2, W, H), p.bg), ...blobs, solid(rect(W / 2, H - 13, W, 26), p.c1, 0.7)));
    const stage = new Two.Group();
    two.add(stage);
    let act = null,
      t0 = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = () => {
      // remove() không đối số sẽ gỡ chính group khỏi cảnh → chỉ gọi khi có con
      if (stage.children.length) stage.remove(...stage.children);
      act = buildAction(plan, p, { text: `${word.w} ${word.ex || ""}`, word, sp: null, other: null, dir: 1, tableY: H - 26 });
      if (act.g) {
        const wrap = group(act.g);
        wrap.translation.set(W / 2, 70);
        wrap.scale = 1.3;
        stage.add(wrap);
      }
      t0 = performance.now();
    };
    replay.current = start;
    start();
    two.bind("update", () => {
      const t = (performance.now() - t0) / 1000;
      act?.update(reduce ? 99 : t);
      if (!reduce) blobs.forEach((b, i) => b.translation.set(b.base[0] + Math.sin(t / 2.6 + i * 2) * 6, b.base[1] + Math.cos(t / 3.4 + i) * 4));
    });
    return () => {
      replay.current = null;
      two.pause();
      two.unbind("update");
      two.clear();
      svg.remove();
    };
  }, [word.w, plan, active]);
  if (!plan) return null;
  return (
    <button
      type="button"
      className="wd-stage"
      ref={host}
      onClick={() => replay.current?.()}
      title="Xem lại hình động"
      aria-label={`Hình minh hoạ cho ${word.w} — bấm để xem lại`}
    />
  );
}

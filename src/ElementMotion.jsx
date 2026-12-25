// Bấm nút chính: hạt của hành bắn từ viền nút ra ngoài một lần rồi tắt. Không có hiệu ứng lặp trên card hay nút.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { createPortal } from "react-dom";
import { LottieLight } from "lottie-react";
import { BURST_PAD, burstScene } from "./element-motion-data.js";
import "./element-motion.css";

const PRIMARY = ":is(.btn, .primary, .ls-primary, .lx-primary, .wr-primary, .gg-btn):not(.ghost)";
const SCOPE = "#view, #motivation-root, dialog";
const still = matchMedia("(prefers-reduced-motion: reduce)");

function measure(host) {
  const s = getComputedStyle(host), w = host.offsetWidth, h = host.offsetHeight;
  const radii = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius]
    .map((r) => (r.endsWith("%") ? (parseFloat(r) / 100) * Math.min(w, h) : parseFloat(r) || 0));
  return { w, h, radii };
}

function Burst({ el, slot, onDone }) {
  // Mỗi lần bấm một bản dữ liệu riêng: lottie-web ghi đè lên dữ liệu khi dựng.
  const data = useMemo(() => burstScene(el, slot), [el, slot]);
  const player = useRef(null);
  return (
    <LottieLight
      lottieRef={player}
      as="el-lt"
      src={data}
      autoplay
      loop={false}
      rendererSettings={{ preserveAspectRatio: "none" }}
      // Chạy đúng 30 khung/giây của file thay vì nội suy theo tần số màn hình.
      subscriptions={{ ready: () => player.current?.animationItem?.setSubframe(false), complete: onDone }}
    />
  );
}

let seq = 0;
function ElementMotion() {
  const [bursts, setBursts] = useState([]);
  useEffect(() => {
    const press = (e) => {
      const hit = e.target instanceof Element && e.target.closest(PRIMARY);
      if (!hit || hit.disabled || !hit.closest(SCOPE) || still.matches) return;
      const r = hit.getBoundingClientRect(), el = document.documentElement.dataset.el || "kim";
      const burst = { key: ++seq, el, x: r.left, y: r.top, slot: measure(hit), into: hit.closest("dialog[open]") || document.body };
      setBursts((list) => [...list.slice(-3), burst]);
    };
    addEventListener("click", press, true);
    return () => removeEventListener("click", press, true);
  }, []);
  const end = (key) => () => setBursts((list) => list.filter((b) => b.key !== key));
  return bursts.map((b) =>
    createPortal(
      <el-motion style={{ left: b.x - BURST_PAD, top: b.y - BURST_PAD, width: b.slot.w + BURST_PAD * 2, height: b.slot.h + BURST_PAD * 2 }} aria-hidden="true">
        <Burst el={b.el} slot={b.slot} onDone={end(b.key)} />
      </el-motion>,
      b.into,
      b.key,
    ),
  );
}

export function installElementMotion() {
  const node = document.createElement("div");
  node.hidden = true;
  document.body.append(node);
  createRoot(node).render(<ElementMotion />);
}

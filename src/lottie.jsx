// Minh hoạ Lottie (LottieFiles, giấy phép Lottie Simple License) cho Ngũ hành.
// Hai chế độ:
//  - loop: phát lặp (ngọn lửa…)
//  - progress (0..1): tua tới khung tương ứng. Lần đầu hiện, hình "mọc" từ đầu tới mức hiện tại;
//    khi progress đổi, chạy tiếp từ mức cũ tới mức mới. `range` giới hạn đoạn khung dùng cho tiến độ,
//    `done` là đoạn phát lặp khi đạt 100%.
// `viewBox` ("x y w h" theo toạ độ file) cắt bớt khoảng trống quanh hình.
// Dùng bản lottie_light (không chạy expression trong file JSON) và tải lười cả thư viện lẫn từng file.
import React, { useEffect, useRef } from "react";

let libPromise;
const lib = () => (libPromise ??= import("lottie-web/build/player/lottie_light").then((m) => m.default || m));
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const ASSETS = {
  tree: () => import("./assets/lottie/tree.json"),
  flame: () => import("./assets/lottie/flame.json"),
  water: () => import("./assets/lottie/water.json"),
};

// Gắn một animation vào phần tử DOM (dùng được cả ngoài React). Trả về bộ điều khiển.
export function mountLottie(el, name, { loop = false, progress = null, range = [0, 1], done = null, growMs = 1400, viewBox } = {}) {
  let anim, dead = false, cur = 0, pending = progress;
  const frameAt = (p) => {
    const t = anim.totalFrames - 1;
    return Math.round(t * (range[0] + (range[1] - range[0]) * Math.min(1, Math.max(0, p))));
  };
  const go = (p, ms) => {
    if (!anim) return void (pending = p);
    const to = frameAt(p);
    anim.removeEventListener("complete", onDone);
    if (reduced() || ms === 0 || to === cur) {
      anim.goToAndStop(to, true);
      cur = to;
    } else {
      const secs = Math.abs(to - cur) / anim.frameRate;
      anim.loop = false;
      anim.setSpeed(Math.max(0.5, secs / (ms / 1000)));
      anim.playSegments([cur, to], true);
      cur = to;
    }
    if (done && p >= 1) anim.addEventListener("complete", onDone);
  };
  function onDone() {
    if (!anim || dead || reduced()) return;
    const t = anim.totalFrames - 1;
    anim.removeEventListener("complete", onDone);
    anim.setSpeed(1);
    anim.loop = true;
    anim.playSegments([Math.round(t * done[0]), Math.round(t * done[1])], true);
  }
  Promise.all([lib(), ASSETS[name]()]).then(([lottie, mod]) => {
    if (dead) return;
    anim = lottie.loadAnimation({
      container: el,
      renderer: "svg",
      loop,
      autoplay: false,
      // bản sao: lottie ghi đè lên dữ liệu khi dựng
      animationData: JSON.parse(JSON.stringify(mod.default || mod)),
      rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: true, ...(viewBox && { viewBoxSize: viewBox }) },
    });
    anim.addEventListener("DOMLoaded", () => {
      if (dead) return;
      if (loop) reduced() ? anim.goToAndStop(0, true) : anim.play();
      else {
        anim.goToAndStop(0, true);
        go(pending ?? 1, growMs);
      }
    });
  });
  return {
    set: (p) => go(p, 900),
    destroy() {
      dead = true;
      anim?.destroy();
    },
  };
}

export function Lottie({ name, progress = null, loop = false, range, done, className = "", label, growMs, viewBox }) {
  const box = useRef(), ctl = useRef();
  useEffect(() => {
    ctl.current = mountLottie(box.current, name, { loop, progress, range, done, growMs, viewBox });
    return () => ctl.current.destroy();
  }, [name, loop]);
  useEffect(() => {
    if (progress != null) ctl.current?.set(progress);
  }, [progress]);
  return <div ref={box} className={"lt " + className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

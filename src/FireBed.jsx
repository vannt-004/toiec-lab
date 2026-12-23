// Hỏa · Lò lửa ở đáy bảng câu hỏi: mỗi câu đã làm châm thêm lửa.
//  - Ngọn lửa Lottie lớn dần theo heat (= tỉ lệ câu đã làm); quá 1/3 bài thì hai ngọn bên cạnh bén theo.
//  - Tàn lửa PixiJS (WebGL, hoà màu cộng) bay lên khắp bảng, dày và cao dần theo heat;
//    mỗi lần làm thêm một câu bắn ra một chùm tia lửa.
import React, { useEffect, useRef } from "react";
import { Lottie } from "./lottie.jsx";
import "./exam-fire.css";

export const heatLevel = (h) => (h >= 1 ? 4 : h >= 0.66 ? 3 : h >= 0.33 ? 2 : h > 0 ? 1 : 0);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// màu tàn lửa theo tuổi: trắng vàng → cam → đỏ
const COLORS = [0xfff3b0, 0xffc94d, 0xff8a2a, 0xf24a2a, 0xc81e3a];
const colorAt = (t) => COLORS[Math.min(COLORS.length - 1, Math.floor(t * COLORS.length))];

function glowTexture(Texture) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,0.85)");
  r.addColorStop(0.6, "rgba(255,255,255,0.22)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return Texture.from(c);
}

// Hệ hạt: trả về { setHeat, burst, destroy }.
async function startEmbers(host, heatRef) {
  const PIXI = await import("pixi.js");
  const app = new PIXI.Application();
  await app.init({ backgroundAlpha: 0, resizeTo: host, antialias: false, resolution: 1, powerPreference: "low-power" });
  app.ticker.maxFPS = 40;
  if (!host.isConnected) {
    app.destroy({ removeView: true });
    return null;
  }
  host.append(app.canvas);
  const tex = glowTexture(PIXI.Texture);
  const layer = new PIXI.Container();
  app.stage.addChild(layer);
  const pool = [], live = [];
  const make = () => {
    const s = pool.pop() || new PIXI.Sprite(tex);
    s.anchor.set(0.5);
    s.blendMode = "add";
    layer.addChild(s);
    return s;
  };
  const spawn = (x, y, fast) => {
    const s = make();
    const h = heatRef.current;
    s.x = x;
    s.y = y;
    s.vx = (Math.random() - 0.5) * (fast ? 5 : 0.8);
    s.vy = -(fast ? 3 + Math.random() * 5 : 0.8 + Math.random() * (1.2 + h * 2.4));
    s.life = 0;
    s.max = (fast ? 40 : 90 + h * 160) * (0.6 + Math.random() * 0.6);
    s.size = (fast ? 0.16 : 0.12 + h * 0.18) * (0.6 + Math.random() * 0.8);
    s.wob = Math.random() * 6.28;
    live.push(s);
  };
  let acc = 0;
  app.ticker.add((t) => {
    const dt = t.deltaTime, W = app.screen.width, H = app.screen.height, h = heatRef.current;
    acc += dt * (h > 0 ? 0.08 + h * 0.9 : 0.03);
    while (acc >= 1) {
      acc -= 1;
      spawn(W * (0.2 + Math.random() * 0.6), H - 30 - Math.random() * 30, false);
    }
    for (let i = live.length - 1; i >= 0; i--) {
      const s = live[i];
      s.life += dt;
      const k = s.life / s.max;
      if (k >= 1) {
        live.splice(i, 1);
        layer.removeChild(s);
        pool.push(s);
        continue;
      }
      s.wob += 0.06 * dt;
      s.x += (s.vx + Math.sin(s.wob) * 0.35) * dt;
      s.y += s.vy * dt;
      s.vy *= 0.995;
      s.tint = colorAt(k);
      s.alpha = (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) * (0.55 + h * 0.45);
      s.scale.set(s.size * (1 - k * 0.6));
    }
  });
  return {
    burst() {
      const W = app.screen.width, H = app.screen.height;
      for (let i = 0; i < 26; i++) spawn(W * (0.35 + Math.random() * 0.3), H - 40, true);
    },
    destroy: () => app.destroy({ removeView: true }, { children: true }),
  };
}

export function FireBed({ heat, count }) {
  const sky = useRef(), heatRef = useRef(heat), fx = useRef(null), last = useRef(count);
  heatRef.current = heat;
  useEffect(() => {
    if (reduced()) return;
    let dead = false, sys = null;
    startEmbers(sky.current, heatRef).then((s) => {
      if (dead) s?.destroy();
      else fx.current = sys = s;
    });
    return () => {
      dead = true;
      sys?.destroy();
      fx.current = null;
    };
  }, []);
  useEffect(() => {
    if (count > last.current) fx.current?.burst();
    last.current = count;
  }, [count]);
  return (
    <div className="fb" style={{ "--heat": heat }} aria-hidden="true">
      <div className="fb-glow" />
      <div className="fb-sky" ref={sky} />
      <div className="fb-hearth">
        <Lottie name="flame" loop className="fb-flame fb-l" />
        <Lottie name="flame" loop className="fb-flame fb-r" />
        <Lottie name="flame" loop className="fb-flame main" />
      </div>
    </div>
  );
}

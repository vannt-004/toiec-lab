import Two from "two.js";
import { circle, ellipse, rrect, rect, path, solid, group, text, fit, measure, qpts, k01, outCubic, outBack, inOut } from "./theme.js";
import { stroke, pop, at, arcPts, token } from "./kit.js";

// Hoạt cảnh "khái niệm" cho từ trừu tượng trên thẻ ghi nhớ (chọn trong vocab.js):
// tăng / giảm / kết nối / chọn / điều chỉnh / quan sát / lặp lại / bắt đầu / kết thúc / di chuyển / cảm xúc /
// suy nghĩ / nói / bảo vệ / chất lượng / cho tặng / so sánh / nhân quả / thời điểm / số lượng / vị trí / người /
// dễ dàng / bền bỉ — và "word": chữ động (gõ ra từng chữ) cho từ không thuộc nhóm nào.
// Cùng quy ước với props.js: vẽ trong ô ~120×120 quanh (0,0), diễn theo τ (giây), dùng bảng màu p của bài.

const V = (x, y) => new Two.Vector(x, y);
const rise = (g, τ, start = 0, dur = 0.5, from = 30) => {
  const e = outCubic(k01(τ, start, dur));
  g.translation.y = (g.baseY || 0) + from * (1 - e);
  g.opacity = e;
};
// mũi tên từ (x1,y1) tới (x2,y2)
const arrow = (x1, y1, x2, y2, color, w = 5) => {
  const a = Math.atan2(y2 - y1, x2 - x1),
    h = w * 2.2;
  const head = solid(
    path(
      [
        [x2, y2],
        [x2 - h * Math.cos(a - 0.5), y2 - h * Math.sin(a - 0.5)],
        [x2 - h * Math.cos(a + 0.5), y2 - h * Math.sin(a + 0.5)],
      ],
      true,
    ),
    color,
  );
  return group(stroke(path([[x1, y1], [x2 - Math.cos(a) * h * 0.6, y2 - Math.sin(a) * h * 0.6]]), color, w), head);
};
// ngôi sao 5 cánh
const starShape = (r, color) =>
  solid(path(Array.from({ length: 10 }, (_, i) => [Math.cos(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), Math.sin(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]), true), color);
// trái tim
const heartShape = (s, color) =>
  solid(path([[0, 14 * s], ...qpts([0, 14 * s], [-22 * s, -2 * s], [-12 * s, -12 * s], 6), ...qpts([-12 * s, -12 * s], [-3 * s, -18 * s], [0, -6 * s], 5), ...qpts([0, -6 * s], [3 * s, -18 * s], [12 * s, -12 * s], 5), ...qpts([12 * s, -12 * s], [22 * s, -2 * s], [0, 14 * s], 6)], true), color);
const loop = (τ, period) => (τ % period) / period;

export const CONCEPTS = {
  // tăng / mở rộng: khối nhỏ phình to, bốn mũi tên toả ra góc
  grow(p) {
    const ghost = stroke(rrect(0, 0, 26, 26, 6), p.c3, 2);
    ghost.dashes = [4, 4];
    const box = solid(rrect(0, 0, 26, 26, 6), p.c2);
    box.scale = 1;
    const arrows = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => {
      const a = arrow(sx * 27, sy * 27, sx * 42, sy * 42, p.warm, 4);
      a.dir = [sx, sy];
      return a;
    });
    return {
      g: group(ghost, box, ...arrows),
      update(τ) {
        box.scale = Math.max(0.001, 1 + 1.25 * outBack(k01(τ, 0.3, 0.9)));
        arrows.forEach((a) => {
          const e = outCubic(k01(τ, 0.5, 0.6));
          a.opacity = e;
          const d = 4 * e + (τ > 1.2 ? Math.sin(τ * 4) * 2 : 0);
          a.translation.set(a.dir[0] * d, a.dir[1] * d);
        });
      },
    };
  },

  // giảm: khối to co lại trong khung nét đứt, mũi tên chỉ vào trong
  shrink(p) {
    const ghost = stroke(rrect(0, 0, 70, 70, 12), p.c3, 2);
    ghost.dashes = [5, 5];
    const box = solid(rrect(0, 0, 70, 70, 12), p.c2);
    const arrows = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => arrow(sx * 46, sy * 46, sx * 30, sy * 30, p.warm, 4));
    return {
      g: group(ghost, box, ...arrows),
      update(τ) {
        box.scale = Math.max(0.001, 1 - 0.62 * inOut(k01(τ, 0.3, 1)));
        arrows.forEach((a, i) => {
          a.opacity = k01(τ, 0.2 + i * 0.05, 0.3);
          a.scale = 1 - (τ > 1.3 ? Math.abs(Math.sin(τ * 3)) * 0.12 : 0);
        });
      },
    };
  },

  // kết nối / liên quan: hai nút, dây nối tự vẽ, chấm sáng chạy qua lại
  link(p) {
    const pts = qpts([-42, 8], [0, -26], [42, 8], 20);
    pts.unshift([-42, 8]);
    const wire = stroke(path(pts), p.c3, 5);
    const a = group(solid(circle(-42, 8, 17), p.c2), solid(circle(-42, 8, 7), "#fff"));
    const b = group(solid(circle(42, 8, 17), p.warm), solid(circle(42, 8, 7), "#fff"));
    const dot = solid(circle(0, 0, 5), p.ink);
    return {
      g: group(wire, a, b, dot),
      update(τ) {
        pop(a, k01(τ, 0, 0.4));
        pop(b, k01(τ, 0.2, 0.4));
        wire.ending = inOut(k01(τ, 0.4, 0.7));
        const f = τ > 1.1 ? 0.5 - 0.5 * Math.cos(((τ - 1.1) * Math.PI) / 1.2) : 0;
        const [x, y] = at(pts, f);
        dot.translation.set(x, y);
        dot.opacity = τ > 1.1 ? 1 : 0;
      },
    };
  },

  // chọn lựa: ba thẻ, con trỏ chạy tới, thẻ giữa nhấc lên đổi màu + dấu ✓
  pick(p) {
    const cards = [-40, 0, 40].map((x) => {
      const c = group(solid(rrect(0, 0, 32, 42, 7), "#fff"), solid(rrect(0, -8, 18, 4, 2), p.c1), solid(rrect(0, 2, 14, 4, 2), p.c1));
      c.translation.set(x, 8);
      return c;
    });
    const chosen = solid(rrect(0, 0, 32, 42, 7), p.warm);
    chosen.opacity = 0;
    cards[1].add(chosen);
    const tick = stroke(path([[-8, 0], [-2, 7], [9, -7]]), "#fff", 4);
    cards[1].add(tick);
    const cursor = solid(path([[0, 0], [0, 20], [5, 15], [9, 24], [13, 22], [9, 14], [16, 14]], true), p.ink);
    return {
      g: group(...cards, cursor),
      update(τ) {
        cards.forEach((c, i) => pop(c, k01(τ, i * 0.12, 0.4)));
        const e = inOut(k01(τ, 0.5, 0.7));
        cursor.translation.set(50 - 46 * e, 50 - 30 * e);
        cursor.opacity = k01(τ, 0.4, 0.2) * (1 - k01(τ, 1.9, 0.3));
        const s = outBack(k01(τ, 1.2, 0.4));
        cards[1].translation.y = 8 - 14 * s;
        cards[1].scale = 1 + 0.15 * s;
        chosen.opacity = k01(τ, 1.2, 0.2);
        tick.ending = k01(τ, 1.35, 0.3);
        cards[0].opacity = cards[2].opacity = τ > 1.2 ? 1 - 0.45 * k01(τ, 1.2, 0.3) : cards[0].opacity;
      },
    };
  },

  // điều chỉnh / cân bằng: ba thanh trượt, núm trượt tới vị trí rồi nhún
  adjust(p) {
    const rows = [-26, 0, 26].map((y, i) => {
      const track = solid(rrect(0, y, 96, 8, 4), "#fff");
      const fill = solid(rrect(-48, y, 1, 8, 4), p.c2);
      const knob = group(solid(circle(0, 0, 10), [p.c3, p.warm, p.ink][i]), solid(circle(0, 0, 4), "#fff"));
      knob.translation.set(-48, y);
      return { track, fill, knob, y, to: [20, -14, 34][i] };
    });
    return {
      g: group(...rows.flatMap((r) => [r.track, r.fill, r.knob])),
      update(τ) {
        rows.forEach((r, i) => {
          const e = outBack(k01(τ, 0.2 + i * 0.2, 0.7));
          const x = -48 + (r.to + 48) * e + (τ > 1.6 ? Math.sin(τ * 2 + i) * 4 : 0);
          r.knob.translation.x = x;
          r.fill.width = Math.max(1, x + 48);
          r.fill.translation.x = -48 + (x + 48) / 2;
          r.knob.opacity = r.track.opacity = k01(τ, i * 0.1, 0.3);
        });
      },
    };
  },

  // quan sát / tìm kiếm: kính lúp quét qua các dòng, chấm sáng trong tròng kính
  look(p) {
    const lines = [-24, -6, 12, 30].map((y, i) => solid(rrect(-6, y, i === 3 ? 60 : 92, 7, 3.5), "#fff"));
    const found = solid(rrect(14, 12, 30, 7, 3.5), p.warm);
    const lens = group(stroke(circle(0, 0, 19), p.ink, 6), solid(circle(0, 0, 16), "#fff", 0.35), stroke(path([[14, 14], [30, 30]]), p.ink, 8));
    return {
      g: group(...lines, found, lens),
      update(τ) {
        lines.forEach((l, i) => (l.opacity = k01(τ, i * 0.08, 0.3)));
        const f = loop(Math.max(0, τ - 0.3), 3);
        const x = -40 + 80 * (0.5 - 0.5 * Math.cos(f * 2 * Math.PI)),
          y = -14 + Math.sin(f * 4 * Math.PI) * 18;
        lens.translation.set(x, y);
        lens.opacity = k01(τ, 0.2, 0.3);
        found.opacity = τ > 1 ? 0.6 + 0.4 * Math.sin(τ * 5) : 0;
      },
    };
  },

  // lặp lại / liên tục: hai mũi tên cong đuổi nhau thành vòng tròn
  repeat(p) {
    const arc = (a0, color) => {
      const pts = arcPts(0, 0, 36, a0, a0 + 2.4, 16);
      const [x, y] = pts[pts.length - 1];
      const a = a0 + 2.4 + Math.PI / 2;
      return group(stroke(path(pts), color, 8), solid(path([[x + Math.cos(a) * 12, y + Math.sin(a) * 12], [x + Math.cos(a - 2.2) * 11, y + Math.sin(a - 2.2) * 11], [x + Math.cos(a + 2.2) * 11, y + Math.sin(a + 2.2) * 11]], true), color));
    };
    const wheel = group(arc(0, p.c3), arc(Math.PI, p.warm));
    const hub = solid(circle(0, 0, 9), p.c2);
    return {
      g: group(wheel, hub),
      update(τ) {
        pop(wheel, k01(τ, 0, 0.5));
        pop(hub, k01(τ, 0.2, 0.4));
        wheel.rotation = τ * 2.4;
      },
    };
  },

  // bắt đầu / thành lập / mới: lá cờ kéo lên đỉnh cột, tia sáng bung ra
  start(p) {
    const pole = solid(rrect(-24, 4, 6, 92, 3), p.ink);
    const base = solid(rrect(-24, 50, 34, 8, 4), p.c3);
    const flag = solid(path([[0, 0], [52, 0], ...qpts([52, 0], [40, 12], [52, 24], 5), [0, 24]], true), p.warm);
    const fl = group(flag);
    const rays = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      const r = stroke(path([[Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 20, Math.sin(a) * 20]]), p.c3, 3);
      return r;
    });
    const burst = group(...rays);
    burst.translation.set(-24, -46);
    return {
      g: group(burst, pole, base, fl),
      update(τ) {
        pole.opacity = base.opacity = k01(τ, 0, 0.3);
        const e = outCubic(k01(τ, 0.3, 1));
        fl.translation.set(-21, 30 - 70 * e);
        fl.scale = V(1, 1 + Math.sin(τ * 6) * 0.06);
        fl.opacity = k01(τ, 0.3, 0.2);
        const b = k01(τ, 1.2, 0.5);
        burst.opacity = b > 0 && b < 1 ? 1 - b : 0;
        burst.scale = 0.6 + b * 1.2;
      },
    };
  },

  // kết thúc / hoàn tất / hủy: người chạy tới vạch đích ô cờ
  finish(p) {
    const flag = group();
    for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) flag.add(solid(rect(c * 10, r * 10, 10, 10), (r + c) % 2 ? "#fff" : p.ink));
    flag.translation.set(30, -26);
    const post = solid(rrect(30, 8, 4, 80, 2), p.ink);
    const track = solid(rrect(-6, 44, 110, 6, 3), "#fff");
    const runner = token(p.c3, 2.4);
    return {
      g: group(track, post, flag, runner),
      update(τ) {
        flag.opacity = post.opacity = track.opacity = k01(τ, 0, 0.3);
        const e = inOut(k01(τ, 0.2, 1.3));
        runner.translation.set(-52 + 66 * e, 24 - Math.abs(Math.sin(e * Math.PI * 5)) * 6 * (1 - k01(τ, 1.4, 0.1)));
        runner.opacity = k01(τ, 0.1, 0.3);
        flag.rotation = τ > 1.5 ? Math.sin(τ * 8) * 0.05 : 0;
      },
    };
  },

  // di chuyển / tiến hành / thực hiện: mũi tên lớn lướt tới, vệt chấm phía sau
  move(p) {
    const arr = group(solid(rrect(-14, 0, 44, 20, 6), p.c2), solid(path([[6, -24], [36, 0], [6, 24]], true), p.c2));
    const dots = [0, 1, 2].map((i) => solid(circle(0, 0, 5 - i), p.c3));
    return {
      g: group(...dots, arr),
      update(τ) {
        const f = loop(τ, 1.8);
        const x = -46 + 70 * outCubic(Math.min(1, f * 1.4));
        arr.translation.x = x;
        arr.opacity = f < 0.85 ? 1 : (1 - f) / 0.15;
        dots.forEach((d, i) => {
          d.translation.set(x - 44 - i * 14, 0);
          d.opacity = arr.opacity * (0.7 - i * 0.2) * (f > 0.05 ? 1 : 0);
        });
      },
    };
  },

  // cảm xúc tích cực / trân trọng / thu hút: trái tim đập, tim nhỏ bay lên
  heart(p) {
    const big = heartShape(2.2, p.warm);
    const small = [-30, 26, -8].map((x, i) => {
      const h = heartShape(0.6, [p.c2, p.c3, p.cool][i]);
      h.x0 = x;
      h.k = i;
      return h;
    });
    return {
      g: group(...small, big),
      update(τ) {
        const beat = τ > 0.5 ? Math.pow(Math.abs(Math.sin(τ * 3.2)), 8) * 0.12 : 0;
        big.scale = Math.max(0.001, outBack(k01(τ, 0, 0.5)) + beat);
        small.forEach((h) => {
          const f = loop(Math.max(0, τ - 0.4 - h.k * 0.5), 1.8);
          h.translation.set(h.x0 + Math.sin(f * 6) * 4, 30 - f * 70);
          h.opacity = τ > 0.4 + h.k * 0.5 ? Math.sin(f * Math.PI) : 0;
        });
      },
    };
  },

  // suy nghĩ / cân nhắc / hiểu: đám mây ý nghĩ nổi lên, ba chấm nhấp nháy
  think(p) {
    const cloud = group(
      solid(ellipse(0, -10, 40, 26), "#fff"),
      solid(circle(-28, -18, 16), "#fff"),
      solid(circle(24, -20, 18), "#fff"),
      solid(circle(0, -30, 18), "#fff"),
    );
    const trail = [[-30, 26, 7], [-40, 40, 5]].map(([x, y, r]) => solid(circle(x, y, r), "#fff"));
    const dots = [-14, 0, 14].map((x) => solid(circle(x, -12, 5), p.c3));
    return {
      g: group(...trail, cloud, ...dots),
      update(τ) {
        trail.forEach((t, i) => pop(t, k01(τ, 0.1 + (1 - i) * 0.15, 0.3)));
        pop(cloud, k01(τ, 0.35, 0.5));
        dots.forEach((d, i) => {
          d.opacity = τ > 0.8 ? 0.35 + 0.65 * Math.max(0, Math.sin((τ - 0.8) * 4 - i * 0.9)) : 0;
          d.translation.y = τ > 0.8 ? -Math.max(0, Math.sin((τ - 0.8) * 4 - i * 0.9)) * 4 : 0;
        });
      },
    };
  },

  // nói / giải thích / yêu cầu: hai bong bóng thoại bật lần lượt
  speak(p) {
    const bubble = (w, color, flip) => {
      const g = group(solid(rrect(0, 0, w, 34, 14), color), solid(path([[flip * -10, 12], [flip * -22, 26], [flip * 4, 14]], true), color));
      g.lines = [solid(rrect(-6, -5, w - 30, 5, 2.5), "#fff"), solid(rrect(-12, 6, w - 42, 5, 2.5), "#fff")];
      g.add(...g.lines);
      return g;
    };
    const a = bubble(76, p.c2, 1),
      b = bubble(62, p.warm, -1);
    a.translation.set(-14, -22);
    b.translation.set(22, 26);
    return {
      g: group(a, b),
      update(τ) {
        pop(a, k01(τ, 0.1, 0.45));
        pop(b, k01(τ, 0.8, 0.45));
        const f = τ > 1.4 ? Math.floor((τ - 1.4) / 0.9) % 2 : -1;
        a.lines.forEach((l) => (l.opacity = f === 0 || f < 0 ? 1 : 0.5));
        b.lines.forEach((l) => (l.opacity = f === 1 || f < 0 ? 1 : 0.5));
        a.translation.y = -22 - (f === 0 ? 3 : 0);
        b.translation.y = 26 - (f === 1 ? 3 : 0);
      },
    };
  },

  // bảo vệ / an toàn / giữ gìn: tấm khiên rơi xuống, dấu ✓ tự vẽ, vòng sóng lan ra
  shield(p) {
    const body = solid(path([[0, -40], [34, -28], ...qpts([34, -28], [34, 20], [0, 42], 8), ...qpts([0, 42], [-34, 20], [-34, -28], 8)], true), p.c2);
    const tick = stroke(path([[-14, 0], [-3, 12], [16, -12]]), "#fff", 7);
    const sh = group(body, tick);
    const ring = stroke(circle(0, 0, 44), p.c3, 3);
    return {
      g: group(ring, sh),
      update(τ) {
        const e = outBack(k01(τ, 0, 0.6));
        sh.translation.y = -40 * (1 - e);
        sh.opacity = k01(τ, 0, 0.2);
        tick.ending = outCubic(k01(τ, 0.6, 0.4));
        const r = loop(Math.max(0, τ - 0.9), 1.6);
        ring.scale = 0.9 + r * 0.6;
        ring.opacity = τ > 0.9 ? 1 - r : 0;
      },
    };
  },

  // chất lượng / xuất sắc / chuyên nghiệp: năm ngôi sao sáng lần lượt
  star(p) {
    const stars = [-48, -24, 0, 24, 48].map((x) => {
      const off = starShape(11, "#fff");
      const on = starShape(11, p.warm);
      const g = group(off, on);
      g.translation.set(x, 0);
      g.on = on;
      return g;
    });
    const spark = starShape(6, p.c3);
    spark.translation.set(56, -24);
    return {
      g: group(...stars, spark),
      update(τ) {
        stars.forEach((s, i) => {
          s.opacity = k01(τ, i * 0.05, 0.3);
          const e = k01(τ, 0.4 + i * 0.22, 0.25);
          s.on.scale = Math.max(0.001, outBack(e));
          s.scale = 1 + (e > 0 && e < 1 ? Math.sin(e * Math.PI) * 0.25 : 0);
        });
        spark.opacity = τ > 1.6 ? Math.abs(Math.sin(τ * 3)) : 0;
        spark.rotation = τ * 2;
      },
    };
  },

  // cho / tặng / cung cấp / hỗ trợ: hộp quà bật nắp, lấp lánh bay ra
  gift(p) {
    const box = group(solid(rrect(0, 14, 64, 46, 6), p.c2), solid(rect(0, 14, 12, 46), p.warm));
    const lid = group(solid(rrect(0, 0, 74, 16, 5), p.c3), solid(rect(0, 0, 12, 16), p.warm), solid(ellipse(-9, -10, 9, 6), p.warm), solid(ellipse(9, -10, 9, 6), p.warm));
    lid.translation.set(0, -16);
    const sparks = [-26, 0, 26].map((x, i) => {
      const s = starShape(6, [p.warm, p.c3, p.cool][i]);
      s.x0 = x;
      return s;
    });
    return {
      g: group(...sparks, box, lid),
      update(τ) {
        pop(box, k01(τ, 0, 0.45));
        lid.opacity = k01(τ, 0, 0.3);
        const e = outBack(k01(τ, 0.7, 0.5));
        lid.translation.set(e * 8, -16 - e * 12);
        lid.rotation = e * 0.3;
        sparks.forEach((s, i) => {
          const f = loop(Math.max(0, τ - 0.9 - i * 0.2), 1.4);
          s.translation.set(s.x0 * (0.4 + f), -6 - f * 34);
          s.opacity = τ > 0.9 + i * 0.2 ? Math.sin(f * Math.PI) : 0;
        });
      },
    };
  },

  // so sánh / khác nhau / tuy nhiên: cán cân nghiêng qua lại rồi thăng bằng
  scale(p) {
    const post = group(solid(rrect(0, 14, 8, 64, 4), p.ink), solid(rrect(0, 46, 44, 8, 4), p.ink));
    const beam = group(solid(rrect(0, 0, 100, 6, 3), p.c3), solid(circle(0, 0, 6), p.ink));
    beam.translation.set(0, -18);
    const pan = (x, color, w) => {
      const g = group(stroke(path([[-12, 0], [0, -22], [12, 0]]), p.c3, 2), solid(path([[-18, 0], [18, 0], ...qpts([18, 0], [0, 14], [-18, 0], 6)], true), p.c2), solid(rrect(0, -6, w, 12, 3), color));
      g.x0 = x;
      return g;
    };
    const L = pan(-46, p.warm, 20),
      R = pan(46, p.cool, 12);
    return {
      g: group(post, beam, L, R),
      update(τ) {
        const o = k01(τ, 0, 0.3);
        [post, beam, L, R].forEach((x) => (x.opacity = o));
        const a = τ > 0.3 ? Math.sin((τ - 0.3) * 3) * 0.32 * Math.exp(-(τ - 0.3) * 0.6) : 0;
        beam.rotation = a;
        [L, R].forEach((g) => g.translation.set(g.x0 * Math.cos(a), -18 + g.x0 * Math.sin(a) + 22));
      },
    };
  },

  // nguyên nhân – kết quả: hàng domino đổ lần lượt
  chain(p) {
    const ds = [-45, -15, 15, 45].map((x, i) => {
      const d = group(solid(rrect(0, -20, 13, 40, 3), [p.c2, p.c3, p.warm, p.ink][i]));
      d.translation.set(x + 6, 30);
      return d;
    });
    const floor = solid(rrect(0, 32, 120, 4, 2), "#fff");
    return {
      g: group(floor, ...ds),
      update(τ) {
        ds.forEach((d, i) => {
          d.opacity = k01(τ, i * 0.06, 0.3);
          d.rotation = 1.05 * inOut(k01(τ, 0.5 + i * 0.28, 0.35)) * (i === 3 ? 1.45 : 1);
        });
      },
    };
  },

  // thời điểm / trước – sau / truyền thống: trục thời gian, mốc chạy dọc theo
  time(p) {
    const axis = solid(rrect(0, 14, 110, 5, 2.5), "#fff");
    const ticks = [-44, -22, 0, 22, 44].map((x) => solid(circle(x, 14, 5), p.c1));
    const marker = group(solid(path([[-10, -12], [10, -12], [0, 0]], true), p.warm), solid(circle(0, -18, 11), p.warm), solid(circle(0, -18, 4.5), "#fff"));
    const arrowR = arrow(50, 14, 64, 14, p.c3, 5);
    return {
      g: group(axis, arrowR, ...ticks, marker),
      update(τ) {
        axis.opacity = arrowR.opacity = k01(τ, 0, 0.3);
        const f = inOut(k01(τ, 0.3, 1.4));
        const x = -44 + 88 * f;
        marker.translation.set(x, 6 - Math.abs(Math.sin(f * Math.PI * 4)) * 5);
        marker.opacity = k01(τ, 0.2, 0.2);
        ticks.forEach((t, i) => {
          t.opacity = k01(τ, i * 0.08, 0.3);
          t.fill = -44 + i * 22 <= x + 1 ? p.c3 : p.c1;
        });
      },
    };
  },

  // số lượng / tất cả / mỗi: lưới 3×3 chấm lần lượt đầy lên
  count(p) {
    const cells = Array.from({ length: 9 }, (_, i) => {
      const x = (i % 3) - 1,
        y = Math.floor(i / 3) - 1;
      const g = group(solid(circle(0, 0, 13), "#fff"), solid(circle(0, 0, 13), [p.c2, p.c3, p.warm][i % 3]));
      g.translation.set(x * 34, y * 34);
      return g;
    });
    return {
      g: group(...cells),
      update(τ) {
        cells.forEach((c, i) => {
          c.opacity = k01(τ, 0, 0.3);
          c.children[1].scale = Math.max(0.001, outBack(k01(τ, 0.3 + i * 0.13, 0.3)));
        });
      },
    };
  },

  // vị trí / trong – ngoài / khu vực: chấm rơi vào trong khung; từ "quốc tế / toàn cầu" thì quả địa cầu xoay
  place(p, m, ctx) {
    const globe = /global|world|international|overseas|abroad|quốc tế|toàn cầu|thế giới|nước ngoài|hải ngoại/i.test(`${ctx?.word?.w || ""} ${ctx?.word?.vi || ""}`);
    if (globe) {
      const ball = solid(circle(0, 0, 42), p.c2);
      const merid = [0, 1, 2].map(() => stroke(ellipse(0, 0, 14, 42), "#fff", 3));
      const lat = [-18, 0, 18].map((y) => stroke(path([[-Math.sqrt(42 * 42 - y * y), y], [Math.sqrt(42 * 42 - y * y), y]]), "#fff", 3));
      const g = group(ball, ...merid, ...lat);
      return {
        g,
        update(τ) {
          pop(g, k01(τ, 0, 0.5));
          merid.forEach((e, i) => (e.width = Math.max(1, Math.abs(Math.cos(τ * 1.2 + (i * Math.PI) / 3)) * 84)));
        },
      };
    }
    const frame = stroke(rrect(0, 8, 84, 62, 12), p.c3, 3);
    frame.dashes = [6, 5];
    const fillBox = solid(rrect(0, 8, 84, 62, 12), "#fff", 0.6);
    const dot = solid(circle(0, 0, 11), p.warm);
    const pin = arrow(0, -42, 0, -26, p.ink, 4);
    return {
      g: group(fillBox, frame, pin, dot),
      update(τ) {
        fillBox.opacity = frame.opacity = k01(τ, 0, 0.3);
        const e = outBack(k01(τ, 0.4, 0.6));
        dot.translation.set(0, -44 + 54 * e);
        dot.opacity = k01(τ, 0.4, 0.15);
        pin.opacity = τ > 1.1 ? 0.5 + 0.5 * Math.sin(τ * 4) : 0;
      },
    };
  },

  // người / vai trò: một người hiện ra, thẻ tên trượt vào, hai người nhỏ chào
  person(p) {
    const main = token(p.c3, 4);
    main.translation.set(0, 4);
    const badge = group(solid(rrect(0, 0, 40, 18, 5), "#fff"), solid(rrect(-6, 0, 18, 4, 2), p.c2), solid(circle(12, 0, 4), p.warm));
    badge.translation.set(0, 28);
    const side = [-46, 46].map((x, i) => {
      const t = token(i ? p.warm : p.c2, 2.2);
      t.translation.set(x, 22);
      return t;
    });
    return {
      g: group(...side, main, badge),
      update(τ) {
        main.scale = Math.max(0.001, outBack(k01(τ, 0, 0.5))) * 4;
        main.opacity = k01(τ, 0, 0.2);
        badge.opacity = k01(τ, 0.5, 0.3);
        badge.translation.x = 30 * (1 - outCubic(k01(τ, 0.5, 0.5)));
        side.forEach((t, i) => {
          t.opacity = k01(τ, 0.8 + i * 0.15, 0.3);
          t.translation.y = 22 - (τ > 1.1 ? Math.abs(Math.sin(τ * 5 + i)) * 4 : 0);
        });
      },
    };
  },

  // dễ dàng / thoải mái / trơn tru: viên bi lăn êm trên đường cong mềm
  ease(p) {
    const pts = Array.from({ length: 31 }, (_, i) => {
      const x = -55 + (110 * i) / 30;
      return [x, 12 + Math.sin((i / 30) * Math.PI * 2) * 14];
    });
    const road = stroke(path(pts), "#fff", 9);
    const ball = group(solid(circle(0, 0, 11), p.warm), solid(circle(-3, -3, 3.5), "#fff", 0.8));
    return {
      g: group(road, ball),
      update(τ) {
        road.ending = outCubic(k01(τ, 0, 0.6));
        const f = 0.5 - 0.5 * Math.cos(Math.max(0, τ - 0.5) * 1.6);
        const [x, y] = at(pts, f);
        ball.translation.set(x, y - 14);
        ball.rotation = f * 12;
        ball.opacity = k01(τ, 0.4, 0.2);
      },
    };
  },

  // vất vả / chắc chắn / kỹ lưỡng / mạnh: quả tạ nâng lên hạ xuống, vạch lực rung
  strong(p) {
    const bar = solid(rrect(0, 0, 96, 7, 3.5), p.ink);
    const plates = [-1, 1].flatMap((s) => [solid(rrect(s * 38, 0, 12, 44, 4), p.warm), solid(rrect(s * 49, 0, 9, 32, 3), p.c3)]);
    const bell = group(bar, ...plates);
    const lines = [-1, 1].map((s) => stroke(path([[s * 62, -14], [s * 68, -20]]), p.c3, 3));
    return {
      g: group(bell, ...lines),
      update(τ) {
        bell.opacity = k01(τ, 0, 0.3);
        const up = τ > 0.4 ? Math.abs(Math.sin((τ - 0.4) * 2.2)) : 0;
        bell.translation.y = 26 - 44 * outCubic(up);
        bell.rotation = τ > 0.4 ? Math.sin(τ * 18) * 0.02 * up : 0;
        lines.forEach((l) => {
          l.opacity = up > 0.8 ? 1 : 0;
          l.translation.y = bell.translation.y;
        });
      },
    };
  },

  // chữ động (từ không có hình hợp nghĩa): từ hiện ra từng chữ, gạch chân tự vẽ, nhãn từ loại bật lên
  word(p, m, ctx) {
    const w = String(ctx?.word?.w || m?.[0] || "");
    // cỡ chữ vừa khung (~160 đơn vị = bề rộng thẻ sau khi phóng 1,3)
    const size = Math.max(14, Math.min(30, (30 * 160) / Math.max(1, measure(w, 30, 800))));
    const label = text("", 0, -2, { size, weight: 800, fill: p.ink });
    const full = fit(w, size, 160, 800);
    const half = Math.min(80, measure(full, size, 800) / 2);
    const under = stroke(path([[-half, 22], [half, 22]]), p.warm, 6);
    const pos = String(ctx?.word?.pos || "").split("/")[0];
    const chip = group(solid(rrect(0, 0, 34 + pos.length * 6, 20, 10), p.c2), text(pos, 0, 1, { size: 12, weight: 700, fill: "#fff" }));
    chip.translation.set(0, -40);
    chip.visible = !!pos;
    const caret = solid(rrect(0, -2, 3, size, 1.5), p.c3);
    return {
      g: group(label, under, chip, caret),
      update(τ) {
        const n = Math.min(full.length, Math.floor(Math.max(0, τ - 0.2) / 0.07));
        label.value = full.slice(0, n);
        caret.translation.x = measure(label.value, size, 800) / 2 + 4;
        caret.opacity = n < full.length || Math.sin(τ * 6) > 0 ? 1 : 0;
        const done = 0.2 + full.length * 0.07;
        under.ending = outCubic(k01(τ, done, 0.5));
        pop(chip, k01(τ, done + 0.2, 0.4));
      },
    };
  },
};

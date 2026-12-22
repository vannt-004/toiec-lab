import Two from "two.js";
import { circle, ellipse, rrect, path, solid, group, qpts, k01, outCubic, outBack, inOut } from "./theme.js";
import { stroke, pop, at, arcPts, token } from "./kit.js";

// Hoạt cảnh "đồ vật có chuyển động" (bổ sung cho actions.js), cùng phong cách phẳng của ảnh minh họa.
// Mỗi cái vẽ trong ô 120×120 quanh (0,0), diễn theo τ (giây từ đầu câu):
// điện thoại rung, phong bì bay tới mở nắp, laptop mở và gõ chữ, toà nhà mọc lên, xe tải chở hàng tới…
// Cử chỉ (gật đầu, reo vui, thắc mắc) là hoạt cảnh tự do quanh đầu người nói.

const V = (x, y) => new Two.Vector(x, y);
// trượt lên + hiện dần
const rise = (g, τ, start = 0, dur = 0.5, from = 36) => {
  const e = outCubic(k01(τ, start, dur));
  g.translation.y = from * (1 - e);
  g.opacity = e;
};
// đinh ghim bản đồ, mũi nhọn ở (0,0)
const pinShape = (p) => group(solid(path([[-7, -14], [7, -14], [0, 0]], true), p.warm), solid(circle(0, -17, 10), p.warm), solid(circle(0, -17, 4), "#fff"));
// bánh răng
const gearShape = (r, teeth, color) => {
  const g = group(solid(circle(0, 0, r), color));
  for (let i = 0; i < teeth; i++) {
    const t = group(solid(rrect(0, -r - 2, r * 0.38, 12, 3), color));
    t.rotation = (i * 2 * Math.PI) / teeth;
    g.add(t);
  }
  g.add(solid(circle(0, 0, r * 0.38), "#fff"));
  return g;
};

export const PROPS = {
  // gọi điện: máy bật ra, rung chuông, sóng âm toả hai bên
  phone(p) {
    const body = group(
      solid(rrect(0, 0, 46, 80, 10), p.ink),
      solid(rrect(0, -3, 38, 60, 5), "#fff"),
      solid(rrect(0, -18, 24, 4, 2), p.c1),
      solid(rrect(-3, -8, 18, 4, 2), p.c1),
      solid(rrect(0, 2, 24, 4, 2), p.c1),
      solid(circle(0, 33, 2.6), p.c2),
    );
    const waves = [1, 2].flatMap((i) =>
      [-1, 1].map((s) => {
        const w = stroke(path(arcPts(0, 0, 30 + i * 11, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6, 10)), p.c3, 4);
        w.k = i;
        return w;
      }),
    );
    return {
      g: group(...waves, body),
      update(τ) {
        pop(body, k01(τ, 0, 0.4));
        body.rotation = τ > 0.3 ? Math.sin(τ * 42) * 0.09 * (1 - k01(τ, 1.6, 0.6)) : 0;
        waves.forEach((w) => (w.opacity = τ > 0.3 ? Math.max(0, Math.sin(((τ * 1.6 - w.k * 0.25) % 1) * Math.PI)) : 0));
      },
    };
  },

  // thư / email: phong bì bay vòng vào, nắp lật mở, lá thư nhô lên
  mail(p) {
    const back = solid(rrect(0, 0, 72, 48, 6), p.c2);
    const letter = group(solid(rrect(0, 0, 54, 40, 3), "#fff"), solid(rrect(0, -8, 34, 4, 2), p.c2), solid(rrect(-4, 2, 26, 4, 2), p.c1));
    const front = solid(path([[-36, -6], [0, 14], [36, -6], [36, 24], [-36, 24]], true), "#fff");
    const flap = group(solid(path([[-36, 0], [0, 26], [36, 0]], true), p.c3));
    flap.translation.set(0, -24);
    flap.scale = V(1, 1);
    const env = group(back, letter, front, flap);
    return {
      g: group(env),
      update(τ) {
        const e = outCubic(k01(τ, 0, 0.7));
        env.translation.set(-70 * (1 - e), 8 + 22 * (1 - e) - Math.sin(e * Math.PI) * 20);
        env.rotation = (1 - e) * -0.3;
        env.opacity = k01(τ, 0, 0.2);
        flap.scale.y = 1 - 2 * outCubic(k01(τ, 0.75, 0.35));
        letter.translation.y = 4 - 34 * outBack(k01(τ, 1.0, 0.5));
      },
    };
  },

  // máy tính / phần mềm / dữ liệu: nắp laptop mở lên, các dòng tự gõ, con trỏ nhấp nháy
  laptop(p) {
    const base = solid(rrect(0, 34, 104, 9, 4.5), p.c3);
    const lid = group(solid(rrect(0, -30, 84, 58, 6), p.ink), solid(rrect(0, -30, 74, 48, 3), "#fff"));
    lid.translation.set(0, 30);
    lid.scale = V(1, 0.001);
    const W = [44, 54, 36];
    const lines = W.map((_, i) => solid(rrect(-28, -42 + i * 12, 1, 5, 2.5), i ? p.c1 : p.c3));
    const cur = solid(rrect(0, 0, 3, 9, 1.5), p.warm);
    lid.add(...lines, cur);
    return {
      g: group(base, lid),
      update(τ) {
        base.opacity = k01(τ, 0, 0.2);
        lid.scale.y = Math.max(0.001, outBack(k01(τ, 0.1, 0.5)));
        let ci = 0;
        lines.forEach((l, i) => {
          const f = outCubic(k01(τ, 0.7 + i * 0.4, 0.4));
          const w = Math.max(1, W[i] * f);
          l.width = w;
          l.translation.x = -28 + w / 2;
          if (f > 0) ci = i;
        });
        cur.translation.set(-28 + Math.max(1, W[ci] * outCubic(k01(τ, 0.7 + ci * 0.4, 0.4))) + 4, -42 + ci * 12);
        cur.opacity = τ > 0.6 && Math.sin(τ * 10) > 0 ? 1 : 0;
      },
    };
  },

  // toà nhà / bất động sản: thân nhà mọc lên từ mặt đất, cửa sổ lần lượt sáng
  building(p) {
    const bottom = 48,
      H0 = 92;
    const ground = solid(rrect(0, bottom + 3, 112, 6, 3), p.c1);
    const body = solid(rrect(0, bottom, 70, 1, 6), p.c2);
    const roof = solid(rrect(0, 0, 78, 8, 4), p.c3);
    const wins = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) wins.push(solid(rrect(-20 + c * 20, bottom - 78 + r * 18, 12, 10, 2), "#fff"));
    const door = solid(rrect(0, bottom - 9, 16, 18, 3), p.c3);
    return {
      g: group(ground, body, roof, ...wins, door),
      update(τ) {
        const h = Math.max(1, H0 * outBack(k01(τ, 0.1, 0.7)));
        body.height = h;
        body.translation.y = bottom - h / 2;
        roof.translation.y = bottom - h - 2;
        roof.opacity = door.opacity = k01(τ, 0.1, 0.2);
        wins.forEach((w, i) => {
          w.opacity = k01(τ, 0.8 + i * 0.05, 0.15);
          w.fill = τ > 1.4 + (i % 5) * 0.12 && i % 3 !== 1 ? p.warm : "#fff";
        });
      },
    };
  },

  // phòng / văn phòng: cánh cửa mở ra, ánh sáng hắt xuống sàn, một người bước tới
  door(p) {
    const frame = solid(rrect(0, 0, 64, 100, 6), p.c3);
    const inside = solid(rrect(0, 3, 52, 90, 3), "#fff");
    const beam = solid(path([[-26, 48], [26, 48], [46, 58], [-46, 58]], true), p.warm, 0);
    const panel = group(solid(rrect(26, 0, 52, 90, 3), p.c2), solid(circle(44, 2, 3), p.ink));
    panel.translation.set(-26, 3);
    panel.scale = V(1, 1);
    const guest = token(p.c3, 2.2);
    guest.translation.set(0, 30);
    const g = group(beam, frame, inside, guest, panel);
    return {
      g,
      update(τ) {
        rise(g, τ, 0, 0.45, 24);
        panel.scale.x = 1 - 0.78 * outCubic(k01(τ, 0.5, 0.7));
        beam.opacity = 0.45 * k01(τ, 0.6, 0.6);
        pop(guest, k01(τ, 1.1, 0.4));
      },
    };
  },

  // giao hàng / đặt hàng: xe tải chạy vào, bánh xe quay, thùng hàng rơi xuống
  truck(p) {
    const road = solid(rrect(0, 33, 116, 4, 2), p.c1);
    const wheels = [-26, 30].map((x) => {
      const w = group(solid(circle(0, 0, 9), p.ink), solid(rrect(0, 0, 11, 3, 1.5), "#fff"));
      w.translation.set(x, 22);
      return w;
    });
    const truck = group(
      solid(rrect(-12, -2, 62, 42, 5), p.c2),
      solid(path([[19, -14], [36, -14], [48, 2], [48, 19], [19, 19]], true), p.c3),
      solid(path([[24, -9], [34, -9], [42, 1], [24, 1]], true), "#fff"),
      ...wheels,
    );
    const box = group(solid(rrect(0, 0, 24, 20, 3), p.warm), solid(rrect(0, 0, 24, 4, 1), "#fff", 0.6));
    return {
      g: group(road, truck, box),
      update(τ) {
        const e = outCubic(k01(τ, 0, 1.0));
        truck.translation.x = -50 * (1 - e);
        truck.opacity = k01(τ, 0, 0.25);
        wheels.forEach((w) => (w.rotation = -(1 - e) * 9));
        const b = k01(τ, 1.1, 0.5);
        box.translation.set(-44 - 16 * b, -4 + 24 * outBack(b) - Math.sin(b * Math.PI) * 14);
        box.opacity = k01(τ, 1.05, 0.1);
      },
    };
  },

  // chuyến bay / du lịch: máy bay bay theo đường cong nét đứt tới đinh ghim đích
  plane(p) {
    const pts = arcPts(0, 40, 62, Math.PI + 0.35, 2 * Math.PI - 0.35, 24);
    const trail = stroke(path(pts), p.c2, 3.5);
    trail.dashes = [3, 8];
    const from = solid(circle(pts[0][0], pts[0][1], 5), p.c3);
    const pin = pinShape(p);
    pin.translation.set(...pts[pts.length - 1]);
    const plane = group(
      solid(ellipse(0, 0, 18, 5.5), "#fff"),
      solid(path([[-2, -1], [6, -16], [10, -16], [6, -1]], true), p.c3),
      solid(path([[-2, 1], [6, 16], [10, 16], [6, 1]], true), p.c3),
      solid(path([[-16, -1], [-20, -9], [-16, -9], [-11, -1]], true), p.c3),
    );
    return {
      g: (plane.scale = 1.45, group(trail, from, pin, plane)),
      update(τ) {
        const e = inOut(k01(τ, 0.2, 1.6));
        trail.ending = e;
        // máy bay dừng lại trước ghim đích, không biến mất
        const pe = e * 0.66;
        const [x, y] = at(pts, pe),
          [nx, ny] = at(pts, Math.min(1, pe + 0.02));
        plane.translation.set(x, y);
        plane.rotation = Math.atan2(ny - y, nx - x);
        plane.opacity = k01(τ, 0.1, 0.2);
        pop(from, k01(τ, 0, 0.3));
        pop(pin, k01(τ, 1.7, 0.4));
      },
    };
  },

  // thời gian / trễ / phút: mặt đồng hồ bật ra, kim quay nhanh rồi dừng
  clock(p) {
    const face = solid(circle(0, 0, 42), "#fff");
    const rim = stroke(circle(0, 0, 42), p.c3, 6);
    const ticks = [0, 1, 2, 3].map((i) => solid(circle(Math.cos((i * Math.PI) / 2) * 32, Math.sin((i * Math.PI) / 2) * 32, 3), p.c2));
    const hour = group(solid(rrect(0, -11, 6, 24, 3), p.ink));
    const min = group(solid(rrect(0, -16, 4, 34, 2), p.warm));
    const clk = group(face, rim, ...ticks, hour, min, solid(circle(0, 0, 4), p.ink));
    return {
      g: clk,
      update(τ) {
        pop(clk, k01(τ, 0, 0.45));
        const s = outCubic(k01(τ, 0.3, 1.6));
        min.rotation = s * Math.PI * 4;
        hour.rotation = 0.6 + (s * Math.PI) / 3;
      },
    };
  },

  // xác nhận / hoàn tất / đồng ý: vòng tròn vẽ dần, dấu tick vẽ dần, chấm toả ra
  check(p) {
    const ring = stroke(circle(0, 0, 40), p.c3, 7);
    ring.rotation = -Math.PI / 2;
    const tick = stroke(path([[-18, 2], [-5, 15], [20, -14]]), p.warm, 9);
    const dots = Array.from({ length: 6 }, () => solid(circle(0, 0, 4), p.c2));
    return {
      g: group(ring, tick, ...dots),
      update(τ) {
        ring.ending = outCubic(k01(τ, 0.05, 0.6));
        tick.ending = outCubic(k01(τ, 0.55, 0.4));
        const d = k01(τ, 0.9, 0.6);
        dots.forEach((o, i) => {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          o.translation.set(Math.cos(a) * (48 + d * 12), Math.sin(a) * (48 + d * 12));
          o.opacity = d > 0 ? Math.sin(d * Math.PI) : 0;
        });
      },
    };
  },

  // họp / hội nghị: bàn họp tròn, từng người ngồi vào, chấm thảo luận nhấp nhô
  meeting(p) {
    const seats = [200, 235, 270, 305, 340].map((deg) => {
      const a = (deg * Math.PI) / 180;
      const t = token(deg === 270 ? p.warm : p.c3, 1.7);
      t.translation.set(Math.cos(a) * 46, 22 + Math.sin(a) * 30);
      return t;
    });
    const tbl = solid(ellipse(0, 22, 52, 20), p.c3);
    const papers = [-20, 4, 26].map((x, i) => solid(rrect(x, 18 + (i % 2) * 6, 14, 9, 2), "#fff"));
    const talk = [-9, 0, 9].map((x) => solid(circle(x, -40, 3.5), p.c2));
    return {
      g: group(...seats, tbl, ...papers, ...talk),
      update(τ) {
        tbl.opacity = k01(τ, 0, 0.3);
        papers.forEach((o, i) => (o.opacity = k01(τ, 0.2 + i * 0.1, 0.2)));
        seats.forEach((t, i) => pop(t, k01(τ, 0.3 + i * 0.12, 0.35)));
        talk.forEach((d, i) => {
          d.opacity = k01(τ, 1.0, 0.3);
          d.translation.y = -40 - Math.abs(Math.sin(τ * 6 - i)) * 4;
        });
      },
    };
  },

  // ăn uống: đĩa ra bàn, nắp chuông nhấc lên, hơi nóng bốc lên
  food(p) {
    const plate = group(solid(ellipse(0, 30, 52, 13), "#fff"), solid(ellipse(0, 30, 40, 9), p.c1));
    const dish = group(solid(ellipse(0, 22, 26, 10), p.warm), solid(circle(-8, 16, 4), p.c3), solid(circle(6, 15, 3.5), p.c2));
    const lid = group(solid(path([[-34, 26], ...qpts([-34, 26], [-34, -14], [0, -14]), ...qpts([0, -14], [34, -14], [34, 26])], true), p.c2), solid(circle(0, -17, 5), p.c3));
    const steam = [-12, 0, 12].map((x) => stroke(path([[x, 6], ...qpts([x, 6], [x - 7, -4], [x, -12], 5), ...qpts([x, -12], [x + 7, -20], [x, -28], 5)]), p.c2, 3));
    return {
      g: group(plate, dish, ...steam, lid),
      update(τ) {
        pop(plate, k01(τ, 0, 0.4));
        dish.opacity = k01(τ, 0.1, 0.2);
        const e = outCubic(k01(τ, 0.6, 0.6));
        lid.translation.set(26 * e, -40 * e);
        lid.rotation = 0.5 * e;
        lid.opacity = k01(τ, 0, 0.2) * (1 - k01(τ, 0.9, 0.4));
        steam.forEach((s, i) => {
          const ph = (τ * 0.6 + i * 0.33) % 1;
          s.translation.y = -ph * 14;
          s.opacity = τ > 1 ? Math.sin(ph * Math.PI) * 0.9 : 0;
        });
      },
    };
  },

  // hoá đơn / thanh toán / hoàn tiền: tờ hoá đơn được in dần ra khỏi máy
  receipt(p) {
    const paper = solid(rrect(0, -34, 60, 1, 2), "#fff");
    const rows = [
      [-20, 34],
      [-8, 28],
      [4, 38],
    ].map(([y, w]) => {
      const r = solid(rrect(-4, y, w, 4, 2), p.c1);
      r.y0 = y;
      return r;
    });
    const total = solid(rrect(8, 22, 30, 7, 3.5), p.warm);
    total.y0 = 22;
    const slot = solid(rrect(0, -40, 84, 16, 8), p.ink);
    return {
      g: group(paper, ...rows, total, slot),
      update(τ) {
        const h = Math.max(1, 70 * outCubic(k01(τ, 0.2, 1.2)));
        paper.height = h;
        paper.translation.y = -34 + h / 2;
        [...rows, total].forEach((r) => (r.opacity = Math.max(0, Math.min(1, (h - (r.y0 + 34)) / 8))));
        slot.opacity = k01(τ, 0, 0.2);
        slot.translation.y = -40 + (τ > 0.2 && τ < 1.4 ? Math.sin(τ * 30) * 0.8 : 0);
      },
    };
  },

  // mua sắm / cửa hàng / khách hàng: xe đẩy lăn vào, món hàng rơi vào giỏ
  cart(p) {
    const items = [p.warm, p.c3, p.cool].map((c, i) => solid(rrect(-16 + i * 16, -16, 16, 18, 3), c));
    const cart = group(
      stroke(path([[-34, -10], [-44, -28], [-56, -28]]), p.ink, 4),
      ...items,
      solid(path([[-34, -10], [34, -10], [26, 18], [-26, 18]], true), p.c2),
      solid(circle(-18, 28, 6), p.ink),
      solid(circle(18, 28, 6), p.ink),
    );
    return {
      g: cart,
      update(τ) {
        const e = outCubic(k01(τ, 0, 0.8));
        cart.translation.x = 60 * (1 - e) + 6;
        cart.opacity = k01(τ, 0, 0.25);
        items.forEach((o, i) => {
          const d = k01(τ, 0.8 + i * 0.22, 0.4);
          o.translation.y = -16 - (1 - outBack(d)) * 60;
          o.opacity = d > 0 ? 1 : 0;
        });
      },
    };
  },

  // ý tưởng / kế hoạch / đề xuất: bóng đèn chớp rồi sáng hẳn, tia sáng toả ra
  bulb(p) {
    const glow = solid(circle(0, -6, 44), p.warm, 0);
    const rays = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return stroke(path([[Math.cos(a) * 36, -6 + Math.sin(a) * 36], [Math.cos(a) * 48, -6 + Math.sin(a) * 48]]), p.warm, 4);
    });
    const glass = solid(circle(0, -6, 26), p.c1);
    const fil = stroke(path([[-7, -2], [-3, -10], [0, -2], [3, -10], [7, -2]]), p.c3, 3);
    const base = group(solid(rrect(0, 24, 22, 8, 3), p.ink), solid(rrect(0, 33, 16, 6, 3), p.ink));
    const bulb = group(glow, ...rays, glass, fil, base);
    return {
      g: bulb,
      update(τ) {
        pop(bulb, k01(τ, 0, 0.4));
        const lit = τ > 0.85 || (τ > 0.6 && Math.sin(τ * 80) > 0);
        glass.fill = lit ? p.warm : p.c1;
        fil.stroke = lit ? "#fff" : p.c3;
        glow.opacity = lit ? 0.22 + Math.sin(τ * 3) * 0.05 : 0;
        rays.forEach((r) => (r.ending = outCubic(k01(τ, 0.85, 0.4))));
      },
    };
  },

  // sự cố / vấn đề / an toàn: biển cảnh báo bật ra, lắc mạnh rồi dịu, vòng sóng lan
  warn(p) {
    const ripple = stroke(circle(0, 4, 40), p.warm, 4);
    const tri = group(solid(path([[0, -38], [40, 30], [-40, 30]], true), p.warm), solid(rrect(0, -4, 8, 28, 4), p.ink), solid(circle(0, 18, 4.5), p.ink));
    return {
      g: group(ripple, tri),
      update(τ) {
        pop(tri, k01(τ, 0, 0.4));
        tri.rotation = Math.sin(τ * 14) * 0.12 * Math.max(0, 1 - τ / 1.6);
        const ph = (τ * 0.8) % 1;
        ripple.scale = 0.8 + ph * 0.7;
        ripple.opacity = (1 - ph) * 0.6 * k01(τ, 0.3, 0.2);
      },
    };
  },

  // sửa chữa / máy móc / sản xuất: hai bánh răng ăn khớp quay ngược chiều
  gear(p) {
    const big = gearShape(28, 8, p.c3),
      small = gearShape(17, 6, p.c2);
    big.translation.set(-14, 8);
    small.translation.set(30, -24);
    return {
      g: group(big, small),
      update(τ) {
        pop(big, k01(τ, 0, 0.4));
        pop(small, k01(τ, 0.2, 0.4));
        const s = Math.max(0, τ - 0.3) * 1.4;
        big.rotation = s;
        small.rotation = -s * (28 / 17) + 0.3;
      },
    };
  },

  // vé / đặt chỗ: tấm vé trượt vào xoay nhẹ, máy bấm lỗ dập xuống
  ticket(p) {
    const hole = solid(circle(34, 0, 6), p.bg);
    hole.scale = 0.001;
    const perf = stroke(path([[22, -20], [22, 20]]), "#fff", 3);
    perf.dashes = [3, 5];
    const tk = group(
      solid(rrect(0, 0, 100, 50, 7), p.warm),
      solid(circle(-50, 0, 8), p.bg),
      solid(circle(50, 0, 8), p.bg),
      perf,
      solid(rrect(-14, -8, 44, 6, 3), "#fff", 0.85),
      solid(rrect(-20, 6, 32, 5, 2.5), "#fff", 0.6),
      hole,
    );
    const punch = solid(rrect(34, -36, 18, 22, 4), p.ink);
    return {
      g: group(tk, punch),
      update(τ) {
        const e = outCubic(k01(τ, 0, 0.7));
        tk.translation.x = 70 * (1 - e);
        tk.rotation = (1 - e) * 0.4;
        tk.opacity = k01(τ, 0, 0.2);
        punch.translation.y = Math.sin(k01(τ, 1.0, 0.3) * Math.PI) * 14;
        punch.opacity = k01(τ, 0.8, 0.2) * (1 - k01(τ, 1.5, 0.3));
        hole.scale = τ > 1.15 ? 1 : 0.001;
      },
    };
  },

  // địa điểm / đường đi: bản đồ gấp hiện ra, lộ trình vẽ dần, đinh ghim rơi xuống nảy lên
  map(p) {
    const panels = [
      [[-54, -28], [-18, -36], [-18, 28], [-54, 36]],
      [[-18, -36], [18, -28], [18, 36], [-18, 28]],
      [[18, -28], [54, -36], [54, 28], [18, 36]],
    ].map((pts, i) => solid(path(pts, true), i === 1 ? p.c2 : p.c1));
    const route = stroke(path([[-40, 20], [-20, 4], [0, 12], [24, -6]]), "#fff", 4);
    route.dashes = [2, 7];
    const ring = stroke(ellipse(24, -6, 12, 5), p.warm, 3);
    const pin = pinShape(p);
    const m = group(...panels, route);
    return {
      g: group(m, ring, pin),
      update(τ) {
        rise(m, τ, 0, 0.5, 20);
        route.ending = outCubic(k01(τ, 0.4, 0.7));
        const d = k01(τ, 0.8, 0.5);
        pin.translation.set(24, -6 - (1 - outBack(d)) * 60);
        pin.opacity = d > 0 ? 1 : 0;
        const r = k01(τ, 1.2, 0.7);
        ring.scale = 0.6 + r * 1.2;
        ring.opacity = r > 0 ? 1 - r : 0;
      },
    };
  },

  // ký tên / hợp đồng / điều khoản: cây bút chạy theo nét chữ ký trên tờ giấy
  sign(p) {
    const pts = Array.from({ length: 30 }, (_, i) => [-24 + (i * 48) / 29, 22 + Math.sin(i * 0.7) * 6 * (1 - i / 40)]);
    const sig = stroke(path(pts), p.ink, 3);
    const paper = group(solid(rrect(0, 0, 74, 92, 5), "#fff"), solid(rrect(-6, -30, 44, 5, 2.5), p.c2), solid(rrect(-10, -18, 36, 4, 2), p.c1), solid(rrect(-4, -6, 48, 4, 2), p.c1), solid(rrect(0, 32, 50, 2, 1), p.c1), sig);
    const pen = group(solid(rrect(0, -26, 8, 40, 3), p.warm), solid(path([[-4, -6], [4, -6], [0, 2]], true), p.ink));
    pen.rotation = 0.5;
    return {
      g: group(paper, pen),
      update(τ) {
        rise(paper, τ, 0, 0.5, 30);
        const e = k01(τ, 0.6, 1.0);
        sig.ending = e;
        const [x, y] = at(pts, e);
        pen.translation.set(x, y + paper.translation.y);
        pen.opacity = k01(τ, 0.4, 0.2) * (1 - k01(τ, 1.8, 0.3));
      },
    };
  },

  // thoả thuận / hợp tác / nhận việc: hai mảnh ghép trượt vào khớp nhau, lấp lánh; hai người cùng đưa tay
  join(p) {
    const R = solid(rrect(18, 0, 36, 44, 6), p.warm);
    const L = group(solid(rrect(-18, 0, 36, 44, 6), p.c3), solid(circle(1, 0, 9), p.c3));
    const sparks = Array.from({ length: 4 }, () => {
      const s = solid(rrect(0, 0, 8, 8, 1.5), p.c2);
      s.rotation = Math.PI / 4;
      return s;
    });
    return {
      g: group(R, L, ...sparks),
      pose: (τ) => (τ < 1.5 ? "both" : null),
      update(τ) {
        const e = outCubic(k01(τ, 0.2, 0.8));
        L.translation.x = -40 * (1 - e);
        R.translation.x = 40 * (1 - e);
        L.opacity = R.opacity = k01(τ, 0, 0.3);
        const s = k01(τ, 1.0, 0.5);
        sparks.forEach((o, i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          o.translation.set(Math.cos(a) * (30 + s * 14), Math.sin(a) * (30 + s * 14));
          o.opacity = s > 0 ? Math.sin(s * Math.PI) : 0;
        });
      },
    };
  },

  // sức khoẻ / bác sĩ / thuốc: thẻ chữ thập bật ra, đường nhịp tim vẽ dần, chữ thập đập theo nhịp
  health(p) {
    const cross = group(solid(rrect(0, -8, 14, 38, 4), p.warm), solid(rrect(0, -8, 38, 14, 4), p.warm));
    cross.translation.set(0, -8);
    const card = group(solid(rrect(0, 0, 88, 92, 14), "#fff"), cross);
    const pulse = stroke(path([[-50, 34], [-24, 34], [-16, 20], [-8, 46], [0, 28], [8, 34], [50, 34]]), p.c3, 4);
    return {
      g: group(card, pulse),
      update(τ) {
        pop(card, k01(τ, 0, 0.4));
        pulse.ending = outCubic(k01(τ, 0.4, 0.9));
        cross.scale = 1 + (τ > 0.6 ? Math.pow(Math.max(0, Math.sin(τ * 6)), 8) * 0.15 : 0);
      },
    };
  },

  // giải thưởng / thăng chức / tiệc mừng: cúp trồi lên, giấy màu rơi
  award(p) {
    const cup = group(
      stroke(path(arcPts(-22, -22, 9, Math.PI / 2, (3 * Math.PI) / 2, 10)), p.warm, 5),
      stroke(path(arcPts(22, -22, 9, -Math.PI / 2, Math.PI / 2, 10)), p.warm, 5),
      solid(path([[-22, -34], [22, -34], [16, -4], [0, 6], [-16, -4]], true), p.warm),
      solid(rrect(0, 14, 8, 18, 2), p.warm),
      solid(rrect(0, 26, 38, 9, 3), p.c3),
      solid(rrect(-6, -22, 5, 16, 2.5), "#fff", 0.6),
    );
    const bits = Array.from({ length: 10 }, (_, i) => solid(rrect(-50 + ((i * 37) % 100), 0, 6, 10, 1.5), [p.c2, p.cool, p.c3][i % 3]));
    return {
      g: group(...bits, cup),
      update(τ) {
        rise(cup, τ, 0, 0.6, 50);
        bits.forEach((b, i) => {
          b.translation.y = -60 + ((τ * 45 + i * 13) % 110);
          b.rotation = τ * 4 + i;
          b.opacity = τ > 0.6 ? 0.9 : 0;
        });
      },
    };
  },

  // biểu diễn / triển lãm / bài nói: rèm sân khấu kéo ra, đèn chiếu rọi, người biểu diễn bước ra
  show(p) {
    const back = solid(rrect(0, -2, 104, 80, 6), p.c2);
    const beam = solid(path([[-6, -40], [6, -40], [26, 36], [-26, 36]], true), "#fff", 0);
    const star = token(p.warm, 2.2);
    star.translation.set(0, 20);
    const curt = [-1, 1].map((d) => {
      // bản lề ở mép ngoài, rèm phủ vào giữa; co scale.x để kéo rèm ra hai bên
      const c = group(solid(rrect(-d * 26, 0, 52, 80, 4), p.c3));
      c.translation.set(d * 52, -2);
      c.scale = V(1, 1);
      return c;
    });
    const floor = solid(rrect(0, 40, 112, 8, 4), p.c3);
    return {
      g: group(back, beam, star, ...curt, floor),
      update(τ) {
        back.opacity = floor.opacity = k01(τ, 0, 0.3);
        curt.forEach((c) => {
          c.scale.x = 1 - 0.72 * outCubic(k01(τ, 0.4, 0.8));
          c.opacity = k01(τ, 0, 0.3);
        });
        beam.opacity = 0.55 * k01(τ, 0.9, 0.4);
        pop(star, k01(τ, 1.1, 0.4));
      },
    };
  },

  // vị trí tuyển dụng / ứng viên: chiếc ghế trượt vào, biển "trống" đung đưa, một người ngồi xuống
  hire(p) {
    const chair = group(
      solid(rrect(-14, -4, 7, 44, 3), p.c3),
      solid(rrect(0, 16, 34, 7, 3.5), p.c3),
      solid(rrect(-12, 33, 5, 26, 2), p.c3),
      solid(rrect(14, 33, 5, 26, 2), p.c3),
    );
    const tag = group(stroke(path([[0, -16], [0, -4]]), p.ink, 2), solid(rrect(0, 6, 40, 20, 5), p.warm), solid(rrect(0, 6, 24, 4, 2), "#fff"));
    tag.translation.set(30, -34);
    const who = token(p.c2, 2.2);
    return {
      g: group(chair, tag, who),
      update(τ) {
        rise(chair, τ, 0, 0.5, 30);
        pop(tag, k01(τ, 0.3, 0.4));
        tag.rotation = Math.sin(τ * 5) * 0.2 * Math.max(0, 1 - τ / 2);
        const d = k01(τ, 1.1, 0.45);
        who.translation.set(2, -5 - (1 - outBack(d)) * 60);
        who.opacity = d > 0 ? 1 : 0;
      },
    };
  },

  // cây xanh / môi trường: thân cây mọc lên, tán lá bật ra; mưa / bão / lụt: mây kéo đến, mưa rơi
  nature(p, m, ctx) {
    const wet = /rain|storm|flood|weather|wet/i.test(ctx.text);
    const ground = solid(rrect(0, 46, 104, 6, 3), p.c1);
    if (wet) {
      const cloud = group(solid(circle(-16, -24, 16), "#fff"), solid(circle(4, -32, 20), "#fff"), solid(circle(22, -22, 14), "#fff"), solid(rrect(2, -14, 70, 18, 9), "#fff"));
      const drops = Array.from({ length: 9 }, (_, i) => {
        const d = solid(rrect(-28 + (i % 5) * 14 + (i > 4 ? 7 : 0), 0, 3, 10, 1.5), p.c3);
        d.k = i;
        return d;
      });
      const puddle = solid(ellipse(0, 44, 30, 5), p.c2);
      return {
        g: group(ground, puddle, ...drops, cloud),
        update(τ) {
          const e = outCubic(k01(τ, 0, 0.6));
          cloud.translation.x = -50 * (1 - e);
          cloud.opacity = e;
          drops.forEach((d) => {
            const ph = (τ * 1.4 + d.k * 0.13) % 1;
            d.translation.y = -4 + ph * 48;
            d.opacity = τ > 0.6 ? 1 - ph * 0.5 : 0;
          });
          puddle.scale = V(0.2 + 0.8 * k01(τ, 0.8, 1.2), 1);
        },
      };
    }
    const trunk = solid(rrect(0, 46, 10, 1, 4), p.c3);
    const leaves = [
      [-14, -10, 18, p.c2],
      [14, -12, 18, p.cool],
      [0, -26, 22, p.c2],
    ].map(([x, y, r, c]) => solid(circle(x, y, r), c));
    return {
      g: group(ground, trunk, ...leaves),
      update(τ) {
        const h = Math.max(1, 52 * outCubic(k01(τ, 0.1, 0.6)));
        trunk.height = h;
        trunk.translation.y = 46 - h / 2;
        leaves.forEach((l, i) => pop(l, k01(τ, 0.6 + i * 0.15, 0.4)));
      },
    };
  },

  // đổi / trả / thay thế / chuyển: hai món đổi chỗ cho nhau theo hai đường vòng có mũi tên
  swap(p) {
    const top = arcPts(0, 0, 32, Math.PI, 2 * Math.PI, 16),
      bot = arcPts(0, 0, 32, 0, Math.PI, 16);
    const a1 = stroke(path(top), p.c2, 4),
      a2 = stroke(path(bot), p.c2, 4);
    const h1 = solid(path([[26, -8], [38, -8], [32, 2]], true), p.c2),
      h2 = solid(path([[-26, 8], [-38, 8], [-32, -2]], true), p.c2);
    const A = solid(rrect(0, 0, 26, 26, 5), p.warm),
      B = solid(rrect(0, 0, 26, 26, 5), p.c3);
    return {
      g: group(a1, a2, h1, h2, A, B),
      update(τ) {
        a1.ending = outCubic(k01(τ, 0.2, 0.5));
        a2.ending = outCubic(k01(τ, 0.4, 0.5));
        h1.opacity = k01(τ, 0.6, 0.2);
        h2.opacity = k01(τ, 0.8, 0.2);
        const e = inOut(k01(τ, 1.0, 1.0));
        A.translation.set(...at(top, e));
        B.translation.set(...at(bot, e));
        A.opacity = B.opacity = k01(τ, 0, 0.3);
      },
    };
  },

  // ---- cử chỉ (vẽ quanh đầu người nói, toạ độ thế giới) ----

  // đồng ý / hiểu rồi: gật đầu
  nod() {
    return { free: true, pose: (τ) => (τ < 1.4 ? "nod" : null), update() {} };
  },

  // khen ngợi: giơ tay, các ngôi sao nhỏ bung ra quanh đầu
  cheer(p, m, ctx) {
    const { sp, dir } = ctx;
    const cx = sp.x + dir * 6 * sp.k,
      cy = sp.hy - 6 * sp.k;
    const stars = Array.from({ length: 7 }, (_, i) => {
      const s = solid(rrect(0, 0, 9, 9, 2), [p.warm, p.c2, p.cool][i % 3]);
      s.rotation = Math.PI / 4;
      return s;
    });
    return {
      g: group(...stars),
      free: true,
      pose: (τ) => (τ < 1.4 ? "raise" : null),
      update(τ) {
        const d = outCubic(k01(τ, 0.1, 0.9));
        stars.forEach((s, i) => {
          const a = -Math.PI + (i / 6) * Math.PI;
          s.translation.set(cx + Math.cos(a) * (26 + d * 26) * (sp.k / 2.3), cy + Math.sin(a) * (26 + d * 26) * (sp.k / 2.3));
          s.opacity = d > 0 ? Math.sin(Math.min(1, d * 1.2) * Math.PI) : 0;
        });
      },
    };
  },

  // câu hỏi: dấu "?" bật lên cạnh đầu người hỏi, nghiêng đầu
  ask(p, m, ctx) {
    const { sp, dir } = ctx;
    const q = group(stroke(path([...arcPts(0, -8, 9, Math.PI, 2.35 * Math.PI, 12), [0, 6]]), p.ink, 5), solid(circle(0, 16, 3.2), p.ink));
    q.translation.set(sp.x + dir * 22 * (sp.k / 2.3) + dir * 14, sp.hy - 15 * sp.k);
    const wrap = group(q);
    return {
      g: wrap,
      free: true,
      pose: (τ) => (τ < 2 ? "tilt" : null),
      update(τ) {
        pop(q, k01(τ, 0.1, 0.45));
        q.rotation = Math.sin(τ * 4) * 0.12;
      },
    };
  },
};

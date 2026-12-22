import Two from "two.js";
import { ease, clamp, circle, ellipse, rrect, rect, path, solid, group, text, measure, qpts, darken, k01, outCubic } from "./theme.js";
import { planLine, buildAction } from "./actions.js";

// Cảnh hội thoại kiểu "video giải thích", cùng phong cách phẳng với ảnh tĩnh (Illust.jsx):
// bảng màu + chi tiết góc sinh từ tiêu đề bài (illustLook). Mỗi CÂU trong lượt thoại là một bước của timeline
// (bắt đầu đúng lúc giọng đọc tới câu đó: state.part / partSince): dò từ khóa → diễn 1–2 hoạt cảnh (actions.js)
// ngay giữa hai nhân vật; câu không có hình thì giữ hoạt cảnh của câu trước trong cùng lượt; camera lia/phóng nhẹ về người nói,
// người nói cử động tay/miệng, người nghe gật đầu; nền trôi chậm.

// Bố cục theo bề rộng thật của khung: hẹp thì thu nhỏ khoảng giữa.
export function dialogueLayout(px) {
  const compact = px < 500;
  const L = compact
    ? { W: 420, H: 300, oy: 14, tableW: 340, gapP: 130, k: 2.0, one: 1.05, two: 0.72, pair: 50 }
    : { W: 640, H: 280, oy: 0, tableW: 410, gapP: 162, k: 2.3, one: 1.2, two: 1.0, pair: 68 };
  return { ...L, compact, s: px / L.W, floor: 236 + L.oy };
}

// ===================== 1. Khối / hình (đơn vị của Illust, rồi scale) =====================

// nền: màu nền, 3 đốm trôi chậm, dải sàn, chi tiết hai góc — như ảnh tĩnh của bài
export function backdrop(L, look) {
  const { W, H, floor } = L;
  const { p, blobs, decor } = look;
  const S = W / 320;
  const g = group(solid(rect(W / 2, H / 2, W + 120, H + 120), p.bg));
  const drift = blobs.map((b, i) => {
    const c = solid(circle(b.x * S, b.y * S, b.rr * S), i === 1 ? p.cool : p.c1, 0.55);
    c.base = [b.x * S, b.y * S];
    g.add(c);
    return c;
  });
  g.add(solid(rect(W / 2, (floor + H + 60) / 2, W + 120, H + 60 - floor), p.c1, 0.7));
  decor.forEach((d) => {
    const o = corner(d, p, (floor + 4) / S);
    if (!o) return;
    o.scale = S;
    g.add(o);
  });
  g.tick = (t) => drift.forEach((c, i) => c.translation.set(c.base[0] + Math.sin(t / 3 + i * 2) * 7, c.base[1] + Math.cos(t / 4 + i) * 4));
  return g;
}

function corner({ x, kind, y }, p, floorU) {
  const sw = (o, c, w) => ((o.fill = "transparent"), (o.stroke = c), (o.linewidth = w), (o.cap = "round"), o);
  switch (kind) {
    case "window":
      return group(solid(rrect(x, 48, 36, 44, 4), "#fff", 0.85), sw(path([[x, 26], [x, 70]]), p.c1, 3), sw(path([[x - 18, 48], [x + 18, 48]]), p.c1, 3));
    case "plant": {
      const by = floorU - 22;
      const leaf = (dx, rot) => {
        const e = solid(ellipse(x + dx, by - 18, 6, 16), p.c3, 0.85);
        e.rotation = rot;
        return e;
      };
      return group(leaf(-5, -0.35), leaf(6, 0.45), solid(path([[x - 10, by], [x + 12, by], [x + 8, by + 24], [x - 6, by + 24]], true), p.warm));
    }
    case "lamp":
      return group(sw(path([[x, 0], [x, 28]]), p.c3, 2), solid(path([[x - 14, 42], ...qpts([x - 14, 42], [x, 18], [x + 14, 42])], true), p.warm));
    case "cloud":
      return solid(ellipse(x, y, 22, 9), "#fff", 0.9);
    case "frame":
      return group(solid(rrect(x, 43, 32, 26, 3), "#fff"), solid(path([[x - 11, 51], [x - 3, 41], [x + 3, 47], [x + 7, 43], [x + 13, 51]], true), p.c2));
    case "dots":
      return group(...Array.from({ length: 9 }, (_, j) => solid(circle(x - 12 + (j % 3) * 12, 36 + Math.floor(j / 3) * 12, 2.2), p.c2)));
    default:
      return null;
  }
}

// Nhân vật như Illust (thân vòm, đầu tròn, tóc, một mắt) + cánh tay có bàn tay, miệng, quầng sáng.
// Toạ độ trong group là đơn vị Illust, nhìn sang phải; người bên phải lật ngang.
export function person(x, hy, k, body, hair, flip) {
  const glow = solid(circle(x, hy + 20, 70), "#fff", 0);
  const g = new Two.Group();
  const torso = solid(path([[-17, 40], ...qpts([-17, 40], [-17, 14], [0, 14]), ...qpts([0, 14], [17, 14], [17, 40])], true), body);
  torso.scale = new Two.Vector(1, 1);
  const arm = group(solid(rrect(8, 0, 17, 6.5, 3.2), darken(body, 10)), solid(circle(17, 0, 3.4), "#f6d5bd"));
  arm.translation.set(6, 21);
  arm.rotation = 1.3;
  arm.scale = new Two.Vector(1, 1);
  const head = new Two.Group();
  const face = solid(circle(0, 0, 11), "#f6d5bd");
  const hairS = solid(
    path([[-11, -1], ...qpts([-11, -1], [-11, -13], [0, -13]), ...qpts([0, -13], [12, -13], [11, -2]), ...qpts([11, -2], [6, -7], [-2, -6]), ...qpts([-2, -6], [-8, -5], [-11, -1])], true),
    hair,
  );
  const eye = solid(circle(4, 1, 1.3), "#5b4a42");
  eye.scale = new Two.Vector(1, 1);
  const mouth = solid(ellipse(7.2, 5.6, 1.7, 0.9), "#b4544a");
  mouth.scale = new Two.Vector(1, 1);
  head.add(face, hairS, eye, mouth);
  g.add(torso, arm, head);
  g.translation.set(x, hy);
  g.scale = new Two.Vector(flip ? -k : k, k);
  return { g: group(glow, g), glow, torso, arm, head, eye, mouth, x, hy, k };
}

// Bàn như Illust: mặt bàn + hai chân.
function table(L, p) {
  const { W, oy, tableW, floor, k } = L;
  const cx = W / 2,
    y = 204 + oy,
    u = k / 1.15;
  const legs = [-1, 1].map((d) => solid(rrect(cx + d * (tableW / 2 - 18 * u), (y + 5 * u + floor + 8) / 2, 8 * u, floor + 8 - y - 5 * u, 3 * u), p.c3));
  return group(...legs, solid(rrect(cx, y, tableW, 10 * u, 5 * u), p.c3));
}

// Nhãn từ khóa của câu (để học từ): viên trắng trên cùng, trượt xuống khi đổi câu.
export function chip(L, p) {
  const box = solid(rrect(0, 0, 100, 28, 14), "#fff");
  const label = text("", 0, 1, { size: L.compact ? 13 : 14, weight: 650, fill: p.ink });
  const g = group(box, label);
  g.opacity = 0;
  return {
    g,
    has: () => !!label.value,
    set(words) {
      label.value = words;
      box.width = measure(words, L.compact ? 13 : 14, 650) + 28;
    },
  };
}

// Thanh tiến trình n bước + "k/n"; chừa chỗ bên trái cho nút phát (HTML). hit(x) → bước được bấm.
export function progress(n, y, x0, x1, p) {
  const g = new Two.Group();
  const right = x1 - 44;
  const gap = n > 12 ? 3 : 5;
  const sw = (right - x0 - gap * (n - 1)) / n;
  const segs = Array.from({ length: n }, (_, i) => {
    const cx = x0 + sw / 2 + i * (sw + gap);
    const base = solid(rrect(cx, y, sw, 6, 3), "#fff", 0.8);
    const bar = solid(rrect(cx, y, sw, 6, 3), p.c3);
    g.add(base, bar);
    return { bar, cx, f: 0 };
  });
  const label = text("", x1, y + 1, { size: 13, weight: 700, fill: p.ink, alignment: "right" });
  g.add(label);
  return {
    g,
    hit: (x, yy) => (Math.abs(yy - y) < 16 && x >= x0 - gap && x <= right + gap ? clamp(Math.floor((x - x0) / (sw + gap)), 0, n - 1) : -1),
    update(act, frac) {
      segs.forEach((s, i) => {
        s.f = ease(s.f, i < act ? 1 : i === act ? frac : 0, 0.15);
        const w = Math.max(1, sw * s.f);
        s.bar.visible = sw * s.f > 1;
        s.bar.width = w;
        s.bar.translation.x = s.cx - sw / 2 + w / 2;
        s.bar.fill = i === act ? p.ink : p.c3;
      });
      label.value = `${Math.max(0, act + 1)}/${n}`;
    },
  };
}

// ===================== 2. Timeline theo bước + 3. cập nhật mỗi khung hình =====================

export function buildDialogue(two, L, st, n, look, reduce) {
  const { W, H, oy, gapP, k, s: px } = L;
  const { p } = look;
  const cx = W / 2,
    tableY = 204 + oy,
    hy = tableY - 42 * k;
  const people = [person(cx - gapP, hy, k, p.c2, p.ink, false), person(cx + gapP, hy, k, p.warm, "#7a5644", true)];
  const bg = backdrop(L, look);
  const stageLayer = new Two.Group(); // hoạt cảnh trong ô (giữa hai người)
  const freeLayer = new Two.Group(); // hoạt cảnh theo toạ độ thế giới (trên mặt bàn)
  const world = group(...people.map((x) => x.g), table(L, p), freeLayer, stageLayer);
  const tag = chip(L, p);
  // nút phát + nút lặp HTML ở góc trái dưới (34px + 30px, cách mép 10px): quy đổi sang đơn vị viewBox
  const bar = progress(n, H - 25 / px, 16 + 92 / px, W - 16, p);
  two.add(bg, world, tag.g, bar.g);

  let key = null,
    line = null,
    boxed = [], // hoạt cảnh trong ô (giữ qua các câu không có hình trong cùng lượt thoại)
    gest = [], // cử chỉ / hoạt cảnh tự do của câu hiện tại
    tagAt = 0,
    leaving = [],
    blinkAt = 0,
    zoom = 1,
    panX = 0;

  const drop = (list) => list.forEach((a) => a.g && leaving.push(a.g));

  // bắt đầu bước mới (một câu): cử chỉ cũ lui ra; câu có hình thì thay hoạt cảnh trong ô
  const enter = (s, t) => {
    // mốc của bước = lúc giọng bắt đầu đọc câu này (không phải khung hình đầu tiên vẽ được) → hình khớp tiếng
    const since = s.partSince || s.since;
    const late = since ? (performance.now() - since) / 1000 : 0;
    const t0 = t - (late > 0 && late < 5 ? late : 0);
    const newLine = s.line !== line;
    line = s.line;
    drop(gest);
    gest = [];
    const who = s.speaker;
    if (s.line < 0 || who < 0) {
      drop(boxed);
      boxed = [];
      return tag.set("");
    }
    const sp = people[who],
      other = people[1 - who];
    const ctx = { text: s.sentence || s.text || "", sp, other, dir: who ? -1 : 1, tableY };
    const made = planLine(ctx.text).map((step) => ({ ...buildAction(step, p, ctx), word: step.word, t0 }));
    const box = made.filter((a) => !a.free && a.g);
    gest = made.filter((a) => !box.includes(a));
    gest.filter((a) => a.g).forEach((a) => freeLayer.add(a.g));
    if (!box.length) {
      if (newLine) drop(boxed), (boxed = []), tag.set((s.word || "").split(" · ")[0]), (tagAt = t0);
      const w = gest.map((a) => a.word).filter(Boolean);
      if (w.length) tag.set(w.join(" · ")), (tagAt = t0);
      return;
    }
    drop(boxed);
    boxed = box;
    box.forEach((a, i) => {
      // bọc một group để đặt chỗ/cỡ và cho lui ra, không đụng translation/scale bên trong của hoạt cảnh
      const pair = boxed.length > 1;
      const wrap = group(a.g);
      wrap.translation.set(cx + (pair ? (i ? 1 : -1) * L.pair : 0), 122 + oy);
      wrap.scale = pair ? L.two : L.one;
      a.g = wrap;
      stageLayer.add(wrap);
    });
    tag.set(made.map((a) => a.word).filter(Boolean).join(" · "));
    tagAt = t0;
  };

  const step = (t) => {
    const s = st.current;
    const who = s.line >= 0 ? (s.speaker ?? -1) : -1;
    const k2 = `${s.line}:${s.part ?? 0}`;
    if (k2 !== key) (key = k2), enter(s, t);
    const τa = (a) => (reduce ? 99 : t - a.t0);
    const τ = reduce ? 99 : t - tagAt;
    const acts = [...boxed, ...gest];

    // hoạt cảnh của câu hiện tại + hoạt cảnh cũ lui ra (mờ dần, trôi lên)
    acts.forEach((a) => a.update(τa(a)));
    leaving = leaving.filter((g) => {
      g.opacity -= 0.08;
      g.translation.y -= 1.2;
      if (g.opacity > 0) return true;
      g.parent?.remove(g);
      return false;
    });
    // tư thế do các hoạt cảnh yêu cầu: tay (reach | both | wave | raise), đầu (nod | tilt)
    const poses = new Set(acts.map((a) => a.pose?.(τa(a))).filter(Boolean));

    // nhân vật: thở, chớp mắt; người nói cử động tay + miệng + quầng sáng; người nghe gật đầu
    if (t > blinkAt + 3.4) blinkAt = t + Math.random();
    const blink = t > blinkAt && t < blinkAt + 0.13;
    people.forEach((x, i) => {
      const me = i === who,
        talking = me && s.talking;
      x.torso.scale.y = 1 + Math.sin(t * 1.8 + i * 2) * 0.015;
      const listen = who >= 0 && !me ? Math.pow(Math.max(0, Math.sin(t * 2.4 + i)), 6) * 0.12 : 0;
      const nod = me && poses.has("nod") ? Math.pow(Math.abs(Math.sin(τ * 5)), 2) * 0.16 : 0;
      x.head.rotation = ease(x.head.rotation, listen + nod + (me && poses.has("tilt") ? -0.13 : 0), 0.3);
      x.head.translation.y = talking && !nod ? -Math.abs(Math.sin(t * 8)) * 1.2 : (listen + nod) * 6;
      x.mouth.scale.y = talking ? 0.6 + Math.abs(Math.sin(t * 15 + Math.sin(t * 4))) * 1.8 : 0.8;
      x.eye.scale.y = blink ? 0.15 : 1;
      const reach = (me && poses.has("reach")) || (who >= 0 && poses.has("both"));
      const want = reach
        ? -0.05
        : me && poses.has("wave")
          ? -1.15 + Math.sin(t * 9) * 0.35
          : me && poses.has("raise")
            ? -1.0 + Math.sin(t * 4) * 0.08
            : talking
              ? 0.95 + Math.sin(t * 3.2) * 0.25
              : 1.3;
      x.arm.rotation = ease(x.arm.rotation, want, 0.15);
      x.arm.scale.x = ease(x.arm.scale.x, reach ? 1.5 : 1, 0.15);
      x.glow.opacity = ease(x.glow.opacity, me ? (talking ? 0.55 + Math.sin(t * 4) * 0.1 : 0.45) : 0, 0.1);
      x.g.opacity = ease(x.g.opacity, who < 0 || me ? 1 : 0.72, 0.1);
    });

    // camera: phóng nhẹ + lia về phía người nói; nền chạy chậm hơn (parallax)
    zoom = ease(zoom, who >= 0 ? 1.05 : 1, 0.05);
    panX = ease(panX, who >= 0 ? (cx - people[who].x) * 0.1 : 0, 0.05);
    const fy = 130 + oy;
    world.scale = zoom;
    world.translation.set(cx * (1 - zoom) + panX, fy * (1 - zoom));
    const zb = 1 + (zoom - 1) * 0.4;
    bg.scale = zb;
    bg.translation.set(cx * (1 - zb) + panX * 0.4, fy * (1 - zb));
    bg.tick(reduce ? 0 : t);

    // nhãn từ khóa trượt xuống
    const e = outCubic(k01(τ, 0.1, 0.5));
    tag.g.opacity = tag.has() ? e : 0;
    tag.g.translation.set(cx, 24 + oy - (1 - e) * 14);

    // tiến trình: bước hiện tại đầy dần theo thời lượng đọc
    const frac = s.talking ? Math.min(1, (performance.now() - s.since) / s.dur) : s.line >= 0 ? 1 : 0;
    bar.update(s.line ?? -1, frac);
  };
  step.hit = bar.hit;
  return step;
}

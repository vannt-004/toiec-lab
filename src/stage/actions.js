import { clamp, circle, ellipse, rrect, rect, path, solid, group, text, qpts, k01, outCubic, outBack, inOut } from "./theme.js";
import { num, stroke, pop, at, token } from "./kit.js";
import { PROPS } from "./props.js";
import { CONCEPTS } from "./concepts.js";

// Thư viện "hành động" diễn hoạt lời nói: mỗi câu được dò theo từ khóa và kích hoạt 1–2 hoạt cảnh nhỏ
// vẽ thẳng trên sân khấu (thanh mọc lên, dòng thời gian, đội ngũ, hồ sơ trượt qua bàn…).
// Mỗi hành động: build(p, m, ctx) → { g?, update(τ), free?, pose?(τ) }
//   τ      = số giây kể từ khi câu bắt đầu (cùng một nhịp cho mọi hành động)
//   g      = khối hình vẽ trong ô 120×120 (tâm 0,0); cảnh tự đặt vị trí + cỡ
//   free   = hình đặt theo toạ độ thế giới (vd tờ hồ sơ trượt giữa hai người), không chiếm ô
//   pose   = tư thế tay của người nói ("reach" | "wave") trong lúc diễn

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];

const BUILD = {
  ...PROPS,
  ...CONCEPTS,
  // kinh nghiệm/kỹ năng: ba thanh mọc lên theo nhịp, ngôi sao bật trên thanh cao nhất
  bars(p) {
    const hs = [38, 60, 84],
      cols = [p.c2, p.c3, p.warm];
    const base = solid(rrect(0, 51, 112, 5, 2.5), p.c1);
    const bs = hs.map((_, i) => solid(rrect(-36 + i * 36, 48, 24, 1, 1), cols[i]));
    const star = solid(circle(36, -48, 6), p.warm);
    return {
      g: group(base, ...bs, star),
      update(τ) {
        bs.forEach((b, i) => {
          const h = Math.max(1, hs[i] * outBack(k01(τ, 0.2 + i * 0.18, 0.6)));
          b.height = h;
          b.radius = Math.min(6, h / 2);
          b.translation.y = 48 - h / 2;
        });
        pop(star, k01(τ, 1.05, 0.4));
      },
    };
  },

  // "three years": đường thời gian vẽ dần, các mốc 1..n bật lên khi chấm chạy qua
  timeline(p, m) {
    const n = clamp(num(m[1]), 1, 6);
    const ln = stroke(path([[-54, 0], [54, 0]]), p.c3, 4);
    const xs = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : -54 + (i * 108) / (n - 1)));
    const dots = xs.map((x, i) => solid(circle(x, 0, 8), i === n - 1 ? p.warm : p.c2));
    const labels = xs.map((x, i) => text(String(i + 1), x, 24, { size: 13, weight: 700, fill: p.ink }));
    const runner = solid(circle(-54, 0, 4.5), p.ink);
    return {
      g: group(ln, ...dots, ...labels, runner),
      update(τ) {
        const e = outCubic(k01(τ, 0.1, 1.2));
        ln.ending = e;
        runner.translation.x = -54 + 108 * e;
        runner.opacity = 1 - k01(τ, 1.4, 0.3);
        dots.forEach((d, i) => {
          const x = k01(τ, 0.1 + (n === 1 ? 0.6 : i / (n - 1)) * 1.1, 0.35);
          pop(d, x);
          labels[i].opacity = x;
        });
      },
    };
  },

  // "team of ten": người tí hon bật ra thành đội hình; có "supervise/manage/lead" thì thêm trưởng nhóm ở trên
  team(p, m, ctx) {
    const n = clamp(num(m[1] || m[2]) || 6, 2, 12);
    const lead = /supervis|manag|lead|head/i.test(ctx.text);
    const cols = n > 6 ? Math.ceil(n / 2) : n,
      w = (cols - 1) * 20;
    const ts = Array.from({ length: n }, (_, i) => {
      const t = token(i % 3 === 1 ? p.c2 : p.c3);
      t.translation.set(-w / 2 + (i % cols) * 20, 18 + Math.floor(i / cols) * 26);
      return t;
    });
    const parts = [...ts];
    let boss, links;
    if (lead) {
      links = [stroke(path([[0, -22], [0, -4]]), p.c1, 3), stroke(path([[-w / 2, 2], [-w / 2, -4], [w / 2, -4], [w / 2, 2]]), p.c1, 3)];
      boss = token(p.warm, 1.5);
      boss.translation.set(0, -40);
      parts.unshift(...links, boss);
    }
    return {
      g: group(...parts),
      update(τ) {
        if (boss) {
          pop(boss, k01(τ, 0.1, 0.4));
          links.forEach((l) => (l.ending = outCubic(k01(τ, 0.4, 0.5))));
        }
        ts.forEach((t, i) => {
          const x = k01(τ, (boss ? 0.7 : 0.2) + i * 0.07, 0.35);
          t.opacity = Math.min(1, x * 3);
          t.scale = Math.max(0.001, outBack(x));
        });
      },
    };
  },

  // hồ sơ trượt lên, các dòng chữ tự viết; "two references" → hai thẻ người giới thiệu xòe ra
  docs(p, m, ctx) {
    const refs = clamp(num((ctx.text.match(/\b(\w+)\s+references?\b/i) || [])[1]), 0, 3);
    const sheet = group(solid(rrect(0, 0, 56, 72, 6), "#fff"), solid(circle(-14, -20, 7), p.c2), solid(rrect(8, -22, 18, 4, 2), p.c3));
    const lines = [0, 1, 2].map((i) => solid(rrect(-20, -2 + i * 12, 1, 4, 2), p.c1));
    sheet.add(...lines);
    sheet.translation.x = refs ? -18 : 0;
    const cards = Array.from({ length: refs }, (_, i) => {
      const c = group(solid(rrect(0, 0, 40, 26, 5), "#fff"), solid(circle(-10, 0, 6), p.c3), solid(rrect(7, -4, 14, 3, 1.5), p.c1), solid(rrect(5, 4, 10, 3, 1.5), p.c1));
      c.translation.set(36, -16 + i * 32);
      c.rotation = i % 2 ? 0.08 : -0.08;
      return c;
    });
    return {
      g: group(sheet, ...cards),
      update(τ) {
        const e = outCubic(k01(τ, 0.1, 0.6));
        sheet.translation.y = 40 * (1 - e);
        sheet.opacity = e;
        lines.forEach((l, i) => {
          const w = Math.max(1, [36, 30, 22][i] * outCubic(k01(τ, 0.5 + i * 0.15, 0.35)));
          l.width = w;
          l.translation.x = -20 + w / 2;
        });
        cards.forEach((c, i) => pop(c, k01(τ, 0.9 + i * 0.22, 0.4)));
      },
    };
  },

  // "here is my application": người nói đưa tay, tờ hồ sơ trượt dọc mặt bàn sang người nghe; có "certificate" thì dấu niêm bật lên
  handover(p, m, ctx) {
    const { sp, other, dir, tableY } = ctx;
    const paper = group(solid(rrect(0, 0, 54, 36, 4), "#fff"), solid(rrect(-6, -8, 30, 4, 2), p.c1), solid(rrect(-10, 0, 22, 4, 2), p.c1), solid(rrect(-4, 8, 34, 4, 2), p.c1));
    const seal = group(
      solid(path([[-4, 3], [-8, 15], [-2, 11], [0, 3]], true), p.c3),
      solid(path([[4, 3], [8, 15], [2, 11], [0, 3]], true), p.c3),
      solid(circle(0, 0, 8), p.warm),
      solid(circle(0, 0, 3.5), "#fff", 0.7),
    );
    seal.translation.set(18, 8);
    seal.visible = /certificate|seal|signed/i.test(ctx.text);
    paper.add(seal);
    const x0 = sp.x + dir * 40,
      x1 = other.x - dir * 48,
      y = tableY - 20;
    paper.opacity = 0;
    return {
      g: paper,
      free: true,
      pose: (τ) => (τ < 1.6 ? "reach" : null),
      update(τ) {
        const e = outCubic(k01(τ, 0.45, 1.0));
        paper.translation.set(x0 + (x1 - x0) * e, y - Math.sin(e * Math.PI) * 16);
        paper.rotation = (1 - e) * -0.15 * dir;
        paper.opacity = k01(τ, 0.3, 0.2);
        if (seal.visible) pop(seal, k01(τ, 1.5, 0.4));
      },
    };
  },

  // doanh số / tăng trưởng: trục vẽ ra, đường biểu đồ vẽ dần đi lên
  chart(p) {
    const axes = stroke(path([[-50, -46], [-50, 42], [54, 42]]), p.ink, 3.5);
    const grid = [0, 1, 2].map((i) => solid(rrect(-28 + i * 26, 42 - (14 + i * 14) / 2, 14, 14 + i * 14, 3), p.c1));
    const ln = stroke(path([[-40, 28], [-18, 10], [2, 18], [24, -10], [46, -34]]), p.warm, 6);
    const head = solid(circle(46, -34, 7), p.c3);
    return {
      g: group(...grid, axes, ln, head),
      update(τ) {
        axes.ending = outCubic(k01(τ, 0, 0.45));
        grid.forEach((g, i) => (g.opacity = k01(τ, 0.3 + i * 0.1, 0.3)));
        ln.ending = outCubic(k01(τ, 0.4, 0.9));
        pop(head, k01(τ, 1.2, 0.4));
      },
    };
  },

  // lương / chi phí: đồng xu rơi xuống chồng lên; "negotiable" → mũi tên lên xuống nhấp nhô
  coins(p, m, ctx) {
    const neg = /negotia|discount|raise|adjust/i.test(ctx.text);
    const ox = neg ? -12 : 0;
    const cs = [0, 1, 2, 3].map(() => group(solid(ellipse(0, 0, 24, 8), p.warm), solid(ellipse(0, -3, 24, 8), "#fff", 0.5)));
    const up = solid(path([[34, -14], [50, -14], [42, -26]], true), p.c3);
    const dn = solid(path([[34, 0], [50, 0], [42, 12]], true), p.c3);
    up.visible = dn.visible = neg;
    return {
      g: group(...cs, up, dn),
      update(τ) {
        cs.forEach((c, i) => {
          const e = outBack(k01(τ, 0.15 + i * 0.16, 0.45));
          c.translation.set(ox, 36 - i * 12 - (1 - e) * 50);
          c.opacity = k01(τ, 0.15 + i * 0.16, 0.1);
        });
        if (neg) {
          const v = k01(τ, 0.9, 0.3);
          up.opacity = dn.opacity = v;
          up.translation.y = -Math.abs(Math.sin(τ * 3)) * 5;
          dn.translation.y = Math.abs(Math.sin(τ * 3 + 1.5)) * 5;
        }
      },
    };
  },

  // đào tạo / chương trình: bậc thang vẽ dần, người tí hon nhảy từng bậc, cờ bật ở đỉnh
  stairs(p) {
    const pts = [[-56, 44], [-28, 44], [-28, 22], [0, 22], [0, 0], [28, 0], [28, -22], [56, -22]];
    const st = stroke(path(pts), p.c3, 5);
    const pole = stroke(path([[48, -22], [48, -52]]), p.ink, 3);
    const flag = solid(path([[48, -52], [62, -46], [48, -40]], true), p.warm);
    const hop = token(p.c2, 1.2);
    const tops = [[-42, 44], [-14, 22], [14, 0], [40, -22]];
    return {
      g: group(st, pole, flag, hop),
      update(τ) {
        st.ending = outCubic(k01(τ, 0.1, 0.8));
        pole.ending = k01(τ, 0.8, 0.3);
        const u = clamp((τ - 0.9) / 0.38, 0, tops.length - 1);
        const i = Math.min(tops.length - 2, Math.floor(u)),
          f = u - i;
        const [ax, ay] = tops[i],
          [bx, by] = tops[i + 1];
        hop.translation.set(ax + (bx - ax) * f, ay + (by - ay) * f - 10 - Math.sin(f * Math.PI) * 14);
        hop.opacity = k01(τ, 0.5, 0.3);
        pop(flag, k01(τ, 2.1, 0.4));
      },
    };
  },

  // người hướng dẫn: hai người tí hon (lớn + nhỏ) cùng đi trên con đường chấm
  guide(p) {
    const pts = [[-56, 40], ...qpts([-56, 40], [0, 50], [10, 6], 10), ...qpts([10, 6], [20, -36], [56, -34], 10)];
    const trail = stroke(path(pts), p.c1, 4);
    trail.dashes = [2, 9];
    const big = token(p.c3, 1.5),
      small = token(p.c2, 1.05);
    return {
      g: group(trail, small, big),
      update(τ) {
        trail.ending = outCubic(k01(τ, 0, 0.7));
        const u = inOut(k01(τ, 0.4, 2.2));
        const walk = (t, v, lag, s) => {
          const [x, y] = at(pts, clamp(v - lag, 0, 1));
          t.translation.set(x, y - 8 * s - Math.abs(Math.sin(τ * 10 + lag * 9)) * 2);
          t.opacity = k01(τ, 0.3, 0.3);
        };
        walk(big, u, 0, 1.5);
        walk(small, u, 0.14, 1.05);
      },
    };
  },

  // lịch: tờ lịch trượt vào, ô ngày được nhắc (vd Friday) tô màu, vòng tròn + dấu tick vẽ dần
  calendar(p, m, ctx) {
    const di = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`, "i").test(ctx.text));
    const col = di >= 0 ? di : 2;
    const card = solid(rrect(0, 4, 116, 90, 10), "#fff");
    const head = group(solid(rrect(0, -31, 116, 18, 8), p.c3), solid(rect(0, -25, 116, 6), p.c3));
    const letters = ["M", "T", "W", "T", "F"].map((L, i) => text(L, -44 + i * 22, -31, { size: 11, weight: 700, fill: "#fff" }));
    const cells = [];
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 5; c++) cells.push(solid(rrect(-44 + c * 22, -6 + r * 22, 16, 14, 4), p.c1));
    const target = cells[5 + col];
    const cx = -44 + col * 22,
      cy = 16;
    const ring = stroke(circle(cx, cy, 13), p.ink, 2.5);
    const tick = stroke(path([[cx - 5, cy], [cx - 1, cy + 4], [cx + 6, cy - 5]]), p.ink, 3);
    const g = group(card, head, ...letters, ...cells, ring, tick);
    return {
      g,
      update(τ) {
        const e = outCubic(k01(τ, 0.05, 0.55));
        g.opacity = e;
        g.translation.y = 30 * (1 - e);
        target.fill = τ > 0.75 ? p.warm : p.c1;
        ring.ending = outCubic(k01(τ, 0.8, 0.6));
        tick.ending = outCubic(k01(τ, 1.3, 0.4));
      },
    };
  },

  // chào / cảm ơn: chỉ là cử chỉ — người nói vẫy tay
  wave() {
    return { free: true, pose: (τ) => (τ < 1.8 ? "wave" : null), update() {} };
  },
};

// Luật dò theo thứ tự xuất hiện trong câu. word: chữ hiện trên nhãn (để học từ).
// gesture: cử chỉ (tối đa 1/câu); free: vẽ theo toạ độ thế giới, không chiếm ô; còn lại tối đa 2 hoạt cảnh trong ô.
const RULES = [
  // — cử chỉ
  { id: "wave", re: /\b(thank you|thanks|hello|welcome|good (?:morning|afternoon|evening))\b/i, gesture: true },
  { id: "cheer", re: /\b(great|perfect|excellent|wonderful|fantastic|amazing|congratulations|well done)\b/i, gesture: true },
  { id: "nod", re: /\b(yes|agreed|understood|certainly|sure|of course|okay|ok|got it|no problem|absolutely|sounds good)\b/i, gesture: true },
  // — hoạt cảnh tự do
  {
    id: "handover",
    re: /\b(here is|here's|here are|attached|submit|hand in)\b/i,
    need: /(résumé|\b(?:application|resume|form|document|report|certificate|file|contract|copy)\b)/i,
    drop: ["docs"],
    free: true,
  },
  // — hoạt cảnh trong ô (thứ tự chỉ dùng khi hai luật khớp cùng một chỗ)
  { id: "timeline", re: /\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(years?|months?|weeks?)\b/i },
  { id: "team", re: /\b(?:team of (\w+)|(\w+) (?:employees|people|staff|members|workers)|team|staff|employees|colleagues|volunteers)\b/i },
  { id: "bars", re: /\b(experience|skills?|qualifications?|expertise)\b/i },
  { id: "docs", re: /(résumé|\b(?:resume|application|documents?|forms?|references?|portfolio|cv|report|draft|brochure|manual|handbook)\b)/i },
  { id: "chart", re: /\b(sales|growth|increase[ds]?|profits?|revenue|market|forecast|results?)\b/i },
  { id: "coins", re: /\b(salary|pay|wages?|prices?|costs?|budget|fees?|money|bonus|discount|cheap|expensive|afford|account|deposit|savings|funds?|loan|credit|debit|bank|invest\w*|percent)\b/i },
  { id: "receipt", re: /\b(receipt|invoice|bill|refund|charged?|statement|payment|paid|tax|reimburse\w*)\b/i },
  { id: "stairs", re: /\b(training|program|(?<!\bof )courses?|workshop|new hires?|learn\w*|lesson)\b/i },
  { id: "guide", re: /\b(mentor|guide|coach|show you|walk you)\b/i },
  { id: "calendar", re: /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|schedule[ds]?|deadline|appointment|tomorrow|today|next year|date)\b/i },
  { id: "phone", re: /\b(call(?:ed|ing|s)?|phone|voicemail|extension|hotline|text me)\b/i },
  { id: "mail", re: /\b(e-?mail(?:ed|s)?|send|sent|mail(?:ed)?|letter|memo|newsletter|invitations?|invite[ds]?|message|reply)\b/i },
  { id: "laptop", re: /\b(computer|laptop|software|online|website|system|app|data|password|portal|network|log ?in|digital|upload|download|file|database|access code|screen)\b/i },
  { id: "building", re: /\b(building|headquarters|branch|property|apartment|construction|tenant|rent(?:al)?|real estate|landlord|renovat\w*)\b/i },
  { id: "door", re: /\b(room|office|desk|space|floor|lobby|door|entrance|reception|front desk|check in|check-in)\b/i },
  { id: "truck", re: /\b(ship(?:ping|ped|ment|ments)?|deliver(?:y|ed|ies)?|truck|(?<!\bbenefits? )packages?|parcel|(?<!\b(?:in|the) )orders?|ordered|supplier|warehouse|courier|freight|(?<=\b(?:in|of) )stock|inventory)\b/i },
  { id: "plane", re: /\b(flights?|fly|flying|airport|airline|plane|trip|travel\w*|boarding|layover|abroad|overseas|vacation|holiday|tour)\b/i },
  { id: "clock", re: /\b(minutes?|hours?|late|delay(?:ed|s)?|o'clock|early|on time|quick(?:ly)?|soon|wait(?:ing)?|noon)\b|\b\d{1,2}(?::\d\d)?\s?(?:a\.m\.|p\.m\.|am\b|pm\b)/i },
  { id: "check", re: /\b(confirm(?:ed|ation)?|approv(?:e|ed|al)|complete[ds]?|done|finished|accept(?:ed)?|ready|signed|agreed|passed)\b/i },
  { id: "meeting", re: /\b(meeting|conference|discuss(?:ion)?|agenda|presentation|seminar|brainstorm\w*|interview)\b/i },
  { id: "food", re: /\b(lunch|dinner|breakfast|meals?|food|restaurant|menu|catering|caterer|kitchen|chef|snacks?|coffee|tea|dish(?:es)?|buffet|banquet|vegetarian|allergic|refreshments)\b/i },
  { id: "cart", re: /\b(store|shop(?:ping)?|buy(?:ing)?|bought|purchase[sd]?|items?|products?|customers?|checkout|sale|clearance|stock up)\b/i },
  { id: "bulb", re: /\b(ideas?|suggest(?:ion)?|propos(?:e|al)|plan(?:s|ning)?|solution|creative|design|brand|campaign|advertis\w*)\b/i },
  { id: "warn", re: /\b((?<!\bno )problem|issue|broken|error|damaged?|complain(?:t|ts)?|noise|leak(?:ing)?|wrong|missing|urgent|safety|hazard|injur\w*|accident|fire|alarm)\b/i },
  { id: "gear", re: /\b(repair\w*|fix(?:ing)?|maintenance|technician|equipment|install(?:s|ed|ing|ation|ations|er|ers)?|machines?|machinery|factory|production|assembly|tools?|upgrade|printer)\b/i },
  { id: "ticket", re: /\b(tickets?|admission|seats?|boarding pass|reservation|reserve[d]?|book(?:ed|ing)?)\b/i },
  { id: "map", re: /\b(where|location|address|near(?:by)?|station|venue|directions?|downtown|street|parking|map|route|located|branch office)\b/i },
  { id: "sign", re: /\b(sign(?:ature)?|contract|agreement|lease|policy|terms|license|permit)\b/i },
  { id: "health", re: /\b(doctor|physician|hospital|clinic|medic\w*|pills?|prescri\w*|pharmac\w*|headaches?|fever|patient|treatment|diet|dentist|recovery|health\w*|sick|symptoms?)\b/i },
  { id: "award", re: /\b(awards?|prizes?|promot(?:ed|ion)|celebrat\w*|retirement|party|ceremon\w*|anniversary|winner|trophy)\b/i },
  { id: "show", re: /\b(theater|theatre|gallery|museum|art|arts|sculpture|premiere|concert|exhibit\w*|film|movie|speech|audience|performance|stage|festival|auction)\b/i },
  { id: "hire", re: /\b(position|vacanc\w*|jobs?|applicants?|candidates?|posting|replacement|recruit\w*|fill (?:a|the) (?:role|position))\b/i },
  { id: "nature", re: /\b(garden|trees?|plants?|green|environment\w*|recycl\w*|rain\w*|storm|flood\w*|weather|sustainab\w*)\b/i },
  { id: "swap", re: /\b(return(?:ed|s)?|exchange[sd]?|replace[sd]?|switch|transfer)\b/i },
  { id: "join", re: /\b(deal|partner(?:ship|s)?|merge[rd]?|collaborat\w*|cooperat\w*|join(?:ing)?|team up|hired|welcome aboard|offer)\b/i },
];

// Kế hoạch cho một câu: ≤1 cử chỉ + hoạt cảnh tự do + ≤2 hoạt cảnh trong ô; câu hỏi không có gì khác → dấu "?"
// solo: chỉ có một người dẫn (đoạn văn) → bỏ hoạt cảnh cần người thứ hai (trao giấy tờ).
export function planLine(text, { solo = false } = {}) {
  let hits = [];
  for (const r of RULES) {
    if (solo && r.id === "handover") continue;
    const m = text.match(r.re);
    if (!m || (r.need && !r.need.test(text))) continue;
    hits.push({ ...r, m, at: m.index });
  }
  const drop = new Set(hits.flatMap((h) => h.drop || []));
  hits = hits.filter((h) => !drop.has(h.id)).sort((a, b) => a.at - b.at);
  const gesture = hits.filter((h) => h.gesture).slice(0, 1);
  const free = hits.filter((h) => h.free);
  const boxed = hits.filter((h) => !h.gesture && !h.free).slice(0, 2);
  const keep = [...gesture, ...free, ...boxed];
  if (!free.length && !boxed.length && !gesture.length && /\?/.test(text)) keep.push({ id: "ask", gesture: true, m: [""] });
  return keep.map((h) => ({ id: h.id, m: h.m, word: wordOf(h, text) }));
}

function wordOf(h, text) {
  if (h.gesture) return "";
  if (h.id === "handover") {
    const doc = text.match(h.need)[0];
    return /certificate/i.test(text) && !/certificate/i.test(doc) ? `${doc} · certificate` : doc;
  }
  if (h.id === "docs") {
    const r = text.match(/\b\w+\s+references?\b/i);
    return r && !/reference/i.test(h.m[0]) ? `${h.m[0]} · ${r[0]}` : h.m[0];
  }
  if (h.id === "calendar") return (text.match(new RegExp(`\\b(${DAYS.join("|")})\\b`, "i")) || h.m)[0];
  return h.m[0];
}

export function buildAction(step, p, ctx) {
  return BUILD[step.id](p, step.m, ctx);
}

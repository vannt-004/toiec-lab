import React from "react";

// Ảnh minh họa phẳng (SVG) cho từng bài đọc/hội thoại: chọn cảnh theo từ khóa trong tiêu đề,
// tô theo sắc độ (hue) của chủ đề, chi tiết trang trí sinh từ seed để mỗi bài một vẻ.

const RULES = [
  ["trophy", /promot|retire|congrat|award|recogni|celebrat|anniversar|farewell|reward/i],
  ["mail", /letter|memo|invitation|newsletter|email|bulletin|correspond/i],
  ["calendar", /schedul|calendar|year ahead|deadline|appointment|timeline|agenda/i],
  ["interview", /interview|recruit|candidate|job offer|talking to|leader/i],
  ["team", /welcome|onboard|team|staff|colleague|volunteer|hiring|help wanted|wanted|staffing|admission|community/i],
  ["store", /store|shop|checkout|sale|retail|buying|customer|returning|market(?!ing)/i],
  ["food", /lunch|dinner|chef|restaurant|menu|food|picnic|luncheon|café|cafe|catering|gala|meal|cook/i],
  ["plane", /travel|flight|airfare|airport|trip|hotel|resort|tour|booking|reservation|vacation|luggage/i],
  ["health", /hospital|patient|medical|drugstore|pharmac|wellness|clinic|doctor|health|fitness/i],
  ["nature", /garden|green|cleanup|park|storm|environment|sustainab|recycl/i],
  ["truck", /ship|deliver|order|warehouse|distribut|supplier|freight|logistic/i],
  ["factory", /factory|productivity|line three|manufactur|fastener|plant|equipment|industr|floor|assembly/i],
  ["contract", /contract|agreement|policy|complian|patent|handbook|rule|legal|confidential|terms|vendor|outsourc|regulation|dismissal/i],
  ["money", /bank|account|tax|expense|fee|payroll|budget|price|quote|bid|cost|invest|fund|financ|capital|money|reimburs/i],
  ["laptop", /app\b|software|portal|online|website|computer|data|digital|system|network|\bIT\b|tech|device|password|upgrade|cyber|platform/i],
  ["building", /property|building|renovat|rent|lease|apartment|office space|construction|real estate|tenant|move|relocat|space|library/i],
  ["media", /film|festival|gallery|art|news|magazine|show|exhibit|ticket|auction|screening|broadcast|brochure|advert|campaign|launch|fair|trade/i],
  ["phone", /question|call|help|asking|request|complain|problem/i],
  ["chart", /review|report|meeting|planning|plan|quarter|result|survey|analysis|strategy|update/i],
];
const TOPIC_SCENE = {
  hr: ["team", "interview", "calendar"], office: ["chart", "calendar", "laptop", "phone"], finance: ["money", "chart"],
  marketing: ["media", "store", "chart"], manufacturing: ["factory", "truck"], travel: ["plane", "calendar"],
  dining: ["food", "media"], property: ["building"], tech: ["laptop", "phone"], health: ["health", "nature"],
  legal: ["contract", "mail"], media: ["media", "mail"], general: ["chart", "mail", "calendar"],
};

export function sceneOf(title, topicKey) {
  for (const [k, re] of RULES) if (re.test(title)) return k;
  const pool = TOPIC_SCENE[topicKey] || TOPIC_SCENE.general;
  return pool[hash(title) % pool.length];
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let a = seed || 1;
  return () => ((a = Math.imul(a ^ (a >>> 15), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)), (a >>> 0) / 4294967296);
}

// Nhân vật đơn giản: đầu tròn + thân bo tròn.
const Person = ({ x, y, s = 1, body, hair, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path d="M-17 40 Q-17 14 0 14 Q17 14 17 40 Z" fill={body} />
    <circle cx="0" cy="0" r="11" fill="#f6d5bd" />
    <path d="M-11 -1 Q-11 -13 0 -13 Q12 -13 11 -2 Q6 -7 -2 -6 Q-8 -5 -11 -1 Z" fill={hair} />
    <circle cx="4" cy="1" r="1.3" fill="#5b4a42" />
  </g>
);

function Scene({ k, p, r }) {
  const { c1, c2, c3, ink, warm, cool } = p;
  switch (k) {
    case "interview":
      return (
        <g>
          <Person x={112} y={86} s={1.15} body={c2} hair={ink} />
          <Person x={208} y={86} s={1.15} body={warm} hair="#7a5644" flip />
          <rect x="70" y="128" width="180" height="10" rx="5" fill={c3} />
          <rect x="84" y="138" width="8" height="30" rx="3" fill={c3} />
          <rect x="228" y="138" width="8" height="30" rx="3" fill={c3} />
          <rect x="140" y="114" width="40" height="15" rx="2" fill="#fff" />
          <rect x="146" y="118" width="22" height="2.5" rx="1" fill={c1} />
          <rect x="146" y="123" width="16" height="2.5" rx="1" fill={c1} />
        </g>
      );
    case "chart":
      return (
        <g>
          <rect x="82" y="34" width="156" height="104" rx="10" fill="#fff" />
          {[0, 1, 2, 3].map((i) => {
            const h = 20 + Math.round(r() * 14) + i * 12;
            return <rect key={i} x={104 + i * 30} y={124 - h} width="18" height={h} rx="4" fill={i === 3 ? c3 : c1} />;
          })}
          <path d="M100 96 L136 80 L162 88 L216 52" stroke={warm} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="216" cy="52" r="5" fill={warm} />
          <rect x="156" y="138" width="8" height="24" fill={c3} />
          <rect x="132" y="160" width="56" height="6" rx="3" fill={c3} />
        </g>
      );
    case "mail":
      return (
        <g>
          <rect x="112" y="40" width="96" height="76" rx="6" fill="#fff" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x="124" y={54 + i * 12} width={i === 3 ? 40 : 72} height="4" rx="2" fill={c1} />)}
          <path d="M92 86 H228 V156 H92 Z" fill={c2} />
          <path d="M92 86 L160 128 L228 86" fill={c1} />
          <path d="M92 156 L148 118 M228 156 L172 118" stroke={c3} strokeWidth="3" />
        </g>
      );
    case "factory":
      return (
        <g>
          <rect x="198" y="40" width="18" height="60" fill={c3} />
          <circle cx="214" cy="30" r="8" fill="#fff" opacity=".9" />
          <circle cx="228" cy="22" r="6" fill="#fff" opacity=".8" />
          <path d="M70 160 V96 L106 76 V96 L142 76 V96 L178 76 V96 L250 96 V160 Z" fill={c2} />
          {[0, 1, 2].map((i) => <rect key={i} x={86 + i * 40} y="112" width="22" height="16" rx="3" fill="#fff" />)}
          <rect x="206" y="120" width="26" height="40" rx="3" fill={c3} />
          <g transform="translate(246 68)">
            <circle r="15" fill={warm} />
            <circle r="6" fill="#fff" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x="-4" y="-21" width="8" height="8" rx="2" fill={warm} transform={`rotate(${a})`} />
            ))}
          </g>
        </g>
      );
    case "truck":
      return (
        <g>
          <rect x="70" y="76" width="118" height="66" rx="8" fill={c2} />
          <path d="M188 96 H226 L248 118 V142 H188 Z" fill={c3} />
          <rect x="196" y="102" width="26" height="16" rx="3" fill="#fff" />
          {[104, 214].map((x) => (
            <g key={x}>
              <circle cx={x} cy="146" r="13" fill={ink} />
              <circle cx={x} cy="146" r="5" fill="#fff" />
            </g>
          ))}
          <rect x="94" y="52" width="30" height="26" rx="3" fill={warm} />
          <rect x="128" y="58" width="24" height="20" rx="3" fill={c1} />
          <rect x="106" y="52" width="6" height="26" fill="#fff" opacity=".6" />
        </g>
      );
    case "plane":
      return (
        <g>
          <ellipse cx="96" cy="60" rx="26" ry="10" fill="#fff" />
          <ellipse cx="232" cy="120" rx="30" ry="11" fill="#fff" />
          <g transform="rotate(-14 160 92)">
            <rect x="92" y="82" width="140" height="22" rx="11" fill="#fff" />
            <path d="M150 86 L120 46 H136 L182 86 Z" fill={c2} />
            <path d="M150 100 L126 134 H140 L180 100 Z" fill={c2} />
            <path d="M98 86 L86 62 H98 L114 86 Z" fill={c3} />
            {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={176 + i * 10} cy="91" r="2.6" fill={c1} />)}
          </g>
          <rect x="198" y="134" width="34" height="28" rx="5" fill={warm} />
          <rect x="208" y="126" width="14" height="10" rx="3" fill="none" stroke={warm} strokeWidth="3" />
        </g>
      );
    case "food":
      return (
        <g>
          <ellipse cx="150" cy="142" rx="72" ry="12" fill={c1} />
          <path d="M100 136 Q100 82 150 82 Q200 82 200 136 Z" fill={c2} />
          <circle cx="150" cy="78" r="6" fill={c3} />
          <path d="M116 120 Q122 100 140 94" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" />
          <rect x="222" y="108" width="30" height="34" rx="6" fill="#fff" />
          <path d="M252 116 q12 0 12 10 q0 10 -12 10" stroke="#fff" strokeWidth="4" fill="none" />
          <path d="M230 98 q4 -8 0 -14 M240 98 q4 -8 0 -14" stroke={c3} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <rect x="70" y="96" width="5" height="48" rx="2.5" fill={c3} />
          <path d="M66 96 v14 q6 6 12 0 v-14" stroke={c3} strokeWidth="3" fill="none" />
        </g>
      );
    case "health":
      return (
        <g>
          <rect x="112" y="44" width="96" height="96" rx="24" fill="#fff" />
          <path d="M148 62 H172 V80 H190 V104 H172 V122 H148 V104 H130 V80 H148 Z" fill={warm} />
          <g transform="rotate(-30 234 126)">
            <rect x="214" y="116" width="44" height="20" rx="10" fill={c2} />
            <rect x="236" y="116" width="22" height="20" rx="10" fill="#fff" />
          </g>
          <path d="M84 104 c-10 -12 -26 0 -14 14 l14 14 l14 -14 c12 -14 -4 -26 -14 -14z" fill={c3} />
        </g>
      );
    case "money":
      return (
        <g>
          <rect x="88" y="58" width="120" height="76" rx="12" fill={c2} />
          <rect x="88" y="74" width="120" height="14" fill={c3} />
          <rect x="102" y="104" width="34" height="8" rx="4" fill="#fff" />
          <rect x="102" y="116" width="22" height="6" rx="3" fill="#fff" opacity=".7" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <ellipse cx="226" cy={146 - i * 10} rx="22" ry="7" fill={warm} />
              <ellipse cx="226" cy={143 - i * 10} rx="22" ry="7" fill="#fff" opacity=".5" />
            </g>
          ))}
          <circle cx="226" cy="104" r="15" fill={warm} />
          <text x="226" y="110" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">$</text>
        </g>
      );
    case "laptop":
      return (
        <g>
          <rect x="96" y="44" width="128" height="86" rx="8" fill={ink} />
          <rect x="104" y="52" width="112" height="70" rx="4" fill="#fff" />
          <rect x="112" y="60" width="44" height="28" rx="4" fill={c1} />
          <rect x="162" y="60" width="46" height="8" rx="3" fill={c2} />
          <rect x="162" y="72" width="34" height="6" rx="3" fill={c1} />
          <rect x="112" y="94" width="96" height="6" rx="3" fill={c1} />
          <rect x="112" y="104" width="60" height="6" rx="3" fill={c1} />
          <path d="M80 130 H240 L230 142 H90 Z" fill={c3} />
          <circle cx="244" cy="62" r="12" fill={warm} />
          <path d="M238 62 l4 4 l8 -8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case "contract":
      return (
        <g>
          <rect x="104" y="32" width="100" height="128" rx="8" fill="#fff" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="118" y={50 + i * 13} width={i % 2 ? 56 : 72} height="5" rx="2.5" fill={c1} />)}
          <path d="M118 132 q10 -12 18 0 t18 0" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="186" cy="132" r="14" fill={warm} />
          <circle cx="186" cy="132" r="7" fill="#fff" opacity=".6" />
          <g transform="rotate(35 230 100)">
            <rect x="224" y="56" width="12" height="78" rx="4" fill={c2} />
            <path d="M224 134 L230 148 L236 134 Z" fill={ink} />
          </g>
        </g>
      );
    case "building":
      return (
        <g>
          <rect x="84" y="70" width="54" height="92" rx="4" fill={c2} />
          <rect x="142" y="40" width="62" height="122" rx="4" fill={c3} />
          <rect x="208" y="92" width="40" height="70" rx="4" fill={c1} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={152 + (i % 2) * 24} y={54 + Math.floor(i / 2) * 26} width="16" height="14" rx="2" fill="#fff" opacity={r() > 0.3 ? 0.95 : 0.5} />
          ))}
          {[0, 1, 2, 3].map((i) => <rect key={i} x={94 + (i % 2) * 20} y={84 + Math.floor(i / 2) * 24} width="12" height="12" rx="2" fill="#fff" opacity=".85" />)}
          <rect x="220" y="134" width="16" height="28" rx="2" fill="#fff" />
        </g>
      );
    case "media":
      return (
        <g>
          <rect x="92" y="46" width="136" height="90" rx="10" fill={ink} />
          <rect x="102" y="56" width="116" height="70" rx="5" fill={c1} />
          <path d="M150 74 L178 91 L150 108 Z" fill="#fff" />
          {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={98 + i * 22} y="140" width="12" height="8" rx="2" fill={c3} />)}
          <path d="M246 54 l4 9 l10 1 l-7 7 l2 10 l-9 -5 l-9 5 l2 -10 l-7 -7 l10 -1 z" fill={warm} />
          <circle cx="74" cy="76" r="5" fill={warm} />
        </g>
      );
    case "nature":
      return (
        <g>
          <rect x="152" y="92" width="14" height="66" rx="4" fill={ink} opacity=".6" />
          <circle cx="159" cy="76" r="36" fill={c2} />
          <circle cx="134" cy="94" r="22" fill={c3} />
          <circle cx="186" cy="92" r="24" fill={c1} />
          <circle cx="244" cy="52" r="16" fill={warm} />
          <path d="M84 158 q10 -26 22 0 M98 158 q8 -18 16 0" fill={c3} />
        </g>
      );
    case "trophy":
      return (
        <g>
          <path d="M132 48 H188 V82 Q188 110 160 110 Q132 110 132 82 Z" fill={warm} />
          <path d="M132 58 H116 Q114 86 136 90 M188 58 H204 Q206 86 184 90" stroke={warm} strokeWidth="6" fill="none" />
          <rect x="152" y="110" width="16" height="20" fill={c3} />
          <rect x="134" y="130" width="52" height="16" rx="4" fill={c2} />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={70 + r() * 180} y={30 + r() * 110} width="6" height="10" rx="2" fill={[c1, c2, warm, cool][i % 4]} transform={`rotate(${r() * 90} ${70 + i * 18} 80)`} />
          ))}
        </g>
      );
    case "team":
      return (
        <g>
          <Person x={110} y={92} s={1.05} body={c2} hair="#7a5644" />
          <Person x={210} y={92} s={1.05} body={cool} hair={ink} flip />
          <Person x={160} y={80} s={1.3} body={warm} hair={ink} />
          <rect x="84" y="134" width="152" height="26" rx="13" fill="#fff" />
          {[0, 1, 2].map((i) => <circle key={i} cx={120 + i * 40} cy="147" r="7" fill={[c2, warm, cool][i]} />)}
          <path d="M240 46 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 z" fill={warm} />
        </g>
      );
    case "calendar":
      return (
        <g>
          <rect x="96" y="40" width="128" height="116" rx="14" fill="#fff" />
          <rect x="96" y="40" width="128" height="28" rx="14" fill={c3} />
          <rect x="96" y="56" width="128" height="12" fill={c3} />
          {[0, 1].map((i) => <rect key={i} x={124 + i * 64} y="32" width="8" height="18" rx="4" fill={ink} />)}
          {Array.from({ length: 12 }, (_, i) => {
            const on = i === Math.floor(r() * 12);
            return <rect key={i} x={110 + (i % 4) * 26} y={80 + Math.floor(i / 4) * 24} width="18" height="16" rx="4" fill={on ? warm : c1} />;
          })}
          <circle cx="236" cy="138" r="20" fill={c2} />
          <path d="M236 126 V138 L245 144" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case "store":
      return (
        <g>
          <rect x="90" y="70" width="140" height="90" rx="6" fill="#fff" />
          <path d="M84 50 H236 L230 76 H90 Z" fill={c3} />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${90 + i * 28} 76 q14 14 28 0`} fill={i % 2 ? c2 : "#fff"} />
          ))}
          <rect x="104" y="98" width="52" height="36" rx="4" fill={c1} />
          <rect x="172" y="98" width="40" height="62" rx="4" fill={c2} />
          <circle cx="204" cy="130" r="2.5" fill="#fff" />
          <g transform="translate(244 118)">
            <path d="M-14 0 H14 L10 30 H-10 Z" fill={warm} />
            <path d="M-7 0 q0 -12 7 -12 q7 0 7 12" stroke={warm} strokeWidth="3" fill="none" />
          </g>
        </g>
      );
    case "phone":
      return (
        <g>
          <rect x="132" y="34" width="62" height="118" rx="14" fill={ink} />
          <rect x="138" y="46" width="50" height="94" rx="6" fill="#fff" />
          <rect x="144" y="56" width="32" height="12" rx="6" fill={c1} />
          <rect x="152" y="74" width="30" height="12" rx="6" fill={c2} />
          <rect x="144" y="92" width="26" height="12" rx="6" fill={c1} />
          <rect x="88" y="60" width="38" height="26" rx="13" fill={warm} />
          <text x="107" y="79" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">?</text>
          <rect x="202" y="94" width="40" height="26" rx="13" fill={c2} />
          <path d="M214 107 l5 5 l9 -9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

const DECOR_KINDS = ["window", "plant", "lamp", "cloud", "frame", "dots", "none"];

// Bảng màu + nền + chi tiết góc của một bài, sinh từ tiêu đề: dùng chung cho ảnh tĩnh và sân khấu Two.js
// (thứ tự gọi r() giữ nguyên để ảnh cũ không đổi).
export function illustLook(title, hue = 220) {
  const r = rng(hash(title));
  const p = {
    bg: `hsl(${hue} 70% 95%)`,
    c1: `hsl(${hue} 60% 86%)`,
    c2: `hsl(${hue} 50% 74%)`,
    c3: `hsl(${hue} 38% 60%)`,
    ink: `hsl(${hue} 30% 32%)`,
    warm: `hsl(${(hue + 110 + Math.floor(r() * 90)) % 360} 70% 76%)`,
    cool: `hsl(${(hue + 40 + Math.floor(r() * 60)) % 360} 60% 82%)`,
  };
  const blobs = Array.from({ length: 3 }, () => ({ x: r() * 320, y: r() * 120, rr: 18 + r() * 30 }));
  const a = DECOR_KINDS[Math.floor(r() * DECOR_KINDS.length)],
    b0 = DECOR_KINDS[Math.floor(r() * DECOR_KINDS.length)];
  const decor = [
    [36, a],
    [286, b0 === a ? "dots" : b0],
  ].map(([x, kind]) => ({ x, kind, y: kind === "cloud" ? 30 + r() * 20 : 0 }));
  return { p, r, blobs, decor };
}

// Chi tiết phụ ở hai góc (cửa sổ, cây, đèn, mây…) chọn theo seed để các bài cùng cảnh vẫn khác nhau.
function Decor({ p, decor }) {
  const one = ({ x, kind, y }, i) => {
    switch (kind) {
      case "window":
        return (
          <g key={i}>
            <rect x={x - 18} y="26" width="36" height="44" rx="4" fill="#fff" opacity=".85" />
            <path d={`M${x} 26 V70 M${x - 18} 48 H${x + 18}`} stroke={p.c1} strokeWidth="3" />
          </g>
        );
      case "plant":
        return (
          <g key={i}>
            <path d={`M${x} 140 q-14 -20 -4 -36 q6 14 4 36 q4 -26 16 -32 q2 18 -16 32`} fill={p.c3} opacity=".85" />
            <path d={`M${x - 10} 138 H${x + 12} L${x + 8} 162 H${x - 6} Z`} fill={p.warm} />
          </g>
        );
      case "lamp":
        return (
          <g key={i}>
            <path d={`M${x} 0 V28`} stroke={p.c3} strokeWidth="2" />
            <path d={`M${x - 14} 42 Q${x} 18 ${x + 14} 42 Z`} fill={p.warm} />
          </g>
        );
      case "cloud":
        return <ellipse key={i} cx={x} cy={y} rx="22" ry="9" fill="#fff" opacity=".9" />;
      case "frame":
        return (
          <g key={i}>
            <rect x={x - 16} y="30" width="32" height="26" rx="3" fill="#fff" />
            <path d={`M${x - 11} 51 l8 -10 l6 6 l4 -4 l6 8 Z`} fill={p.c2} />
          </g>
        );
      case "dots":
        return (
          <g key={i} fill={p.c2}>
            {Array.from({ length: 9 }, (_, j) => (
              <circle key={j} cx={x - 12 + (j % 3) * 12} cy={36 + Math.floor(j / 3) * 12} r="2.2" />
            ))}
          </g>
        );
      default:
        return null;
    }
  };
  return <g>{decor.map(one)}</g>;
}

export function Illust({ title, topic, hue = 220, kind = "passage", className = "" }) {
  const k = sceneOf(title, topic);
  const { p, r, blobs, decor } = illustLook(title, hue);
  return (
    <svg className={`illu ${className}`} viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" role="img" aria-label={title}>
      <rect width="320" height="180" fill={p.bg} />
      {blobs.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.rr} fill={i === 1 ? p.cool : p.c1} opacity=".55" />
      ))}
      <rect y="160" width="320" height="20" fill={p.c1} opacity=".7" />
      <Decor p={p} decor={decor} />
      <Scene k={k} p={p} r={r} />
      {kind === "dialogue" && (
        <g>
          <rect x="18" y="18" width="46" height="26" rx="13" fill="#fff" />
          <path d="M30 42 l-4 10 l12 -8 z" fill="#fff" />
          <circle cx="32" cy="31" r="2.6" fill={p.c3} />
          <circle cx="41" cy="31" r="2.6" fill={p.c3} />
          <circle cx="50" cy="31" r="2.6" fill={p.c3} />
          <rect x="262" y="132" width="40" height="22" rx="11" fill={p.warm} />
        </g>
      )}
    </svg>
  );
}

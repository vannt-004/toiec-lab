// Icon Ngũ hành kiểu Flat/Soft UI: mỗi hành một hình SVG gradient + chuyển động CSS (element-icon.css).
// Quầng sáng và hạt bay là phần tử HTML riêng, chỉ đổi transform/opacity nên trình duyệt ghép bằng GPU.
import "./element-icon.css";

let uid = 0;
const lin = (id, from, to, dir = 'x1="0" y1="1" x2="0" y2="0"') =>
  `<linearGradient id="${id}" ${dir}><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const DIAG = 'x1="0" y1="0" x2="1" y2="1"';

const ART = {
  hoa: (id) => `<defs>
    <linearGradient id="${id}a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF9E22"/><stop offset=".5" stop-color="#FF671B"/><stop offset="1" stop-color="#EE3820"/></linearGradient>
    ${lin(id + "b", "#FFD44E", "#FF9B14")}
    <radialGradient id="${id}c" cx=".5" cy=".72" r=".62"><stop offset="0" stop-color="#FFFBE3"/><stop offset="1" stop-color="#FFE57A"/></radialGradient></defs>
    <path class="ei-out" fill="url(#${id}a)" d="M118 10C104 40 134 62 148 88C164 118 160 150 138 170C116 189 82 188 60 169C38 150 34 118 48 92C52 85 57 79 60 70C70 76 76 84 79 94C94 74 88 38 118 10Z"/>
    <path class="ei-mid" fill="url(#${id}b)" d="M109 74C102 96 124 106 133 124C142 142 138 160 124 171C110 182 88 182 75 171C61 160 58 142 66 127C70 120 73 116 75 109C82 113 86 119 88 126C98 112 94 90 109 74Z"/>
    <path class="ei-core" fill="url(#${id}c)" d="M102 120C100 134 120 142 120 158C120 170 111 178 100 178C89 178 80 170 80 158C80 142 96 138 102 120Z"/>`,

  thuy: (id) => `<defs>
    ${lin(id + "a", "#0077E6", "#00B4D8")}${lin(id + "b", "#0096D6", "#48CAE4")}${lin(id + "c", "#48CAE4", "#CAF0F8")}
    <clipPath id="${id}k"><path d="M100 18C112 44 155 82 155 125A55 55 0 0 1 45 125C45 82 88 44 100 18Z"/></clipPath></defs>
    <path fill="url(#${id}a)" d="M100 18C112 44 155 82 155 125A55 55 0 0 1 45 125C45 82 88 44 100 18Z"/>
    <g clip-path="url(#${id}k)">
      <path class="ei-w1" fill="url(#${id}b)" opacity=".85" d="M-24 116q28-16 56 0t56 0t56 0t56 0t56 0V190H-24Z"/>
      <path class="ei-w2" fill="url(#${id}c)" opacity=".9" d="M-24 140q28 14 56 0t56 0t56 0t56 0t56 0V190H-24Z"/>
    </g>
    <path d="M64 124C64 104 76 86 88 70" fill="none" stroke="#CAF0F8" stroke-width="8" stroke-linecap="round" opacity=".85"/>
    <circle cx="66" cy="140" r="4" fill="#CAF0F8" opacity=".85"/>`,

  moc: (id) => `<defs>
    ${lin(id + "a", "#2DC653", "#6EDE8A", 'x1="0" y1="1" x2="1" y2="0"')}${lin(id + "b", "#1B9A3E", "#35B85A", 'x1="1" y1="1" x2="0" y2="0"')}</defs>
    <path d="M97 180C94 158 104 142 101 112" fill="none" stroke="#1B9A3E" stroke-width="7" stroke-linecap="round"/>
    <path fill="url(#${id}b)" d="M99 146C66 150 38 130 33 96C32 88 37 84 45 85C79 88 102 110 99 146Z"/>
    <path d="M93 138C80 118 65 105 47 97M78 118C79 111 78 106 75 101M78 118C71 119 65 118 60 115" fill="none" stroke="#B7EFC5" stroke-width="2" stroke-linecap="round" opacity=".75"/>
    <path fill="url(#${id}a)" d="M101 116C93 72 118 36 164 30C173 29 177 33 176 42C172 88 144 118 101 116Z"/>
    <path fill="#B7EFC5" opacity=".5" d="M104 110C100 74 122 44 164 35C142 56 121 80 104 110Z"/>
    <path d="M106 109C118 82 137 60 161 45M118 87C117 79 118 73 121 67M133 68C132 61 134 56 138 51M118 87C126 88 133 87 140 84M133 68C140 69 147 68 153 65" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,

  kim: (id) => `<defs>
    ${lin(id + "a", "#FFFFFF", "#DCE4EE", DIAG)}${lin(id + "b", "#E2E8F0", "#A9B7C9", DIAG)}${lin(id + "c", "#CBD5E1", "#94A3B8", DIAG)}${lin(id + "d", "#94A3B8", "#71829A", DIAG)}
    ${lin(id + "e", "#FFFFFF", "#FEF08A", DIAG)}
    <linearGradient id="${id}s"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}k"><path d="M92 32.4Q100 22 108 32.4L152 89.6Q160 100 152 110.4L108 167.6Q100 178 92 167.6L48 110.4Q40 100 48 89.6Z"/></clipPath></defs>
    <g clip-path="url(#${id}k)">
      <path fill="url(#${id}a)" d="M100 20V62L70 100H38Z"/><path fill="url(#${id}b)" d="M100 20V62L130 100H162Z"/>
      <path fill="url(#${id}c)" d="M100 180V138L70 100H38Z"/><path fill="url(#${id}d)" d="M100 180V138L130 100H162Z"/>
      <path fill="url(#${id}e)" d="M100 62L130 100L100 138L70 100Z"/><path fill="#94A3B8" opacity=".22" d="M100 62L130 100L100 138Z"/>
      <path d="M100 20V62L130 100H162M100 62L70 100H38M70 100L100 138L130 100M100 138V180" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".9"/>
      <g class="ei-sheen"><rect x="78" y="-10" width="44" height="220" fill="url(#${id}s)" transform="rotate(24 100 100)"/></g>
    </g>
    <path d="M92 32.4Q100 22 108 32.4L152 89.6Q160 100 152 110.4L108 167.6Q100 178 92 167.6L48 110.4Q40 100 48 89.6Z" fill="none" stroke="#94A3B8" stroke-width="2"/>`,

  tho: (id) => `<defs>
    ${lin(id + "a", "#9C6644", "#C89B73")}${lin(id + "b", "#A97450", "#DDB892")}${lin(id + "c", "#E0AE5C", "#E9C46A")}${lin(id + "d", "#F4A261", "#FFE3A0")}
    <radialGradient id="${id}g"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".45" stop-color="#F9C66B" stop-opacity=".65"/><stop offset="1" stop-color="#F4A261" stop-opacity="0"/></radialGradient></defs>
    <path fill="url(#${id}a)" d="M42 174L87 44Q100 22 113 44L158 174Z"/>
    <path fill="url(#${id}c)" d="M87 44Q100 22 107 35Q98 66 104 96Q86 130 78 174H42Z"/>
    <path fill="url(#${id}b)" d="M17 158Q11 174 28 174H108Q104 128 74 95Q62 83 50 97Q30 122 17 158Z"/>
    <path fill="#E9C46A" opacity=".75" d="M17 158Q30 122 50 97Q58 88 66 90Q48 116 44 150Q42 166 28 174Q11 174 17 158Z"/>
    <path fill="url(#${id}b)" d="M183 158Q189 174 172 174H92Q96 122 128 87Q140 75 152 89Q172 118 183 158Z"/>
    <path fill="#E9C46A" opacity=".6" d="M128 87Q138 77 147 83Q122 112 118 174H92Q96 122 128 87Z"/>
    <circle class="ei-amber" cx="100" cy="136" r="46" fill="url(#${id}g)"/>
    <path fill="url(#${id}d)" stroke="#FFF1C9" stroke-width="3" stroke-linejoin="round" d="M100 106L118 126L113 152L100 166L87 152L82 126Z"/>
    <path fill="#fff" opacity=".45" d="M100 106L100 131L82 126Z"/><path fill="#E07B39" opacity=".35" d="M100 131L118 126L113 152L100 166Z"/>`,
};

// Hạt: [trái %, trên %, cỡ (% bề rộng), quãng bay lên, độ lượn, giây, trễ]
const BITS = {
  hoa: [[38, 40, 4, 34, 5, 2.8, 0], [62, 34, 3, 30, -5, 3.3, 0.7], [70, 48, 4.4, 40, 4, 3.6, 1.5], [30, 52, 3, 38, -4, 3.1, 2.1], [52, 22, 2.6, 20, 4, 2.6, 1.1]],
  thuy: [[42, 74, 6, 26, 3, 4, 0], [55, 78, 4.4, 34, -3, 4.8, 1.3], [62, 70, 5, 24, 2, 4.4, 2.4], [48, 66, 3.4, 26, -2, 3.8, 3.1]],
  moc: [[20, 48, 3.6, 34, 6, 5, 0], [82, 62, 3, 40, -6, 5.8, 1.6], [60, 74, 3.4, 46, 5, 5.4, 3], [36, 34, 2.8, 26, -4, 4.8, 3.9]],
  kim: [[50, 11, 15], [80, 50, 12], [50, 89, 11], [20, 50, 13]],
  tho: [[26, 44, 2.6, 28, 5, 6.5, 0], [74, 40, 2.2, 26, -5, 7.5, 1.9], [58, 52, 2.8, 40, 4, 7, 3.6], [40, 56, 2, 40, -4, 6.8, 5]],
};

export function elementIconMarkup(el) {
  const kind = ART[el] ? el : "kim";
  const bits = BITS[kind]
    .map(([x, y, s, up = 0, sway = 0, t = 3, d], i) => `<ei-bit style="left:${x}%;top:${y}%;--s:${s}cqw;--up:${-up}cqw;--sway:${sway}cqw;--t:${t}s;--d:${d ?? i * 0.75}s"></ei-bit>`)
    .join("");
  return `<ei-glow></ei-glow><svg class="ei-art" viewBox="0 0 200 200" focusable="false">${ART[kind](`ei${++uid}`)}</svg>${bits}`;
}

// Bản tĩnh, dùng làm ảnh nền CSS (icon cạnh tiêu đề trang).
export const elementIconSvg = (el) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><style>.ei-sheen{display:none}</style>${ART[el]("i")}</svg>`;

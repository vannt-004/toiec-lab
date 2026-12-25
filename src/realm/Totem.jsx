// Linh vật của hành ở đầu màn: icon hành đặt trên bệ (lò đá, bồn nước, khung gỗ, nền đá).
import React from "react";
import { ElementIcon } from "../ElementIcon.jsx";

const Stop = ({ id, from, to }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop stopColor={from} />
    <stop offset="1" stopColor={to} />
  </linearGradient>
);

const Brazier = () => (
  <svg className="totem-base" viewBox="0 0 120 56">
    <defs>
      <Stop id="tb-stone" from="#a9826b" to="#5d4336" />
      <Stop id="tb-ember" from="#ffd27a" to="#ef5a24" />
    </defs>
    <path fill="url(#tb-stone)" stroke="#4a332a" strokeWidth="2" strokeLinejoin="round" d="M5 5Q1 3 2 9L8 31Q15 47 34 52H86Q105 47 112 31L118 9Q119 3 115 5L99 14Q93 26 78 28H42Q27 26 21 14Z" />
    <path fill="none" stroke="#ff9a3d" strokeWidth="2.6" strokeLinecap="round" d="M22 15Q28 27 42 29H78Q92 27 98 15" />
    <path fill="none" stroke="#4a332a" strokeWidth="1.6" opacity=".55" d="M12 34L27 24M31 50L40 30M89 50L80 30M108 34L93 24" />
    <path fill="none" stroke="#d3ad93" strokeWidth="1.5" strokeLinecap="round" opacity=".7" d="M7 10L13 28M113 10L107 28" />
    <path fill="url(#tb-ember)" stroke="#ffe3a8" strokeWidth="1.6" strokeLinejoin="round" d="M60 31L69 41L60 51L51 41Z" />
  </svg>
);

const Basin = () => (
  <svg className="totem-base" viewBox="0 0 120 56">
    <defs>
      <Stop id="tb-slate" from="#8fb0c4" to="#3f647e" />
      <Stop id="tb-water" from="#e2f7ff" to="#4fb8e6" />
      <Stop id="tb-aqua" from="#c8f3ff" to="#1590d8" />
    </defs>
    <path fill="#345870" d="M10 36V41Q14 55 60 55T110 41V36Z" />
    <ellipse cx="60" cy="36" rx="50" ry="13" fill="url(#tb-slate)" stroke="#2f536b" strokeWidth="1.6" />
    <path fill="#476f8a" stroke="#2f536b" strokeWidth="1.4" d="M18 22V31Q24 43 60 43T102 31V22Z" />
    <ellipse cx="60" cy="21" rx="42" ry="11.5" fill="url(#tb-slate)" stroke="#2f536b" strokeWidth="1.6" />
    <ellipse cx="60" cy="20" rx="34" ry="7.6" fill="url(#tb-water)" />
    <path fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".85" d="M40 20Q60 26 80 20M50 17Q60 20 70 17" />
    <path fill="none" stroke="#bfe0f0" strokeWidth="1.3" strokeLinecap="round" opacity=".7" d="M20 26Q30 35 46 37M14 40Q24 48 42 50M100 26Q90 35 74 37" />
    <circle cx="60" cy="43" r="8" fill="url(#tb-aqua)" stroke="#dff6ff" strokeWidth="1.8" />
    <path fill="#fff" opacity=".85" d="M60 38Q64 43 63 45.500A3.2 3.2 0 0 1 57 45.500Q56 43 60 38Z" />
  </svg>
);

const SPLASH = "M0 -7Q5 -1 4 3A4.2 4.2 0 0 1 -4 3Q-5 -1 0 -7Z";
const Splash = () => (
  <svg className="totem-back" viewBox="0 0 120 120" fill="#7fd0f2" stroke="#3fa4d8" strokeWidth=".8">
    <path d={SPLASH} transform="translate(20 62) rotate(-24)" />
    <path d={SPLASH} transform="translate(100 60) rotate(24)" />
    <path d={SPLASH} transform="translate(12 84) scale(.7) rotate(-34)" />
    <path d={SPLASH} transform="translate(109 83) scale(.7) rotate(34)" />
    <path d={SPLASH} transform="translate(31 38) scale(.6) rotate(-14)" />
    <path d={SPLASH} transform="translate(91 36) scale(.6) rotate(14)" />
  </svg>
);

const LEAF = "M0 0C-9 -3 -12 -10 -9 -19C0 -17 4 -9 0 0Z";
const Crest = () => (
  <svg className="totem-back" viewBox="0 0 120 120">
    <defs>
      <Stop id="tb-wood" from="#c08a55" to="#7a4c28" />
      <Stop id="tb-moss" from="#f2fbe9" to="#bfe3b4" />
    </defs>
    <g fill="#4fae5f" stroke="#2f7f42" strokeWidth=".8">
      {[[24, 88, -62], [20, 68, -48], [22, 48, -30], [34, 102, -80]].map(([x, y, a]) => (
        <React.Fragment key={y}>
          <path d={LEAF} transform={`translate(${x} ${y}) rotate(${a})`} />
          <path d={LEAF} transform={`translate(${120 - x} ${y}) scale(-1 1) rotate(${a})`} />
        </React.Fragment>
      ))}
    </g>
    <path fill="url(#tb-wood)" stroke="#5f3a1c" strokeWidth="2" strokeLinejoin="round" d="M60 5L99 28V88L60 112L21 88V28Z" />
    <path fill="url(#tb-moss)" stroke="#6b4322" strokeWidth="1.6" strokeLinejoin="round" d="M60 17L89 34V82L60 100L31 82V34Z" />
    <path fill="none" stroke="#e9c290" strokeWidth="1.2" strokeLinejoin="round" opacity=".8" d="M25 86V30L60 9.500L95 30" />
    <path fill="none" stroke="#5f3a1c" strokeWidth="1" opacity=".5" d="M24 44H30M24 60H30M90 52H96M90 70H96M44 104L48 95M76 104L72 95" />
    <circle cx="60" cy="106" r="8" fill="#3fb765" stroke="#dff5dc" strokeWidth="1.8" />
    <path fill="#eafbe6" d="M56 110Q55 102 65 101Q65 110 56 110Z" />
  </svg>
);

const Rocks = () => (
  <svg className="totem-base" viewBox="0 0 120 56">
    <defs>
      <Stop id="tb-rock" from="#a97a55" to="#5f3f28" />
    </defs>
    <g fill="url(#tb-rock)" stroke="#4d3220" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M4 33L14 23L32 25L38 40L28 49L10 46Z" />
      <path d="M116 33L106 23L88 25L82 40L92 49L110 46Z" />
      <path d="M30 34L46 27H74L90 34L84 50L60 55L36 50Z" />
    </g>
    <path fill="#e6c199" opacity=".5" d="M14 23L32 25L24 31L8 31ZM106 23L88 25L96 31L112 31ZM46 27H74L88 34L60 38L32 34Z" />
    <path fill="none" stroke="#4d3220" strokeWidth="1.2" opacity=".5" d="M60 38V54M24 31L28 48M96 31L92 48" />
    <path fill="#ffc861" stroke="#fff0c4" strokeWidth="1" strokeLinejoin="round" d="M46 40L51 45L46 51L41 45ZM76 41L80 45L76 50L72 45Z" />
  </svg>
);

const BACK = { thuy: Splash, moc: Crest }, FRONT = { hoa: Brazier, thuy: Basin, tho: Rocks };

export function Totem({ el }) {
  const Back = BACK[el], Front = FRONT[el];
  return (
    <span className="realm-totem" data-totem={el} aria-hidden="true">
      {Back && <Back />}
      <ElementIcon element={el} />
      {Front && <Front />}
    </span>
  );
}

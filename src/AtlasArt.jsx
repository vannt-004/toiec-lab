import React from "react";
import { Droplets, Flame, Gem, Leaf, Mountain } from "lucide-react";
import { paperLayers, paperPanorama } from "./paper-art.js";
import "./paper-art.css";

const compass = [
  ["moc", Leaf, "#37765b"], ["hoa", Flame, "#b85740"],
  ["tho", Mountain, "#a07737"], ["kim", Gem, "#637581"], ["thuy", Droplets, "#347693"],
].map(([id, Icon, color], i) => {
  const angle = (i * 72 - 90) * Math.PI / 180;
  return { id, Icon, color, x: 86 * Math.cos(angle), y: 86 * Math.sin(angle) };
});

const needles = Array.from({ length: 60 }, (_, i) => (
  <path key={i} d={i % 5 === 0 ? "M0 -108v7" : "M0 -108v3"} transform={`rotate(${i * 6})`} />
));

function Compass({ preview }) {
  return <g transform="translate(488 133)">
    <circle r="113" fill="#fcf3d9" fillOpacity=".38" stroke="#af965b" strokeWidth=".8" />
    <circle r="98" fill="none" stroke="#a28a55" strokeDasharray="2 5" />
    <g className="atlas-dial" stroke="#728274" strokeWidth="1">{needles}</g>
    <polygon points={compass.map(p => p.x + "," + p.y).join(" ")} fill="#d8e7d9" fillOpacity=".38" stroke="#788e72" />
    <path d="M0 -86 50.55 69.58 -81.79 -26.58 81.79 -26.58 -50.55 69.58Z" fill="none" stroke="#a68e57" opacity=".62" />
    <circle r="38" fill="#f9f1d8" stroke="#ae985e" />
    <circle r="33" fill="#24594c" />
    <path d="M0-28 6-6 25 0 6 6 0 28-6 6-25 0-6-6Z" fill="#f5dd96" />
    <path d="m0-28 6 22-6 6zm25 28L6 6 0 0ZM0 28l-6-22 6-6ZM-25 0l19-6 6 6Z" fill="#bd9e59" />
    <circle r="3" fill="#fff4cd" />
    {compass.map(({ id, Icon, color, x, y }, i) =>
      <g key={id} transform={`translate(${x} ${y})`} className={preview === id ? "atlas-node is-lit" : "atlas-node"}>
        <circle className="atlas-node-halo" r="21" fill="none" stroke={color} style={{animationDelay: (i * -.9) + "s"}} />
        <circle r="15" fill={color} stroke="#fff5d9" strokeWidth="2" />
        <Icon x="-8" y="-8" width="16" height="16" color="#fff7df" strokeWidth="1.7" />
      </g>
    )}
  </g>;
}

// Tranh giấy cắt 3 lớp; data-pp bật chuyển động riêng của từng hành (paper-art.css).
const Layers = ({ l, el, className = "" }) => (
  <span className={"pp " + className} data-pp={el}>
    <img className="pp-back" src={l.back} alt="" />
    <img className="pp-mid" src={l.mid} alt="" />
    <img className="pp-front" src={l.front} alt="" />
  </span>
);

export function AtlasLandscape({ preview }) {
  return <div className="atlas-landscape" aria-hidden="true">
    <Layers l={paperPanorama()} el="atlas" className="atlas-pano" />
    <svg viewBox="0 0 720 300" preserveAspectRatio="xMaxYMid slice" focusable="false"><Compass preview={preview} /></svg>
  </div>;
}

export function ElementPrint({ element }) {
  return <Layers l={paperLayers(element)} el={element} className="atlas-vector" />;
}

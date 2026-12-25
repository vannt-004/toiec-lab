import { installElementArt } from "./element-art.js";
import { installElementFx } from "./element-fx.js";
import { installElementWave } from "./element-wave.js";
// Ngũ hành: mỗi khu vực học mang một hành, quyết định màu nhấn (--accent) của trang.
//  Kim  – tổng quan, thành tích   (bạc ánh kim)
//  Mộc  – từ vựng, sinh trưởng    (xanh lá)
//  Thủy – dịch, viết, tra từ      (xanh dương)
//  Hỏa  – luyện đề, thi thử       (đỏ cam)
//  Thổ  – ngữ pháp, nền tảng      (vàng đất)
export const ELEMENTS = {
  kim: { name: "Kim", color: "#8a96a8" },
  moc: { name: "Mộc", color: "#34c759" },
  thuy: { name: "Thủy", color: "#0a84ff" },
  hoa: { name: "Hỏa", color: "#ff5a36" },
  tho: { name: "Thổ", color: "#e0a526" },
};

const ROUTES = {
  "": "kim",
  mastery: "kim",
  vocab: "moc",
  topics: "moc",
  reading: "moc",
  schedule: "kim",
  flash: "moc",
  vquiz: "moc",
  p7: "moc",
  grammar: "tho",
  structures: "tho",
  phrases: "tho",
  patterns: "tho",
  practice: "hoa",
  translate: "thuy",
  writing: "thuy",
  listening: "thuy",
};

export const elementOf = (hash = location.hash) => ROUTES[(hash.replace(/^#\/?/, "").split(/[/?]/)[0]) || ""] || "kim";

export function installElement() {
  // Cảnh nền theo hành; trang Tổng quan (chung cho năm hành) có cảnh riêng.
  const apply = () => {
    const root = document.documentElement.dataset, el = elementOf();
    root.scene = /^#?\/?(\?|$)/.test(location.hash) ? "home" : el;
    root.el = el;
  };
  apply();
  addEventListener("hashchange", apply);
  installElementArt();
  installElementFx();
  installElementWave();
}

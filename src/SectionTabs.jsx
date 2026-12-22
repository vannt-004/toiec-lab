import React, { useEffect, useState } from "react";
import { Library, Shapes, Award, Layers, Target, ClipboardList, Languages, PenLine } from "lucide-react";

// Mỗi nhóm hiển thị như MỘT màn ở sidebar; các màn con chuyển qua thanh tab này.
const SECTIONS = [
  [
    ["/vocab", "Danh sách từ", Library],
    ["/topics", "Ôn theo chủ đề", Shapes],
    ["/mastery", "Thẻ thông thạo", Award],
  ],
  [
    ["/flash", "Thẻ ghi nhớ", Layers],
    ["/vquiz", "Kiểm tra từ", Target],
  ],
  [
    ["/practice", "Luyện đề", ClipboardList],
    ["/translate", "Luyện dịch", Languages],
    ["/writing", "Luyện viết", PenLine],
  ],
];

export function SectionTabs() {
  const [path, setPath] = useState(location.hash.split("?")[0]);
  useEffect(() => {
    const f = () => setPath(location.hash.split("?")[0]);
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  const tabs = SECTIONS.find((g) => g.some(([u]) => path === "#" + u));
  if (!tabs) return null;
  return (
    <nav className="sec-tabs" aria-label="Các màn trong mục">
      {tabs.map(([url, name, Icon]) => (
        <a key={url} href={"#" + url} className={path === "#" + url ? "on" : ""} aria-current={path === "#" + url ? "page" : undefined}>
          <Icon size={16} /> {name}
        </a>
      ))}
    </nav>
  );
}

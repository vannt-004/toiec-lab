import React from "react";
import { Title } from "./shared.jsx";
import { StudyLog } from "./StudyLog.jsx";
import "./schedule.css";

// Tổng quan: chỉ có biểu đồ thời gian học (StudyLog.jsx).
export function Home() {
  return (
    <div className="edtech">
      <div className="sch">
        <Title title="Tổng quan" />
        <StudyLog />
      </div>
    </div>
  );
}

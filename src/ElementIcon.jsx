import React, { useMemo } from "react";
import { elementIconMarkup } from "./element-icon.js";

// Icon Ngũ hành (kim | moc | thuy | hoa | tho); kích thước theo phần tử cha hoặc `size` (px).
export function ElementIcon({ element, size, className = "" }) {
  const html = useMemo(() => ({ __html: elementIconMarkup(element) }), [element]);
  return <span className={"ei " + className} data-ei={element} style={size && { width: size }} aria-hidden="true" dangerouslySetInnerHTML={html} />;
}

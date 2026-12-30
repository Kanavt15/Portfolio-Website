"use client";

import { useEffect, useRef } from "react";
import { stage } from "@/lib/stage";
import Letters from "./Letters";

/* A title that pulls out to the full width of the screen as its section arrives. */
export default function Stretch({ as: Tag = "h2", station, em, children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let last = -1;
    return stage.onFrame(() => {
      const away = Math.min(1, Math.abs(stage.s - station));
      const width = Math.round(150 - 100 * away * away * (3 - 2 * away));
      if (width !== last) ref.current?.style.setProperty("--w", (last = width));
    });
  }, [station]);
  return (
    <Tag ref={ref} className="stretch" style={{ "--em": em }} {...rest}>
      <Letters text={children} station={station} />
    </Tag>
  );
}

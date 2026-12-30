"use client";

import { useEffect, useRef, useState } from "react";
import { stations } from "@/lib/data";
import { stage } from "@/lib/stage";
import { turbo, turboGradient } from "@/lib/turbo";

const FROM = 0.015;
const TO = 1.02;
const at = (t) => ((t - FROM) / (TO - FROM)) * 100;
const stops = stations.filter((s) => s.label);
const isDark = (t) => {
  const [r, g, b] = turbo(t);
  return r * 0.3 + g * 0.59 + b * 0.11 < 120;
};

/* The key to the page's colours, and the way around it. */
export default function ColourBar() {
  const marker = useRef(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const offStation = stage.onStation(setCurrent);
    const offFrame = stage.onFrame(() => {
      marker.current.style.transform = `translateX(${(at(stage.t) / 100) * stage.vw}px)`;
      const tone = stage.lookAt(stage.vh - 45).fg;
      if (marker.current.dataset.tone !== tone) marker.current.dataset.tone = tone;
    });
    return () => {
      offStation();
      offFrame();
    };
  }, []);

  // Stops without a label of their own belong to the labelled one before them.
  const active = stations.slice(0, current + 1).findLast((s) => s.label)?.id;

  return (
    <nav className="bar" aria-label="Sections" style={{ background: turboGradient(FROM, TO) }}>
      {stops.map((s, i) => {
        const left = i ? (at(stops[i - 1].t) + at(s.t)) / 2 : 0;
        const right = i < stops.length - 1 ? (at(s.t) + at(stops[i + 1].t)) / 2 : 100;
        return (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="bar-stop"
            data-tone={isDark(s.t) ? "light" : "dark"}
            aria-current={active === s.id ? "true" : undefined}
            style={{ left: `${left}%`, width: `${right - left}%`, "--at": `${((at(s.t) - left) / (right - left)) * 100}%` }}
          >
            <span>{s.label}</span>
          </a>
        );
      })}
      <i ref={marker} className="bar-marker" aria-hidden="true" />
    </nav>
  );
}

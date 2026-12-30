"use client";

import { useEffect, useRef } from "react";
import { stations } from "@/lib/data";
import { looks, paint } from "@/lib/looks";
import { stage } from "@/lib/stage";

/* Big type that holds heat. Letters warm up near the pointer and cool back down, and a scan
   runs through them once when their section arrives. The text stays in one piece: the
   colours are a banded background showing through it, one band to a letter. */
export default function Letters({ text, station }) {
  const root = useRef(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = root.current;
    const { title, heat: ramp } = looks[stations[station].id];
    const cool = paint(title);
    const heat = Array.from(text, () => 0);
    const range = document.createRange();
    let spans = []; // each letter's left and right edge, from the left of the text
    let measured = 0;
    let scan = -0.3;
    let warm = false;

    const measure = (box) => {
      measured = box.width;
      spans = heat.map((_, i) => {
        range.setStart(el.firstChild, i);
        range.setEnd(el.firstChild, i + 1);
        const r = range.getBoundingClientRect();
        return [r.left - box.left, r.right - box.left];
      });
    };
    const band = (h, i) => {
      const hot = paint(ramp[0] + (ramp[1] - ramp[0]) * h);
      const k = Math.min(1, h * 2.2);
      const from = i ? (spans[i - 1][1] + spans[i][0]) / 2 : 0;
      const to = i < heat.length - 1 ? (spans[i][1] + spans[i + 1][0]) / 2 : measured;
      return `rgb(${cool.map((c, n) => Math.round(c + (hot[n] - c) * k)).join(" ")}) ${from.toFixed(1)}px ${to.toFixed(1)}px`;
    };

    return stage.onFrame((dt) => {
      const near = Math.abs(stage.s - station) < 0.45;
      if (!near) scan = -0.3;
      else if (scan < 1.4) scan += dt * 1.25;
      const { pointer } = stage;
      const scanning = near && scan < 1.4;
      if (!scanning && !warm && !(near && pointer.moved)) return;

      const box = el.getBoundingClientRect();
      const reach = box.height * 0.42;
      const over =
        pointer.moved && pointer.x > box.left - reach && pointer.x < box.right + reach && pointer.y > box.top - reach && pointer.y < box.bottom + reach;
      if (!scanning && !warm && !over) return;
      if (Math.abs(box.width - measured) > 0.5) measure(box);

      heat.forEach((h, i) => {
        let goal = scanning ? Math.exp(-(((scan - i / heat.length) / 0.13) ** 2)) : 0;
        if (over) {
          const x = box.left + (spans[i][0] + spans[i][1]) / 2;
          const d = Math.hypot(pointer.x - x, (pointer.y - (box.top + box.bottom) / 2) * 0.8) / reach;
          goal = Math.max(goal, Math.exp(-d * d));
        }
        heat[i] = h + (goal - h) * (1 - Math.exp(-dt * (goal > h ? 16 : 3)));
      });
      warm = heat.some((h) => h > 0.012);
      el.style.backgroundImage = warm ? `linear-gradient(90deg, ${heat.map(band).join(", ")})` : "";
      el.toggleAttribute("data-warm", warm);
    });
  }, [text, station]);

  return (
    <span ref={root} className="letters">
      {text}
    </span>
  );
}

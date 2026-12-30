"use client";

import { useEffect, useRef } from "react";
import { css, textOn } from "@/lib/looks";
import { stage } from "@/lib/stage";

const INTERACTIVE = "[data-detect], a[href], button, input, summary";

function describe(el) {
  if (el.dataset.detect) return el.dataset.detect;
  if (el.tagName === "INPUT") return el.type === "range" ? "slider" : "text field";
  if (el.tagName === "BUTTON") return "button";
  const href = el.getAttribute("href") ?? "";
  if (href.startsWith("#")) return "section";
  if (href.startsWith("mailto:")) return "email";
  if (href.startsWith("tel:")) return "phone";
  return "link";
}

/* An object detector's bounding box that follows the pointer and locks onto whatever is
   under it. The normal cursor stays visible; this only adds to it. */
export default function Detector() {
  const box = useRef(null);
  const tag = useRef(null);

  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = { left: -60, top: -60, width: 24, height: 24, on: 0 };
    let label = "";
    let look = null;
    const start = performance.now();

    const off = stage.onFrame((dt) => {
      const { pointer } = stage;
      let goal = null;
      let text = "";
      const hit = pointer.moved && pointer.target?.isConnected ? pointer.target.closest?.(INTERACTIVE) : null;
      if (hit) {
        const r = hit.getBoundingClientRect();
        const pad = r.height > 90 ? 0 : 5;
        goal = { left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 };
        text = describe(hit);
      } else {
        const head = stage.cloud?.headRect();
        const over =
          head && pointer.moved &&
          pointer.x > head.left && pointer.x < head.left + head.width && pointer.y > head.top && pointer.y < head.top + head.height;
        // Introduce itself on the head once the opening scan has finished.
        const opening = head && !pointer.moved && performance.now() - start > 1500;
        if (over || opening) {
          goal = head;
          text = "face";
        } else if (pointer.moved) goal = { left: pointer.x - 14, top: pointer.y - 14, width: 28, height: 28 };
      }

      const k = 1 - Math.exp(-dt * (text ? 16 : 22));
      now.on += ((goal ? 1 : 0) - now.on) * (1 - Math.exp(-dt * 10));
      if (goal) for (const key of ["left", "top", "width", "height"]) now[key] += (goal[key] - now[key]) * k;
      const el = box.current;
      el.style.opacity = now.on;
      el.style.transform = `translate(${now.left}px, ${now.top}px)`;
      el.style.width = `${now.width}px`;
      el.style.height = `${now.height}px`;
      // Drawn in the accent colour of whichever section it is over.
      const here = stage.lookAt(now.top + now.height / 2);
      if (here !== look) {
        look = here;
        el.style.setProperty("--box", css(here.accent));
        el.style.setProperty("--tag", css(textOn(here.accent)));
      }
      if (text !== label) {
        label = text;
        if (text) tag.current.textContent = text;
        el.toggleAttribute("data-locked", !!text);
      }
      el.toggleAttribute("data-below", now.top < 24);
    });
    return off;
  }, []);

  return (
    <div ref={box} className="detector" aria-hidden="true">
      <span ref={tag} />
    </div>
  );
}

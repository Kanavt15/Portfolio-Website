"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { stage } from "@/lib/stage";

/* A screenshot that opens into a full-size viewer. */
export default function Screens({ name, screens }) {
  const dialog = useRef(null);
  const thumb = useRef(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const go = (step) => setIndex((i) => (i + step + screens.length) % screens.length);

  // Grow the thumbnail into the viewer where the browser can animate between the two.
  function transition(update) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || calm) return update();
    document.startViewTransition(() => flushSync(update));
  }
  function show() {
    thumb.current.style.viewTransitionName = "screen";
    transition(() => {
      thumb.current.style.viewTransitionName = "";
      setOpen(true);
      dialog.current.showModal();
      stage.pause();
    });
  }
  function close() {
    transition(() => {
      dialog.current.close();
      setOpen(false);
      stage.resume();
    });
  }

  return (
    <>
    <h4 className="label">{screens.length} screens, tap to open</h4>
    <div className="screens" style={{ "--backs": screens.length - 1 }}>
      {screens.slice(1).map((_, i) => {
        const { src } = screens[(index + i + 1) % screens.length];
        return (
          <span key={i} className="screens-back" style={{ "--n": i + 1 }} aria-hidden="true">
            <Image src={src} alt="" width={1600} height={1000} sizes="(max-width: 900px) 92vw, 34vw" />
          </span>
        );
      })}
      <button ref={thumb} className="screens-thumb" onClick={show} data-detect={`${screens.length} screens`} aria-label={`See ${name} screens`}>
        <Image src={screens[index].src} alt="" width={1600} height={1000} sizes="(max-width: 900px) 92vw, 34vw" />
      </button>
      <dialog
        ref={dialog}
        className="viewer"
        aria-label={`${name} screens`}
        data-lenis-prevent=""
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => e.target === dialog.current && close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        {open && (
          <figure>
            <Image src={screens[index].src} alt={screens[index].alt} width={1600} height={1000} sizes="92vw" style={{ viewTransitionName: "screen" }} />
            <figcaption>
              <span aria-live="polite">{screens[index].alt}</span>
              <span className="viewer-actions">
                <button onClick={() => go(-1)}>Previous</button>
                <button onClick={() => go(1)}>Next</button>
                <button onClick={close}>Close</button>
              </span>
            </figcaption>
          </figure>
        )}
      </dialog>
    </div>
    </>
  );
}

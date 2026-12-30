"use client";

import { useEffect, useRef } from "react";
import { profile, stations } from "@/lib/data";
import { stage } from "@/lib/stage";

export default function Header() {
  const ref = useRef(null);

  // Step aside whenever a section's text is moving underneath.
  useEffect(
    () =>
      stage.onFrame(() => {
        const local = stage.y - stage.tops[stage.index];
        const section = document.getElementById(stations[stage.index].id);
        const pinned = section?.matches(".project, .job") ? section.offsetHeight - stage.vh : 0;
        const tone = stage.lookAt(28).fg;
        if (ref.current.dataset.tone !== tone) ref.current.dataset.tone = tone;
        // On phones each section has a tab of its own up here.
        ref.current.toggleAttribute("data-away", stage.tall ? stage.y > 30 : local < -30 || local > pinned + 30);
      }),
    [],
  );

  return (
    <header ref={ref} className="header">
      <a href="#home" className="header-name">
        {profile.name}
      </a>
      <nav aria-label="Quick links">
        <a href={profile.resume} target="_blank" rel="noreferrer">
          Résumé
        </a>
        <a href={profile.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { skillGroups, stations } from "@/lib/data";
import { css, skillTone, wear } from "@/lib/looks";
import { stage } from "@/lib/stage";
import { Tab, Window } from "./Section";

const groups = skillGroups.map((g, i) => ({ ...g, tone: skillTone(i), items: g.items.map((item) => ({ ...item, tone: skillTone(i) })) }));
const all = groups.flatMap((g) => g.items);
const STATION = stations.findIndex((s) => s.id === "skills");

export default function Skills() {
  const [current, setCurrent] = useState(all[0]);
  const held = useRef(false);

  useEffect(() => {
    if (stage.cloud) stage.cloud.skill = current;
    const off = stage.onFrame(() => {
      if (stage.cloud && stage.cloud.skill !== current) stage.cloud.skill = current;
    });
    return off;
  }, [current]);

  // Step through them until someone points at one.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (stage.index !== STATION || held.current) return;
      setCurrent((c) => all[(all.indexOf(c) + 1) % all.length]);
    }, 2200);
    return () => clearInterval(id);
  }, []);

  return (
    <section id="skills" className="skills" {...wear("skills")} aria-labelledby="skills-title">
      <Tab name="Skills" />
      <Window />
      <div className="sheet">
        <h2 id="skills-title">What I work with</h2>
        <div onPointerLeave={() => (held.current = false)}>
          {groups.map((group) => (
            <div className="skill-group" key={group.name} style={{ "--tone": css(group.tone) }}>
              <h3>{group.name}</h3>
              <ul>
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    data-detect={group.name.toLowerCase()}
                    data-on={current === item || undefined}
                    onPointerEnter={() => {
                      held.current = true;
                      setCurrent(item);
                    }}
                  >
                    {item.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

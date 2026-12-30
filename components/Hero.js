"use client";

import { useEffect, useState } from "react";
import { profile } from "@/lib/data";
import { wear } from "@/lib/looks";
import { stage } from "@/lib/stage";
import Letters from "./Letters";

const CONTROLS = ["Width", "Length", "Jaw", "Nose", "Eyes"];
const NEUTRAL = [0, 0, 0, 0, 0];

export default function Hero() {
  const [face, setFace] = useState(NEUTRAL);
  const [open, setOpen] = useState(false);

  // The name stretches with the head: same slider, same amount.
  useEffect(() => {
    if (stage.cloud) stage.cloud.faceTarget = face;
    else {
      const off = stage.onFrame(() => {
        if (!stage.cloud) return;
        stage.cloud.faceTarget = face;
        off();
      });
      return off;
    }
  }, [face]);

  const set = (i, value) => setFace((f) => f.map((v, k) => (k === i ? value : v)));
  const shuffle = () => setFace(NEUTRAL.map(() => Math.round((Math.random() * 2 - 1) * 100) / 100));
  const changed = face.some((v) => v !== 0);

  return (
    <section id="home" className="hero" {...wear("home")}>
      <h1 className="hero-name" style={{ "--stretch": face[0], "--tall": face[1] }}>
        <span className="line">
          <Letters text={profile.first} station={0} />
        </span>{" "}
        <span className="line">
          <Letters text={profile.last} station={0} />
        </span>
      </h1>

      <div className="hero-foot">
        <div className="hero-pitch">
          <p className="lead">I build AI and full-stack software that shows where its answers come from.</p>
          <p className="actions">
            <a className="button" href="#learncrew">
              See the work
            </a>
            <a className="button quiet" href={profile.resume} target="_blank" rel="noreferrer">
              Read my résumé
            </a>
          </p>
        </div>

        <div className="face" data-open={open || undefined}>
          <button className="face-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Done" : "Reshape the face"}
          </button>
          <fieldset>
            <legend>
              Go on, reshape it. It’s from <a href="#reface">ReFace</a>, my 3D face-building app.
            </legend>
            {CONTROLS.map((name, i) => (
              <label key={name}>
                <span>{name}</span>
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.01"
                  value={face[i]}
                  onChange={(e) => set(i, Number(e.target.value))}
                  style={{ "--v": `${(face[i] + 1) * 50}%` }}
                />
              </label>
            ))}
            <div className="face-actions">
              <button type="button" onClick={shuffle}>
                Surprise me
              </button>
              <button type="button" onClick={() => setFace(NEUTRAL)} disabled={!changed}>
                Reset
              </button>
            </div>
          </fieldset>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { stage, startStage } from "@/lib/stage";
import { Contours } from "./cloud/contours";
import ColourBar from "./ColourBar";
import Detector from "./Detector";
import Header from "./Header";

/* The fixed layer every section shares: contour field, point cloud, header, colour bar and detection box. */
export default function Stage() {
  const field = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    const stop = startStage();
    let stopField;
    try {
      const contours = new Contours(field.current);
      stopField = stage.onFrame((dt, time) => contours.frame(dt, time));
    } catch (error) {
      // The page colour behind it still changes with each section.
      console.warn("Contour field unavailable:", error);
      field.current.hidden = true;
    }
    let cloud;
    let unsubscribe;
    let cancelled = false;
    import("./cloud/cloud")
      .then(async ({ Cloud }) => {
        if (cancelled) return;
        cloud = new Cloud(canvas.current);
        await cloud.load();
        if (cancelled) return;
        stage.cloud = cloud;
        unsubscribe = stage.onFrame((dt, time) => cloud.frame(dt, time));
      })
      // Without WebGL the page still works: colour, type and screenshots carry it.
      .catch((error) => console.warn("Point cloud unavailable:", error));
    return () => {
      cancelled = true;
      unsubscribe?.();
      stopField?.();
      cloud?.dispose();
      stage.cloud = null;
      stop();
    };
  }, []);

  return (
    <>
      <canvas ref={field} className="field" aria-hidden="true" />
      <canvas ref={canvas} className="cloud" aria-hidden="true" />
      <Header />
      <ColourBar />
      <Detector />
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { stage, startStage } from "@/lib/stage";
import ColourBar from "./ColourBar";
import Detector from "./Detector";
import Header from "./Header";

/* The fixed layer every section shares: point cloud, header, colour bar and detection box. */
export default function Stage() {
  const canvas = useRef(null);

  useEffect(() => {
    const stop = startStage();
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
      cloud?.dispose();
      stage.cloud = null;
      stop();
    };
  }, []);

  return (
    <>
      <canvas ref={canvas} className="cloud" aria-hidden="true" />
      <Header />
      <ColourBar />
      <Detector />
    </>
  );
}

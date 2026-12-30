// Where the cloud stands at each stop and how it is painted. Shared by the points
// (cloud.js) and the contour bands behind them (contours.js).
import { stations } from "@/lib/data";
import { stage } from "@/lib/stage";

/* [wide, tall] pairs hold the landscape and portrait values.
   wide   x is in half-screens from the centre, y and scale in half-heights
   tall   the same, but y and scale are shares of the window the object stands in
   ramp   the stretch of the colormap the points use
   by     what picks the colour along it: [depth, left to right]; what's left goes to light
   tint   [ink in the shadows, white in the highlights]
   flag   colour of the parts that glow */
export const POSES = {
  head: { layer: "head", x: [0.345, 0.04], y: [-0.01, 0], scale: [0.55, 0.8], dot: 0.0165, look: true, depth: [-0.1, 1.2], ramp: [0.12, 0.86], by: [1, 0], tint: [0, 0] },
  headAside: { layer: "head", x: [0.7, 0.14], y: [-0.3, -0.4], scale: [0.87, 1], dot: 0.0165, yaw: -0.95, pitch: 0.05, depth: [-0.1, 1.15], ramp: [0.12, 0.86], by: [1, 0], tint: [0, 0] },
  headFront: { layer: "head", x: [0.12, 0], y: [-0.06, -0.36], scale: [0.6, 0.92], dot: 0.0165, look: true, yaw: 0.1, ramp: [0.0, 0.26], by: [0, 0], tint: [1, 0.85] },
  cap: { layer: "cap", x: [0.13, 0], y: [0.08, 0.1], scale: [0.55, 0.84], dot: 0.019, pitch: 0.42, spin: 0.22, yaw: 0.2, ramp: [0.98, 0.62], by: [0, 0], tint: [0.8, 0.28] },
  lotus: { layer: "lotus", x: [0.15, 0], y: [0.02, -0.04], scale: [0.56, 0.84], dot: 0.0185, pitch: 0.4, spin: 0.1, ramp: [0.93, 0.68], by: [0, 0], tint: [0.2, 0.9] },
  letters: { layer: "ink", x: [0.12, 0], y: [-0.02, 0], scale: [0.6, 0.92], dot: 0.02, sway: 0.5, ramp: [0.0, 0.12], by: [0, 0], tint: [1, 0] },
  lungs: { layer: "lungs", x: [0.13, 0], y: [-0.03, -0.02], scale: [0.66, 0.96], dot: 0.0185, sway: 0.55, scan: [0, 1, 0], ramp: [0.1, 0.34], by: [0.5, 0], tint: [0, 0.4], flag: 0.85 },
  convnet: { layer: "convnet", x: [0.45, 0], y: [-0.02, 0], scale: [0.5, 0.62], dot: 0.019, yaw: 0.62, pitch: 0.16, sway: 0.12, scan: [1, 0, 0], ramp: [0.0, 0.22], by: [0, 0], tint: [1, 0.5] },
  train: { layer: "train", x: [0.32, 0.06], y: [-0.06, -0.04], scale: [0.66, 0.92], dot: 0.019, yaw: -0.62, pitch: 0.12, drive: 2.2, ramp: [0.08, 0.36], by: [0, 0], tint: [1, 0.7] },
  logo: { layer: "ink", x: [0.62, 0], y: [0.0, 0], scale: [0.5, 0.86], dot: 0.02, sway: 0.4, ramp: [0.2, 0.4], by: [0, 0.8], tint: [0, 0.2] },
  trophy: { layer: "trophy", x: [0.52, 0], y: [-0.02, 0], scale: [0.68, 0.9], dot: 0.0195, spin: 0.3, pitch: 0.12, ramp: [0.9, 0.62], by: [0, 0], tint: [1, 0.9] },
  text: { layer: "ink", x: [0, 0], y: [0.34, 0], scale: [0.62, 0.84], dot: 0.02, sway: 0.16, ramp: [0.13, 0.9], by: [0, 1], tint: [0, 0] },
};

/** Centre in half-heights, and scale, of station i's shape. On phones the shape belongs to a
    window and scrolls with it; `at` is the station whose window it stands in. */
export function place(i, at = i) {
  const P = POSES[stations[i].shape];
  const { vw, vh } = stage;
  if (!stage.tall) return { P, x: P.x[0] * (vw / vh), y: P.y[0], scale: P.scale[0] * Math.min(1, vw / vh / 1.5) };
  const x = P.x[1] * (vw / vh);
  const { top, height } = stage.slots[at];
  const ceiling = 1 - ((top - stage.y) / vh) * 2;
  // The first screen's head hangs from the name, fitted to whatever gap there is (cloud.js).
  if (at === 0) return { P, x, y: ceiling - stage.fit * 1.56, scale: stage.fit };
  const room = Math.min(height, vw * 0.92) / vh;
  return { P, x, y: ceiling - height / vh + P.y[1] * room, scale: P.scale[1] * room };
}

// One frame loop for the whole page. It reads the scroll position, works out which two
// stations we are between, sets the page colour, and then calls every subscriber in order.
import Lenis from "lenis";
import { stations } from "./data";
import { turbo } from "./turbo";

// The stacked layout, for phones and anything held upright. Same query as globals.css.
const TALL = "(max-width: 900px), (max-aspect-ratio: 19/20)";

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);

export const stage = {
  ready: false,
  vw: 1,
  vh: 1,
  tall: false,
  gap: [0, 1], // the space between the name and the text on the first screen, in pixels
  s: 0, // position in stations: 3.5 = halfway from station 3 to station 4
  t: stations[0].t, // position on the colormap
  fg: "light",
  reduced: false,
  fine: false,
  pointer: { x: 0, y: 0, moved: false, target: null },
  cloud: null,
  y: 0,
  tops: [],
  frame: new Set(),
  change: new Set(),
  lenis: null,
  index: 0,

  onFrame(fn) {
    this.frame.add(fn);
    return () => this.frame.delete(fn);
  },
  onStation(fn) {
    this.change.add(fn);
    fn(this.index);
    return () => this.change.delete(fn);
  },
  goTo(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (this.lenis) this.lenis.scrollTo(el, { duration: 1.6, force: true });
    else el.scrollIntoView({ behavior: "auto" });
  },
  pause() {
    this.lenis?.stop();
  },
  resume() {
    this.lenis?.start();
  },
};

function measure() {
  stage.vw = document.documentElement.clientWidth;
  stage.vh = window.innerHeight;
  stage.tall = matchMedia(TALL).matches;
  const name = document.querySelector(".hero-name");
  const foot = document.querySelector(".hero-foot");
  if (name && foot) stage.gap = [name.offsetTop + name.offsetHeight, foot.offsetTop];
  stage.tops = stations.map(({ id }) => {
    const el = document.getElementById(id);
    return el ? el.getBoundingClientRect().top + window.scrollY : 0;
  });
}

function readScroll() {
  stage.y = window.scrollY;
  const line = stage.y + stage.vh;
  let s = 0;
  for (let i = 1; i < stage.tops.length; i++) {
    // Changes while the next section climbs from the bottom edge to about a sixth from the top.
    const p = clamp01((line - stage.tops[i]) / (stage.vh * 0.84));
    if (p <= 0) break;
    s = i - 1 + smooth(p);
  }
  stage.s = s;
  const i = Math.min(Math.floor(s), stations.length - 1);
  const next = stations[Math.min(i + 1, stations.length - 1)];
  const f = s - i;
  stage.t = stations[i].t + (next.t - stations[i].t) * f;
  stage.fg = f > 0.5 ? next.fg : stations[i].fg;
  return Math.round(s);
}

export function startStage() {
  const root = document.documentElement;
  stage.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  stage.fine = matchMedia("(pointer: fine)").matches;
  if (!stage.reduced) stage.lenis = new Lenis({ lerp: 0.11, anchors: true });

  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  const foot = document.querySelector(".hero-foot");
  if (foot) observer.observe(foot);
  window.addEventListener("resize", measure);

  const move = (e) => {
    stage.pointer.x = e.clientX;
    stage.pointer.y = e.clientY;
    stage.pointer.moved = e.pointerType !== "touch";
    stage.pointer.target = e.target;
  };
  const leave = () => (stage.pointer.moved = false);
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);

  let id;
  let colour = "";
  let fg = "";
  let last = performance.now();
  const loop = (now) => {
    id = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stage.lenis?.raf(now);
    const index = readScroll();
    const next = turbo(stage.t).join(" ");
    if (next !== colour) root.style.setProperty("--field", `rgb(${(colour = next)})`);
    if (stage.fg !== fg) root.dataset.fg = fg = stage.fg;
    if (index !== stage.index) {
      stage.index = index;
      stage.change.forEach((fn) => fn(index));
    }
    stage.frame.forEach((fn) => fn(dt, now / 1000));
  };
  id = requestAnimationFrame(loop);
  root.dataset.live = "";
  stage.ready = true;

  return () => {
    cancelAnimationFrame(id);
    observer.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    stage.lenis?.destroy();
    stage.lenis = null;
    delete root.dataset.live;
  };
}

// One frame loop for the whole page. It reads the scroll position, works out which two
// stations we are between, sets the page colour, and then calls every subscriber in order.
import Lenis from "lenis";
import { stations } from "./data";
import { css, looks } from "./looks";

// The stacked layout, for phones and anything held upright. Same query as globals.css.
const TALL = "(max-width: 900px), (max-aspect-ratio: 19/20)";

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => v * v * (3 - 2 * v);

export const stage = {
  ready: false,
  vw: 1,
  vh: 1,
  tall: false,
  slots: [], // on phones, the window each station's object is seen through: { top, height } on the page
  seam: 0, // on phones, the height of the stripes between two sections
  s: 0, // position in stations: 3.5 = halfway from station 3 to station 4
  t: stations[0].t, // position on the colormap
  at: 0, // the station at the top of the screen
  edge: Infinity, // how far down the next one starts, in pixels
  fit: 0.33, // size of the first screen's head on phones
  pulse: { x: 0, y: 0, radius: 9, strength: 0 }, // the ring a click sends out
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
  /** The look of whichever section is showing at a height on the screen. */
  lookAt(y) {
    return looks[stations[y < this.edge ? this.at : this.at + 1].id];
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
  const topOf = (el) => (el ? el.getBoundingClientRect().top + window.scrollY : 0);
  const sections = stations.map(({ id }) => document.getElementById(id));
  stage.tops = sections.map(topOf);
  if (!stage.tall) return;
  stage.slots = sections.map((section) => {
    const el = section?.querySelector("[data-window]");
    return { top: topOf(el), height: el?.offsetHeight ?? 0 };
  });
  // The first screen's object stands between the name and the text.
  const name = document.querySelector(".hero-name");
  const foot = document.querySelector(".hero-foot");
  if (name && foot) {
    const top = name.offsetTop + name.offsetHeight;
    stage.slots[0] = { top, height: foot.offsetTop - top };
  }
  stage.seam = parseFloat(getComputedStyle(document.querySelector(".project")).paddingBottom);
}

function readScroll() {
  stage.y = window.scrollY;
  const line = stage.y + stage.vh;
  let s = 0;
  for (let i = 1; i < stage.tops.length; i++) {
    // Changes while the next section climbs from the bottom edge to about a sixth from the top.
    // On phones, while its window comes into view.
    const p = stage.tall
      ? clamp01((line - stage.slots[i].top) / (stage.vh * 0.6))
      : clamp01((line - stage.tops[i]) / (stage.vh * 0.84));
    if (p <= 0) break;
    s = i - 1 + smooth(p);
  }
  stage.s = s;
  const i = Math.min(Math.floor(s), stations.length - 1);
  const next = stations[Math.min(i + 1, stations.length - 1)];
  stage.t = stations[i].t + (next.t - stations[i].t) * (s - i);
  stage.at = Math.max(0, stage.tops.findLastIndex((top) => top <= stage.y + 1));
  stage.edge = stage.at < stations.length - 1 ? stage.tops[stage.at + 1] - stage.y : Infinity;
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
  const press = (e) => {
    if (stage.reduced || !e.detail) return; // `detail` is 0 when a key pressed the button
    Object.assign(stage.pulse, { x: (e.clientX / stage.vw) * 2 - 1, y: 1 - (e.clientY / stage.vh) * 2, radius: 0, strength: 1 });
  };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("click", press);
  document.documentElement.addEventListener("pointerleave", leave);

  let id;
  let last = performance.now();
  const loop = (now) => {
    id = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stage.lenis?.raf(now);
    const index = readScroll();
    const { pulse } = stage;
    pulse.radius += dt * 2.3;
    pulse.strength = Math.max(0, pulse.strength - dt * 0.75);
    if (index !== stage.index) {
      stage.index = index;
      root.style.setProperty("--field", css(looks[stations[index].id].page));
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
    window.removeEventListener("click", press);
    document.documentElement.removeEventListener("pointerleave", leave);
    stage.lenis?.destroy();
    stage.lenis = null;
    delete root.dataset.live;
  };
}

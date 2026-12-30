import * as THREE from "three";
import { stations } from "@/lib/data";
import { stage } from "@/lib/stage";
import * as shapes from "./shapes";
import { fragmentShader, vertexShader } from "./shader";
import { drawLogo, drawWords } from "./ink";

const LAYERS = ["head", "cap", "lotus", "lungs", "convnet", "train", "trophy", "ink"];
const INK = LAYERS.indexOf("ink");
const CAMERA = 4.2;

// The letter "a", or close to it, in the scripts Udyam Saathi reads.
const LETTERS = ["A", "अ", "అ", "অ", "ଅ", "म"];

/* How each stop holds the cloud. x is in half-screens from the centre, y and scale in
   half-heights. [wide, tall] pairs hold the landscape and portrait values. */
const POSES = {
  head: { layer: "head", x: [0.35, 0.04], y: [-0.05, -0.02], scale: [0.57, 0.33], dot: 0.0165, turbo: 1, look: true, depth: [-0.1, 1.2] },
  headAside: { layer: "head", x: [0.6, 0.2], y: [-0.28, 0.3], scale: [0.95, 0.42], dot: 0.0165, turbo: 1, yaw: -0.95, pitch: 0.05, depth: [-0.1, 1.15] },
  headFront: { layer: "head", x: [0.12, 0], y: [-0.06, 0.12], scale: [0.6, 0.31], dot: 0.0165, look: true, yaw: 0.1 },
  cap: { layer: "cap", x: [0.13, 0], y: [0.08, 0.14], scale: [0.55, 0.3], dot: 0.019, pitch: 0.42, spin: 0.22, yaw: 0.2 },
  lotus: { layer: "lotus", x: [0.15, 0], y: [0.02, 0.1], scale: [0.56, 0.3], dot: 0.0185, pitch: 0.4, spin: 0.1 },
  letters: { layer: "ink", x: [0.12, 0], y: [-0.02, 0.14], scale: [0.6, 0.34], dot: 0.02, sway: 0.5 },
  lungs: { layer: "lungs", x: [0.13, 0], y: [-0.03, 0.14], scale: [0.66, 0.36], dot: 0.0185, sway: 0.55, scan: [0, 1, 0] },
  convnet: { layer: "convnet", x: [0.45, 0], y: [-0.02, 0.36], scale: [0.5, 0.22], dot: 0.019, yaw: 0.62, pitch: 0.16, sway: 0.12, scan: [1, 0, 0] },
  train: { layer: "train", x: [0.32, 0.06], y: [-0.06, 0.36], scale: [0.66, 0.36], dot: 0.019, yaw: -0.62, pitch: 0.12, drive: 2.2 },
  logo: { layer: "ink", x: [0.62, 0.5], y: [0.0, 0.62], scale: [0.5, 0.18], dot: 0.02, sway: 0.4 },
  trophy: { layer: "trophy", x: [0.52, 0], y: [-0.02, 0.38], scale: [0.68, 0.36], dot: 0.0195, spin: 0.3, pitch: 0.12 },
  text: { layer: "ink", x: [0, 0], y: [0.34, 0.42], scale: [0.62, 0.3], dot: 0.02, sway: 0.16 },
};

const lerp = (a, b, k) => a + (b - a) * k;

export class Cloud {
  constructor(canvas) {
    this.canvas = canvas;
    this.phone = Math.min(innerWidth, innerHeight) < 600;
    this.cols = 192;
    this.rows = this.phone ? 80 : 144;
    this.count = this.cols * this.rows;
    this.s = stage.s;
    this.intro = stage.reduced ? 1 : 0;
    this.look = { x: 0, y: 0 };
    this.poke = { x: 0, y: 0, z: 0 };
    this.face = [0, 0, 0, 0, 0];
    this.faceTarget = [0, 0, 0, 0, 0];
    this.built = new Set();
    this.words = "Say hello";
    this.skill = null;
    this.fit = 0.33;
    this.inkKey = "";
    this.matrixA = new THREE.Matrix4();
    this.matrixB = new THREE.Matrix4();

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(0, 0);
    this.camera = new THREE.PerspectiveCamera((Math.atan(1 / CAMERA) * 360) / Math.PI, 1, 0.1, 20);
    this.camera.position.z = CAMERA;
    this.scene = new THREE.Scene();

    const texture = () => {
      const t = new THREE.DataArrayTexture(new Float32Array(this.count * 4 * LAYERS.length), this.cols, this.rows, LAYERS.length);
      t.format = THREE.RGBAFormat;
      t.type = THREE.FloatType;
      t.minFilter = t.magFilter = THREE.NearestFilter;
      return t;
    };
    this.pos = texture();
    this.nor = texture();

    const random = new Float32Array(this.count * 3).map(() => Math.random());
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(random, 3));
    this.uniforms = {
      uPos: { value: this.pos },
      uNor: { value: this.nor },
      uCols: { value: this.cols },
      uLayerA: { value: 0 },
      uLayerB: { value: 0 },
      uMix: { value: 0 },
      uModelA: { value: this.matrixA },
      uModelB: { value: this.matrixB },
      uScanA: { value: new THREE.Vector4(0, 0, 0, 9) },
      uScanB: { value: new THREE.Vector4(0, 0, 0, 9) },
      uDot: { value: new THREE.Vector2() },
      uTurbo: { value: new THREE.Vector2() },
      uDepth: { value: new THREE.Vector4() },
      uFace: { value: this.face },
      uPixels: { value: 1 },
      uCamera: { value: CAMERA },
      uAspect: { value: 1 },
      uTime: { value: 0 },
      uIntro: { value: this.intro },
      uPoke: { value: new THREE.Vector3() },
      uInk: { value: new THREE.Vector3(28 / 255, 11 / 255, 36 / 255) },
    };
    this.material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader,
      fragmentShader,
      uniforms: this.uniforms,
      transparent: true,
      premultipliedAlpha: true,
    });
    const points = new THREE.Points(geometry, this.material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.dot = this.phone ? 1.3 : 1;
  }

  async load() {
    this.store(0, await shapes.head(this.count));
    // Build the rest while the page is idle; anything needed sooner is built on demand.
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 60));
    const next = () => {
      const layer = LAYERS.findIndex((name, i) => i !== INK && !this.built.has(i));
      if (layer < 0 || this.gone) return;
      this.ensure(layer);
      idle(next);
    };
    if (stage.index > 0) next();
    else setTimeout(() => idle(next), 1200);
  }

  ensure(layer) {
    if (layer !== INK && !this.built.has(layer)) this.store(layer, shapes[LAYERS[layer]](this.count));
  }

  store(layer, { pos, nor }) {
    this.built.add(layer);
    const offset = layer * this.count * 4;
    this.pos.image.data.set(pos, offset);
    this.nor.image.data.set(nor, offset);
    this.touch(layer);
  }

  touch(layer) {
    for (const t of [this.pos, this.nor]) {
      if (this.uploaded) t.addLayerUpdate(layer);
      t.needsUpdate = true;
    }
  }

  /* ---- the ink layer: letters, logos and words ---- */
  setInk(key, draw, options) {
    if (this.inkKey === key) return;
    this.inkKey = key;
    Promise.resolve(draw()).then((canvas) => {
      if (this.gone || this.inkKey !== key || !canvas) return;
      const shape = shapes.fromCanvas(canvas, this.count, options);
      if (!shape) return;
      if (this.inkFresh || stage.reduced) {
        this.inkFresh = false;
        this.inkTarget = null;
        this.store(INK, shape);
      } else this.inkTarget = shape;
    });
  }

  flowInk(dt) {
    if (!this.inkTarget) return;
    const offset = INK * this.count * 4;
    const k = 1 - Math.exp(-dt * 7);
    let moving = 0;
    for (const [texture, target] of [[this.pos, this.inkTarget.pos], [this.nor, this.inkTarget.nor]]) {
      const data = texture.image.data;
      for (let i = 0; i < target.length; i++) {
        const d = target[i] - data[offset + i];
        data[offset + i] += d * k;
        if (i % 64 === 0) moving = Math.max(moving, Math.abs(d));
      }
    }
    this.touch(INK);
    if (moving < 0.002) this.inkTarget = null;
  }

  updateInk(shape, time) {
    // Arriving at a new section swaps the ink at once; changes within one flow across.
    if (shape !== this.inkShape) this.inkFresh = true;
    this.inkShape = shape;
    if (shape === "letters") {
      const i = stage.reduced ? 1 : Math.floor(time / 2.2) % LETTERS.length;
      this.setInk(`letter:${LETTERS[i]}`, () => drawWords(LETTERS[i], { indic: true }), { height: 1.9, maxWidth: 2.2, depth: 0.2 });
    } else if (shape === "logo" && this.skill) {
      const { name, icon, short } = this.skill;
      this.setInk(`skill:${name}`, () => (icon ? drawLogo(icon) : drawWords(short ?? name)), { height: 1.6, maxWidth: 2, depth: 0.14 });
    } else if (shape === "text") {
      const aspect = stage.vw / stage.vh;
      const words = this.words.trim() || "Say hello";
      const maxWidth = (aspect * 1.8) / POSES.text.scale[Number(stage.tall)];
      this.setInk(`text:${words}:${aspect.toFixed(1)}`, () => drawWords(words, { aspect: maxWidth / 1.5 }), { height: 1.5, maxWidth, depth: 0.12 });
    }
  }

  /* ---- frame ---- */
  pose(i, matrix, time) {
    const { shape } = stations[i];
    const P = POSES[shape];
    const aspect = stage.vw / stage.vh;
    const tall = Number(stage.tall);
    const t = stage.reduced ? 0 : time;
    let x = P.x[tall] * aspect;
    let y = P.y[tall];
    if (tall && shape === "head") {
      // Stand the head in the gap between the name and the text, whatever the screen.
      const [top, bottom] = stage.gap.map((px) => 1 - (px / stage.vh) * 2);
      this.fit = lerp(this.fit, Math.min(0.38, Math.max(0.12, (top - bottom) / 2.5)), 0.12);
      y = top - this.fit * 1.56;
    }
    const scale = this.scaleOf(P);
    let yaw = (P.yaw ?? 0) + (P.spin ?? 0) * t + (P.sway ?? 0) * Math.sin(t * 0.55);
    let pitch = P.pitch ?? 0;
    if (P.look) {
      yaw += this.look.x * 0.75;
      pitch += this.look.y * 0.4;
    }
    if (P.drive) x += (i - this.s) * P.drive;
    // On phones the text runs past one screen, so the cloud scrolls away with its section.
    if (tall) y += Math.max(0, stage.y - stage.tops[i]) / (stage.vh / 2);
    matrix.compose(
      new THREE.Vector3(x, y, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "XYZ")),
      new THREE.Vector3(scale, scale, scale),
    );
    // The head's own origin sits between the eyes; shift it to the middle of the skull.
    if (P.layer === "head") matrix.multiply(new THREE.Matrix4().makeTranslation(0, 0.12, -0.12));
    return P;
  }

  frame(dt, time) {
    const { vw, vh, pointer, reduced } = stage;
    if (!this.built.has(0)) return;
    this.resize(vw, vh);
    const ease = (rate) => 1 - Math.exp(-dt * rate);

    this.s = reduced ? Math.round(stage.s) : lerp(this.s, stage.s, ease(9));
    if (Math.abs(this.s - stage.s) < 0.0005) this.s = stage.s;
    const a = Math.min(stations.length - 1, Math.max(0, Math.floor(this.s)));
    const b = Math.min(stations.length - 1, a + 1);
    const mix = this.s - a;

    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 1.7);
    const active = pointer.moved && !reduced;
    this.look.x = lerp(this.look.x, active ? (pointer.x / vw) * 2 - 1 - 0.4 : 0, ease(4));
    this.look.y = lerp(this.look.y, active ? (pointer.y / vh) * 2 - 1 : 0, ease(4));

    const px = (pointer.x / vw) * 2 - 1;
    const py = 1 - (pointer.y / vh) * 2;
    const speed = active ? Math.min(1, Math.hypot(px - this.poke.x, py - this.poke.y) * 9) : 0;
    this.poke.x = lerp(this.poke.x, px, ease(14));
    this.poke.y = lerp(this.poke.y, py, ease(14));
    this.poke.z = lerp(this.poke.z, speed, ease(speed > this.poke.z ? 12 : 2.4));
    for (let i = 0; i < 5; i++) this.face[i] = lerp(this.face[i], this.faceTarget[i], reduced ? 1 : ease(9));

    const u = this.uniforms;
    const A = this.pose(a, this.matrixA, time);
    const B = this.pose(b, this.matrixB, time);
    if (A.layer === "ink") this.updateInk(stations[a].shape, time);
    else if (B.layer === "ink" && mix > 0) this.updateInk(stations[b].shape, time);
    this.flowInk(dt);

    const layerA = LAYERS.indexOf(A.layer);
    const layerB = mix > 0 ? LAYERS.indexOf(B.layer) : layerA;
    this.ensure(layerA);
    this.ensure(layerB);
    u.uLayerA.value = layerA;
    u.uLayerB.value = layerB;
    u.uMix.value = mix;
    u.uDot.value.set(this.size(A), this.size(B));
    u.uTurbo.value.set(A.turbo ?? 0, B.turbo ?? 0);
    u.uDepth.value.set(...this.depth(A), ...this.depth(B));
    const sweep = reduced ? 9 : ((time * 0.42) % 1.5) * 2.9 - 1.9;
    u.uScanA.value.set(...(A.scan ?? [0, 0, 0]), A.scan ? sweep * (A.scan[1] ? -0.62 : 1) : 9);
    u.uScanB.value.set(...(B.scan ?? [0, 0, 0]), B.scan ? sweep * (B.scan[1] ? -0.62 : 1) : 9);
    u.uTime.value = reduced ? 0 : time;
    u.uIntro.value = this.intro;
    u.uPoke.value.set(this.poke.x, this.poke.y, this.poke.z);

    this.renderer.render(this.scene, this.camera);
    this.uploaded = true;
  }

  // The scale a pose is actually drawn at; the first screen's head is fitted on phones.
  scaleOf(P) {
    if (!stage.tall) return P.scale[0] * Math.min(1, stage.vw / stage.vh / 1.5);
    return P === POSES.head ? this.fit : P.scale[1];
  }

  // How far back and forward depth colour runs, following the size of the shape.
  depth(P) {
    const [far, near] = P.depth ?? [-0.6, 1.2];
    return [far * this.scaleOf(P), near * this.scaleOf(P)];
  }

  // Dots scale with the shape so spacing looks the same, down to a size that stays visible.
  size(P) {
    return P.dot * Math.max(0.24, this.scaleOf(P)) * this.dot * (P === POSES.text ? 1.15 : 1);
  }

  resize(vw, vh) {
    const ratio = Math.min(devicePixelRatio, 2);
    const key = `${vw}x${vh}@${ratio}`;
    if (key === this.sizeKey) return;
    this.sizeKey = key;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(vw, vh, false);
    this.camera.aspect = vw / vh;
    this.camera.updateProjectionMatrix();
    this.uniforms.uPixels.value = (vh / 2) * ratio;
    this.uniforms.uAspect.value = vw / vh;
  }

  // Where the head is on screen, for the detection box. Null when it isn't showing.
  headRect() {
    if (this.s > 0.25 || !this.built.has(0)) return null;
    const v = new THREE.Vector3();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const wide = 0.9 * (1 + this.face[0] * 0.38);
    const top = 1.39 + this.face[1] * 0.64;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? wide : -wide, i & 2 ? top : -0.84, i & 4 ? 0.7 : -0.5).applyMatrix4(this.matrixA).project(this.camera);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    return {
      left: ((x0 + 1) / 2) * stage.vw,
      top: ((1 - y1) / 2) * stage.vh,
      width: ((x1 - x0) / 2) * stage.vw,
      height: ((y1 - y0) / 2) * stage.vh,
    };
  }

  dispose() {
    this.gone = true;
    this.pos.dispose();
    this.nor.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}

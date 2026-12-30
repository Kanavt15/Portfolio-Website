// Everything the point cloud can become. Each builder returns, for N points:
//   pos: x, y, z, tone     (tone 0..1 darkens a point, like ambient occlusion)
//   nor: nx, ny, nz, flag  (flag 0 = visible from both sides, 1 = hide when facing away, 2 = highlight)
// Shapes are centred on the origin and about 2 units tall.
import * as THREE from "three";

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smoothstep = THREE.MathUtils.smoothstep;
const blank = (N) => ({ pos: new Float32Array(N * 4), nor: new Float32Array(N * 4) });

function put(out, i, x, y, z, tone, nx, ny, nz, flag) {
  const o = i * 4;
  out.pos[o] = x;
  out.pos[o + 1] = y;
  out.pos[o + 2] = z;
  out.pos[o + 3] = tone;
  out.nor[o] = nx;
  out.nor[o + 1] = ny;
  out.nor[o + 2] = nz;
  out.nor[o + 3] = flag;
}

// Points sorted top to bottom, so a morph flows sideways instead of exploding.
function sorted(shape) {
  const N = shape.pos.length / 4;
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => shape.pos[b * 4 + 1] - shape.pos[a * 4 + 1]);
  const out = blank(N);
  order.forEach((from, to) => {
    for (let k = 0; k < 4; k++) {
      out.pos[to * 4 + k] = shape.pos[from * 4 + k];
      out.nor[to * 4 + k] = shape.nor[from * 4 + k];
    }
  });
  return out;
}

// Spread N points over the surfaces of `parts` in proportion to area.
// part: { geo, matrix?, density?, tone?, flag?, paint?(p, n) -> { tone?, flag? } }
function scatter(parts, N, seed = 1) {
  const random = rng(seed);
  const tris = [];
  let total = 0;
  for (const part of parts) {
    const geo = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (part.matrix) geo.applyMatrix4(part.matrix);
    const p = geo.attributes.position.array;
    const n = geo.attributes.normal.array;
    for (let i = 0; i < p.length; i += 9) {
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
      const vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      total += area * (part.density ?? 1);
      tris.push({ p, n, i, end: total, part });
    }
  }
  const out = blank(N);
  let k = 0;
  for (let i = 0; i < N; i++) {
    const at = ((i + random()) / N) * total;
    while (k < tris.length - 1 && tris[k].end < at) k++;
    const { p, n, i: o, part } = tris[k];
    // A low-discrepancy sequence keeps the dots evenly spaced, like a print screen.
    let u = (i * 0.7548776662466927) % 1, v = (i * 0.5698402909980532) % 1;
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const w = 1 - u - v;
    const mix = (a, c) => a[o + c] * w + a[o + 3 + c] * u + a[o + 6 + c] * v;
    const P = [mix(p, 0), mix(p, 1), mix(p, 2)];
    const Q = [mix(n, 0), mix(n, 1), mix(n, 2)];
    const l = Math.hypot(...Q) || 1;
    const painted = part.paint?.(P, Q) ?? {};
    put(out, i, ...P, painted.tone ?? part.tone ?? 1, Q[0] / l, Q[1] / l, Q[2] / l, painted.flag ?? part.flag ?? 1);
  }
  return sorted(out);
}

const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(s, s, s),
  );

/* The ReFace head, baked to 8 bytes a point. Any prefix of the file is evenly spread. */
export async function head(N) {
  const buffer = await (await fetch("/cloud/reface-head.bin")).arrayBuffer();
  const view = new DataView(buffer);
  const out = blank(N);
  const count = buffer.byteLength / 8;
  for (let i = 0; i < N; i++) {
    const o = (i % count) * 8;
    const packed = view.getUint16(o + 4, true);
    let nx = view.getInt8(o + 6) / 127;
    let ny = view.getInt8(o + 7) / 127;
    const nz = 1 - Math.abs(nx) - Math.abs(ny);
    if (nz < 0) {
      const ox = nx;
      nx = (1 - Math.abs(ny)) * (ox >= 0 ? 1 : -1);
      ny = (1 - Math.abs(ox)) * (ny >= 0 ? 1 : -1);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    put(
      out, i,
      (view.getInt16(o, true) / 32767) * 2,
      (view.getInt16(o + 2, true) / 32767) * 2,
      ((packed >> 4) / 4095 - 0.5) * 4,
      (packed & 15) / 15,
      nx / l, ny / l, nz / l, 1,
    );
  }
  return sorted(out);
}

/* LearnCrew: a graduation cap. */
export function cap(N) {
  const cord = new THREE.CatmullRomCurve3(
    [[0, 0.36, 0], [0.5, 0.38, 0.5], [0.93, 0.37, 0.93], [1.02, 0.22, 1.02], [1.03, -0.28, 1.03]].map((p) => new THREE.Vector3(...p)),
  );
  return scatter(
    [
      { geo: new THREE.BoxGeometry(2.1, 0.07, 2.1, 1, 1, 1), matrix: at(0, 0.3, 0) },
      { geo: new THREE.CylinderGeometry(0.66, 0.7, 0.62, 64, 1, true), matrix: at(0, -0.04, 0), tone: 0.55, flag: 0, density: 1.2 },
      { geo: new THREE.SphereGeometry(0.075, 20, 12), matrix: at(0, 0.37, 0), density: 3 },
      { geo: new THREE.TubeGeometry(cord, 60, 0.022, 8), density: 4, tone: 0.2 },
      { geo: new THREE.SphereGeometry(0.06, 16, 12), matrix: at(1.03, -0.3, 1.03), density: 4 },
      { geo: new THREE.CylinderGeometry(0.05, 0.1, 0.42, 20, 1, true), matrix: at(1.03, -0.55, 1.03), density: 3, flag: 0 },
    ],
    N, 11,
  );
}

/* Aushadhi: a lotus from its pond. */
export function lotus(N) {
  const parts = [];
  const petal = (length, width, lift, curl, yaw) => {
    const geo = new THREE.PlaneGeometry(1, 1, 10, 18);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = p.getX(i) * 2;
      const u = p.getY(i) + 0.5;
      const half = width * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.62);
      const angle = lift + curl * u;
      const r = 0.1 + length * (Math.sin(angle) / 1) * u;
      const y = length * Math.cos(angle) * u;
      const cup = (v * v - 0.35) * half * 0.7;
      const x = v * half;
      const rr = r - cup * Math.cos(angle);
      const yy = y + cup * Math.sin(angle);
      p.setXYZ(i, x * Math.cos(yaw) + rr * Math.sin(yaw), yy, -x * Math.sin(yaw) + rr * Math.cos(yaw));
    }
    geo.computeVertexNormals();
    return geo;
  };
  const ring = (count, length, width, lift, curl, offset, y, tone) => {
    for (let i = 0; i < count; i++)
      parts.push({
        geo: petal(length, width, lift, curl, ((i + offset) / count) * Math.PI * 2),
        matrix: at(0, y, 0),
        flag: 0,
        paint: (P) => ({ tone: tone * (0.45 + 0.55 * smoothstep(Math.hypot(P[0], P[2]) + P[1] * 0.4, 0.05, length * 0.75)) }),
      });
  };
  ring(8, 1.36, 0.38, 1.2, -0.12, 0, -0.55, 1);
  ring(8, 1.4, 0.38, 0.84, -0.16, 0.5, -0.55, 1);
  ring(7, 1.38, 0.35, 0.5, -0.14, 0, -0.55, 1);
  ring(5, 1.22, 0.3, 0.2, 0, 0.5, -0.55, 1);
  parts.push({ geo: new THREE.CylinderGeometry(0.2, 0.1, 0.34, 32), matrix: at(0, -0.25, 0), density: 2, tone: 0.3 });
  return scatter(parts, N, 5);
}

/* CAD-C: two lungs grown as an airway tree, with one nodule in the upper right. */
export function lungs(N) {
  const random = rng(23);
  // Lobe as an implicit volume; negative is inside. `side` is -1 or 1.
  const lobe = (x, y, z, side) => {
    const h = (y + 0.08) / 0.92;
    const taper = h > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(h, 2.3))) : Math.sqrt(Math.max(0, 1 - Math.pow(-h, 5)));
    const cx = side * (0.56 - h * 0.09);
    const dx = (x - cx) / (0.42 * taper + 1e-4);
    const dz = z / (0.46 * taper + 1e-4);
    const heart = side > 0 ? 0.26 * Math.exp(-(((x - 0.18) / 0.22) ** 2 + ((y + 0.42) / 0.34) ** 2)) * 6 : 0;
    const base = 0.5 * Math.exp(-(((y + 0.95) / 0.22) ** 2)) * Math.max(0, 1 - Math.abs(x - cx) * 2.2) * 3;
    return dx * dx + dz * dz - 1 + heart + base;
  };
  const segments = [];
  const grow = (side) => {
    const nodes = [
      { p: [0, 0.52, 0], parent: -1, d: 0, load: 0 },
      { p: [side * 0.2, 0.36, 0], parent: 0, d: 0.25, load: 0 },
      { p: [side * 0.36, 0.2, 0], parent: 1, d: 0.48, load: 0 },
    ];
    const targets = [];
    while (targets.length < 520) {
      const p = [side * random() * 1.05, random() * 1.9 - 1, random() - 0.5];
      if (lobe(...p, side) < -0.06) targets.push(p);
    }
    const hub = nodes[2].p;
    const far = (p) => Math.hypot(p[0] - hub[0], p[1] - hub[1], p[2] - hub[2]);
    targets.sort((a, b) => far(a) - far(b));
    for (const p of targets) {
      let best = 2, cost = Infinity;
      for (let i = 1; i < nodes.length; i++) {
        const q = nodes[i].p;
        const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        const c = l + nodes[i].d * 0.32;
        if (c < cost) [cost, best] = [c, i];
      }
      const q = nodes[best].p;
      const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      nodes.push({ p, parent: best, d: nodes[best].d + l, load: 1 });
    }
    for (let i = nodes.length - 1; i > 0; i--) nodes[nodes[i].parent].load += nodes[i].load;
    for (let i = 1; i < nodes.length; i++)
      segments.push({ a: nodes[nodes[i].parent].p, b: nodes[i].p, r: 0.0055 * Math.pow(nodes[i].load + 1, 0.42) });
  };
  grow(-1);
  grow(1);
  segments.push({ a: [0, 1.02, 0], b: [0, 0.52, 0], r: 0.085, rings: true });

  const lengths = [];
  let total = 0;
  for (const s of segments) {
    s.l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
    total += s.l * Math.pow(s.r, 0.72);
    lengths.push(total);
  }
  const out = blank(N);
  const shell = Math.floor(N * 0.3);
  const nodule = Math.floor(N * 0.022);
  let k = 0;
  for (let i = 0; i < N; i++) {
    if (i < nodule) {
      const z = random() * 2 - 1, a = random() * 6.2832, q = Math.sqrt(1 - z * z);
      const n = [Math.cos(a) * q, Math.sin(a) * q, z];
      const r = 0.085 * (0.85 + 0.3 * random());
      put(out, i, -0.62 + n[0] * r, 0.3 + n[1] * r, 0.12 + n[2] * r, 1, ...n, 2);
    } else if (i < nodule + shell) {
      const side = i % 2 ? 1 : -1;
      let p, n;
      for (let tries = 0; tries < 400; tries++) {
        p = [side * random() * 1.1, random() * 1.95 - 1.02, random() * 1.0 - 0.5];
        const f = lobe(...p, side);
        if (Math.abs(f) > 0.05) continue;
        const e = 0.01;
        n = [lobe(p[0] + e, p[1], p[2], side) - f, lobe(p[0], p[1] + e, p[2], side) - f, lobe(p[0], p[1], p[2] + e, side) - f];
        break;
      }
      n ??= [0, 0, 1];
      const l = Math.hypot(...n) || 1;
      put(out, i, ...p, 0.98, n[0] / l, n[1] / l, n[2] / l, 1);
    } else {
      const want = ((i - nodule - shell + random()) / (N - nodule - shell)) * total;
      while (k < lengths.length - 1 && lengths[k] < want) k++;
      const s = segments[k];
      const u = random(), a = random() * 6.2832;
      const d = [(s.b[0] - s.a[0]) / s.l, (s.b[1] - s.a[1]) / s.l, (s.b[2] - s.a[2]) / s.l];
      const h = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let e = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
      const el = Math.hypot(...e);
      e = e.map((v) => v / el);
      const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      const n = [0, 1, 2].map((c) => e[c] * Math.cos(a) + f[c] * Math.sin(a));
      const r = s.rings ? s.r * (1 + 0.14 * Math.sign(Math.sin(u * 48))) : s.r;
      const p = [0, 1, 2].map((c) => s.a[c] + (s.b[c] - s.a[c]) * u + n[c] * r);
      put(out, i, ...p, 0.12, ...n, 0);
    }
  }
  return sorted(out);
}

/* Claidroid: a convolutional network, image in on the left, answer out on the right. */
export function convnet(N) {
  const parts = [];
  const slabs = [
    [-1.62, 1.7, 0.03, 1], [-1.12, 1.44, 0.05, 3], [-0.5, 1.08, 0.05, 5], [0.24, 0.74, 0.05, 7], [0.98, 0.42, 0.04, 9],
  ];
  for (const [x, size, thick, count] of slabs)
    for (let i = 0; i < count; i++)
      parts.push({
        geo: new THREE.BoxGeometry(thick * 0.35, size, size),
        matrix: at(x + i * thick * 1.55, 0, 0),
        density: i === count - 1 ? 1 : 0.34,
        tone: i === count - 1 ? 1 : 0.35,
      });
  for (let i = 0; i < 9; i++)
    parts.push({ geo: new THREE.SphereGeometry(0.075, 20, 14), matrix: at(1.86, (i - 4) * 0.2, 0), density: 3, flag: i === 3 ? 2 : 1, tone: 0.9 });
  return scatter(parts, N, 31);
}

/* Central Railway: a Mumbai suburban electric train, front car first. */
export function train(N) {
  const W = 0.62, H = 0.72, L = 5.2;
  const outline = new THREE.Shape();
  const r = 0.2;
  outline.moveTo(-W, -H);
  outline.lineTo(W, -H);
  outline.lineTo(W, H - r);
  outline.quadraticCurveTo(W, H, W - r, H + 0.04);
  outline.quadraticCurveTo(0, H + 0.12, -W + r, H + 0.04);
  outline.quadraticCurveTo(-W, H, -W, H - r);
  outline.lineTo(-W, -H);
  const body = new THREE.ExtrudeGeometry(outline, { depth: L, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 10 });
  const inside = (v, a, b) => v > a && v < b;
  const paint = ([x, y, z], [, , nz]) => {
    if (nz > 0.6) {
      const ax = Math.abs(x);
      if (inside(y, 0.5, 0.64) && ax < 0.3) return { tone: 1, flag: 2 }; // destination board
      if (inside(y, 0.0, 0.42) && (ax < 0.16 || inside(ax, 0.21, 0.54))) return { tone: 0 }; // windscreens
      if (inside(y, -0.42, -0.3) && inside(ax, 0.34, 0.5)) return { tone: 1, flag: 2 }; // headlights
      if (inside(y, -0.24, -0.1)) return { tone: 0.3 }; // stripe
      return { tone: 1 };
    }
    if (Math.abs(x) > W - 0.12 && y < H - 0.1) {
      const u = ((((L - z) % 1.3) + 1.3) % 1.3) / 1.3;
      if (inside(u, 0.4, 0.62) && inside(y, -0.62, 0.42)) return { tone: 0.02 }; // open doorways
      if (inside(y, 0.02, 0.4) && (inside(u, 0.06, 0.2) || inside(u, 0.23, 0.36) || inside(u, 0.66, 0.8) || inside(u, 0.83, 0.96))) return { tone: 0 };
      if (inside(y, -0.24, -0.1)) return { tone: 0.3 };
      return { tone: 1 };
    }
    return { tone: y > H - 0.05 ? 0.8 : 0.25 };
  };
  const parts = [{ geo: body, matrix: at(0, 0.14, -L), paint, density: 1 }];
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1])
      parts.push({ geo: new THREE.CylinderGeometry(0.17, 0.17, 0.08, 28), matrix: at(side * 0.42, -0.74, -0.55 - [0, 0.5, 3.4, 3.9][i], 0, 0, Math.PI / 2), tone: 0.1, density: 1.4 });
  for (const side of [-1, 1])
    parts.push({ geo: new THREE.BoxGeometry(0.05, 0.05, 9), matrix: at(side * 0.42, -0.93, -2.6), tone: 1, density: 1.2, flag: 0 });
  for (let i = 0; i < 20; i++)
    parts.push({ geo: new THREE.BoxGeometry(1.35, 0.03, 0.12), matrix: at(0, -0.98, 1.7 - i * 0.44), tone: 0.15, density: 0.6, flag: 0 });
  return scatter(parts, N, 41);
}

/* Awards: a trophy. */
export function trophy(N) {
  const profile = [
    [0, -0.98], [0.5, -0.98], [0.52, -0.9], [0.5, -0.76], [0.3, -0.72], [0.16, -0.6], [0.09, -0.4], [0.1, -0.24], [0.2, -0.14],
    [0.42, 0.02], [0.57, 0.26], [0.64, 0.56], [0.66, 0.86], [0.7, 0.94], [0.7, 0.98], [0.62, 0.98], [0.58, 0.6], [0.5, 0.3], [0.3, 0.08], [0, 0.02],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const parts = [{
    geo: new THREE.LatheGeometry(profile, 96),
    paint: ([, y]) => ({ tone: y < -0.74 ? 0.3 : 1 }),
  }];
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3(
      [[0.62, 0.78], [0.94, 0.8], [1.02, 0.5], [0.84, 0.18], [0.44, 0.04]].map(([x, y]) => new THREE.Vector3(x * side, y, 0)),
    );
    parts.push({ geo: new THREE.TubeGeometry(curve, 60, 0.05, 12), density: 1.5 });
  }
  return scatter(parts, N, 53);
}

/* Anything flat (letters, logos, words) from a canvas drawing, given some thickness. */
export function fromCanvas(canvas, N, { height = 1.7, maxWidth = 3, depth = 0.13 } = {}) {
  const { width: w, height: h } = canvas;
  const data = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const alpha = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : data[(y * w + x) * 4 + 3]);
  const fill = [];
  const edge = [];
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (alpha(x, y) < 128) continue;
      fill.push(x, y);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      const gx = alpha(x - 1, y) - alpha(x + 1, y);
      const gy = alpha(x, y + 1) - alpha(x, y - 1);
      if (Math.abs(gx) + Math.abs(gy) > 200) edge.push(x, y, gx, gy);
    }
  if (!fill.length) return null;
  const scale = Math.min(height / (y1 - y0 + 1), maxWidth / (x1 - x0 + 1));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const random = rng(97);
  const out = blank(N);
  const rim = edge.length ? Math.floor(N * 0.3) : 0;
  const fills = fill.length / 2, edges = edge.length / 4;
  for (let i = 0; i < N; i++) {
    const onRim = i % 10 < 3 && rim > 0;
    if (onRim) {
      const k = Math.floor(((i + random()) / N) * edges) * 4;
      const l = Math.hypot(edge[k + 2], edge[k + 3]) || 1;
      put(out, i, (edge[k] + random() - cx) * scale, (cy - edge[k + 1] - random()) * scale, (random() * 2 - 1) * depth, 0.1, edge[k + 2] / l, edge[k + 3] / l, 0, 1);
    } else {
      const k = Math.min(fills - 1, Math.floor(((i + random()) / N) * fills)) * 2;
      const px = fill[k], py = fill[k + 1];
      const o = (py * w + px) * 4;
      const light = (data[o] * 0.3 + data[o + 1] * 0.59 + data[o + 2] * 0.11) / 255;
      put(out, i, (px + random() - cx) * scale, (cy - py - random()) * scale, depth, 0.35 + 0.65 * light, 0, 0, 1, 1);
    }
  }
  return out;
}

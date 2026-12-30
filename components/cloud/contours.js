// The coloured field behind everything, drawn as a contour map. Each section is a flat
// colour with bands rising towards its object; the pointer and clicks raise the ground too.
// Where two sections meet, the colormap between them is squeezed into stripes.
import { stations } from "@/lib/data";
import { looks, paint } from "@/lib/looks";
import { stage } from "@/lib/stage";
import { place } from "./poses";

const RINGS = 5;
const STRIPES = 6;

const vertex = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const fragment = `#version 300 es
precision highp float;
uniform vec2 uSize;            // in device pixels
uniform float uTime;
uniform vec3 uA[${RINGS}];     // the section at the top of the screen: page colour, then its rings
uniform vec3 uB[${RINGS}];     // the section coming up
uniform vec3 uVia[${STRIPES}];
uniform vec3 uPeakA;           // centre and radius, in half-heights
uniform vec3 uPeakB;
uniform vec2 uSteep;           // how sharply each peak rises
uniform vec2 uEdge;            // where they meet (half-heights from the top), depth of the stripes
uniform vec3 uPointer;
uniform vec4 uPulse;           // centre, radius, strength
out vec4 colour;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

vec3 bands(vec3 c[${RINGS}], float h) {
  float level = clamp(h, 0.0, 0.9999) * ${RINGS}.0;
  int i = int(level);
  float w = min(fwidth(level), 0.5);
  return mix(c[i], c[min(i + 1, ${RINGS - 1})], smoothstep(1.0 - w, 1.0, fract(level)));
}

float hill(vec2 p, vec3 peak, float steep, float ripple) {
  if (peak.z < 0.02) return 0.0;
  float d = length(p - peak.xy) / peak.z;
  // Starts a full band up, so the outermost ring has an edge of its own.
  return 1.0 - pow(1.0 - clamp((1.25 - d - ripple * 0.42) * 0.86, 0.0, 1.0), steep);
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uSize) / uSize.y;
  float ripple = noise(p * 1.7 + vec2(uTime * 0.05, -uTime * 0.035)) * 0.7 + noise(p * 3.6 - uTime * 0.04) * 0.3;

  vec2 toPointer = p - uPointer.xy;
  // Two bands at most, so text under the pointer stays readable.
  float raise = uPointer.z * 0.38 * exp(-dot(toPointer, toPointer) / 0.045) * (0.75 + 0.5 * ripple);
  float ring = (length(p - uPulse.xy) - uPulse.z) / 0.11;
  raise += uPulse.w * 0.75 * exp(-ring * ring);

  vec3 a = bands(uA, hill(p, uPeakA, uSteep.x, ripple) + raise);
  float y = 1.0 - p.y - uEdge.x;
  if (uEdge.x > 2.0) {
    colour = vec4(a, 1.0);
    return;
  }

  vec3 b = bands(uB, hill(p, uPeakB, uSteep.y, ripple) + raise);
  float depth = max(uEdge.y, 1e-4);
  // The top edge stays near the section's own, so a title never lands on the colour before
  // it; the stripes below are free to roll.
  float roll = mix(0.38, 1.0, clamp(y / depth, 0.0, 1.0));
  float wave = (noise(vec2(p.x * 1.15 + 3.0, p.y * 0.9 + uTime * 0.12)) * roll - 0.12) * 0.95 * depth;
  float k = (y - wave) / depth * ${STRIPES}.0;
  float w = min(fwidth(k), 0.5);
  int i = int(clamp(floor(k), -1.0, ${STRIPES}.0));
  vec3 here = i < 0 ? a : i >= ${STRIPES} ? b : uVia[i];
  vec3 next = i + 1 >= ${STRIPES} ? b : uVia[i + 1];
  if (k < -1.0 || k > ${STRIPES}.0) next = here;
  colour = vec4(mix(here, next, smoothstep(1.0 - w, 1.0, fract(k))), 1.0);
}`;

const rgb = (list) => new Float32Array(list.flatMap((v) => paint(v).map((c) => c / 255)));
const palettes = stations.map(({ id }) => {
  const { page, rings, via, steep = 1, reach = 1 } = looks[id];
  return { rings: rgb([page, ...rings]), via: rgb(via), steep, reach };
});

const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (v) => v * v * (3 - 2 * v);

export class Contours {
  constructor(canvas) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.gl = gl;
    this.canvas = canvas;
    this.rise = stage.reduced ? 1 : 0;
    this.pointer = { x: 0, y: 0, z: 0 };

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(
      ["uSize", "uTime", "uA", "uB", "uVia", "uPeakA", "uPeakB", "uSteep", "uEdge", "uPointer", "uPulse"].map((n) => [n, gl.getUniformLocation(program, n)]),
    );
  }

  peak(i) {
    const { x, y, scale } = place(i);
    const away = i - (stage.cloud?.s ?? stage.s);
    // On phones a section keeps its rings as it leaves, since its object goes with it.
    const here = smooth(Math.max(0, 1 - (stage.tall ? Math.max(0, away) : Math.abs(away))));
    // Tighter on phones, where text starts right below the shape.
    const radius = stage.tall ? scale * 1.1 + 0.1 : scale * 1.18 + 0.2;
    return [x, y, radius * palettes[i].reach * here * this.rise];
  }

  frame(dt, time) {
    const { gl, at } = this;
    const { vw, vh, pointer, reduced, pulse } = stage;
    const ratio = Math.min(devicePixelRatio, 1.5);
    const width = Math.round(vw * ratio);
    const height = Math.round(vh * ratio);
    if (width !== this.canvas.width || height !== this.canvas.height) {
      this.canvas.width = width;
      this.canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(at.uSize, width, height);
    }

    this.rise = lerp(this.rise, 1, 1 - Math.exp(-dt * 2.6));
    const active = pointer.moved && !reduced;
    const ease = 1 - Math.exp(-dt * 8);
    const px = ((pointer.x / vw) * 2 - 1) * (vw / vh);
    const py = 1 - (pointer.y / vh) * 2;
    // Rise in place rather than sweeping in from the corner.
    if (active && this.pointer.z < 0.02) Object.assign(this.pointer, { x: px, y: py });
    this.pointer.x = lerp(this.pointer.x, px, ease);
    this.pointer.y = lerp(this.pointer.y, py, ease);
    this.pointer.z = lerp(this.pointer.z, active ? 1 : 0, 1 - Math.exp(-dt * 3));

    const a = stage.at;
    const b = Math.min(a + 1, stations.length - 1);
    if (a !== this.a) {
      this.a = a;
      gl.uniform3fv(at.uA, palettes[a].rings);
      gl.uniform3fv(at.uB, palettes[b].rings);
      gl.uniform2f(at.uSteep, palettes[a].steep, palettes[b].steep);
      if (palettes[b].via.length) gl.uniform3fv(at.uVia, palettes[b].via);
    }
    gl.uniform3f(at.uPeakA, ...this.peak(a));
    gl.uniform3f(at.uPeakB, ...this.peak(b));
    const edge = a === b ? 9 : (stage.edge / vh) * 2;
    if (stage.tall) {
      // A band of its own above each section, for the waves to fill without touching any text.
      const seam = (stage.seam / vh) * 2;
      gl.uniform2f(at.uEdge, edge - seam, seam * 0.62);
    }
    // The stripes are deep while the next section is low on the screen and close up as it lands.
    else gl.uniform2f(at.uEdge, edge, reduced ? 0 : Math.max(0, edge) * 0.42);
    gl.uniform3f(at.uPointer, this.pointer.x, this.pointer.y, this.pointer.z);
    gl.uniform4f(at.uPulse, pulse.x * (vw / vh), pulse.y, pulse.radius, pulse.strength);
    gl.uniform1f(at.uTime, reduced ? 0 : time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

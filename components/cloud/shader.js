import { turboGlsl } from "@/lib/turbo";

export const vertexShader = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler2DArray;

uniform sampler2DArray uPos;   // xyz, tone
uniform sampler2DArray uNor;   // xyz, flag
uniform int uCols;
uniform int uLayerA;
uniform int uLayerB;
uniform float uMix;
uniform mat4 uModelA;
uniform mat4 uModelB;
uniform vec4 uScanA;           // a lit slice: axis, offset
uniform vec4 uScanB;
uniform vec2 uDot;             // dot size at A and B
uniform vec4 uRamp;            // the stretch of the colormap in use, at A and B
uniform vec4 uBy;              // colour by depth, by left-to-right (the rest is by light), at A and B
uniform vec4 uAcross;          // left-to-right as gain and offset on x, at A and B
uniform vec4 uTint;            // ink in the shadows, white in the highlights, at A and B
uniform vec2 uFlag;            // colour of glowing parts at A and B; negative is white
uniform vec4 uDepth;           // the z range that depth colour spans, at A and B
uniform float uFace[5];        // width, length, jaw, nose, eyes
uniform float uPixels;         // screen pixels per world unit at z = 0
uniform float uCamera;
uniform float uAspect;
uniform float uTime;
uniform float uIntro;
uniform vec3 uPoke;
uniform vec4 uPulse;           // a click's ring: centre, radius, strength
uniform vec3 uInk;

out vec3 vColor;
out float vSize;

${turboGlsl}

// The sliders from the first screen, applied to the ReFace mesh in its own coordinates.
vec3 face(vec3 p) {
  float front = smoothstep(0.2, 0.8, p.z);
  float head = smoothstep(-1.2, -0.62, p.y);

  vec2 q = p.xy - vec2(sign(p.x) * 0.25, 0.13);
  float eye = exp(-dot(q, q) / 0.04) * front;
  p.xy += q * uFace[4] * 0.8 * eye;
  p.z += uFace[4] * 0.06 * eye;

  vec3 d = (p - vec3(0.0, -0.1, 1.15)) / vec3(0.24, 0.32, 0.34);
  float nose = exp(-dot(d, d) * 1.3);
  p.z += uFace[3] * 0.5 * nose;
  p.y -= uFace[3] * 0.08 * nose;
  p.x += p.x * uFace[3] * 0.55 * nose;

  float jaw = smoothstep(0.02, -0.6, p.y) * smoothstep(-1.2, -0.78, p.y) * smoothstep(-0.5, 0.35, p.z);
  p.x *= 1.0 + uFace[2] * 0.5 * jaw;
  p.y -= uFace[2] * 0.1 * jaw;
  p.z += uFace[2] * 0.06 * jaw;

  p.x *= 1.0 + uFace[0] * 0.38 * head;
  p.y += uFace[1] * 0.32 * (p.y + 0.6) * head;
  return p;
}

// Colour and relative size of a dot. With ink in the shadows the page shows between dots,
// so dark ones stay large; without it the shape glows and its dark side thins out.
vec4 dye(float v, float depth, float across, vec2 ramp, vec2 by, vec2 tint) {
  vec3 c = turbo(mix(ramp.x, ramp.y, mix(mix(v, depth, by.x), across, by.y)));
  c = mix(c, uInk, tint.x * smoothstep(0.34, 0.08, v));
  c = mix(c, vec3(1.0), tint.y * smoothstep(0.76, 0.97, v));
  float glow = mix(0.3, 1.14, smoothstep(0.05, 0.85, v));
  float print = mix(0.74, 1.14, smoothstep(0.1, 0.9, v));
  return vec4(c, mix(glow, print, tint.x));
}

void main() {
  vec3 h = position; // three random numbers per point
  ivec2 cell = ivec2(gl_VertexID % uCols, gl_VertexID / uCols);
  vec4 pa = texelFetch(uPos, ivec3(cell, uLayerA), 0);
  vec4 pb = texelFetch(uPos, ivec3(cell, uLayerB), 0);
  vec4 na = texelFetch(uNor, ivec3(cell, uLayerA), 0);
  vec4 nb = texelFetch(uNor, ivec3(cell, uLayerB), 0);

  float slice = max(
    1.0 - smoothstep(0.0, 0.05, abs(dot(pa.xyz, uScanA.xyz) - uScanA.w)) - step(0.5, uMix),
    1.0 - smoothstep(0.0, 0.05, abs(dot(pb.xyz, uScanB.xyz) - uScanB.w)) - step(uMix, 0.5));
  slice = clamp(slice, 0.0, 1.0);

  // The neck thins out instead of ending in a cut edge.
  vec2 neck = vec2(1.0);
  if (uLayerA == 0) { neck.x = smoothstep(-1.42, -0.9, pa.y - h.z * 0.12); pa.xyz = face(pa.xyz); }
  if (uLayerB == 0) { neck.y = smoothstep(-1.42, -0.9, pb.y - h.z * 0.12); pb.xyz = face(pb.xyz); }

  float e = clamp((uMix - h.x * 0.45) / 0.55, 0.0, 1.0);
  e = e * e * (3.0 - 2.0 * e);
  float air = sin(e * 3.14159265); // 1 while the point is mid-flight

  vec3 p = mix((uModelA * vec4(pa.xyz, 1.0)).xyz, (uModelB * vec4(pb.xyz, 1.0)).xyz, e);
  p += (h.yzx - 0.5) * air * vec3(0.9, 0.7, 1.4);
  p.y += air * 0.12 * sin(h.z * 40.0 + uTime);

  vec3 n = normalize(mix(normalize(mat3(uModelA) * na.xyz + 1e-5), normalize(mat3(uModelB) * nb.xyz + 1e-5), e) + 1e-5);
  float tone = mix(pa.w, pb.w, e);
  float flag = e < 0.5 ? na.w : nb.w;

  vec3 toEye = normalize(vec3(0.0, 0.0, uCamera) - p);
  float facing = dot(n, toEye);
  float seen = 1.0;
  if (flag > 0.5 && flag < 1.5) seen = max(smoothstep(-0.1, 0.12, facing), air * 0.7);
  if (flag < 0.5 && facing < 0.0) n = -n;

  float light = 0.5 + 0.5 * dot(n, normalize(vec3(-0.55, 0.62, 0.62)));
  float v = light * (0.12 + 0.88 * tone);
  vec2 range = mix(uDepth.xy, uDepth.zw, e);
  float depth = clamp((p.z - range.x) / (range.y - range.x), 0.0, 1.0);

  vec2 across = clamp(p.x * uAcross.xz + uAcross.yw, 0.0, 1.0);
  vec4 dyed = mix(
    dye(v, depth, across.x, uRamp.xy, uBy.xy, uTint.xy),
    dye(v, depth, across.y, uRamp.zw, uBy.zw, uTint.zw), e);
  vColor = dyed.rgb;
  float size = dyed.w * mix(uDot.x * neck.x, uDot.y * neck.y, e) * seen;

  if (flag > 1.5) {
    float glow = e < 0.5 ? uFlag.x : uFlag.y;
    vColor = glow < 0.0 ? vec3(1.0) : turbo(glow);
    size *= 1.25 + 0.2 * sin(uTime * 3.0);
  }
  vColor = mix(vColor, vec3(1.0), slice * 0.9);
  size *= 1.0 + slice * 0.75;

  // First load: a depth scan that finds the nearest points first.
  float found = smoothstep(0.0, 0.22, uIntro * 1.45 - (1.0 - depth) - h.y * 0.12);
  size *= found * (1.0 + (1.0 - found) * 2.0);
  p.z -= (1.0 - found) * 0.8;

  vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vec2 away = (clip.xy / clip.w - uPoke.xy) * vec2(uAspect, 1.0);
  float push = exp(-dot(away, away) / 0.022) * uPoke.z;
  clip.xy += normalize(away + 1e-5) / vec2(uAspect, 1.0) * push * (0.08 + 0.1 * h.z) * clip.w;

  // A click's ring lifts the dots it passes and runs them through the whole colormap.
  vec2 from = (clip.xy / clip.w - uPulse.xy) * vec2(uAspect, 1.0);
  float behind = (length(from) - uPulse.z) / 0.17;
  float ring = exp(-behind * behind) * uPulse.w;
  clip.xy += normalize(from + 1e-5) / vec2(uAspect, 1.0) * ring * 0.07 * clip.w;
  vColor = mix(vColor, turbo(0.5 + 0.42 * behind), min(1.0, ring * 1.6));
  size *= 1.0 + ring * 0.8;

  vSize = size * uPixels * uCamera / clip.w;
  gl_PointSize = vSize;
  gl_Position = vSize < 0.35 ? vec4(2.0, 2.0, 2.0, 1.0) : clip;
}`;

export const fragmentShader = /* glsl */ `
precision highp float;
in vec3 vColor;
in float vSize;
out vec4 colour;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = 1.0 - smoothstep(1.0 - 2.0 / vSize, 1.0, r);
  if (a < 0.08) discard;
  colour = vec4(vColor * a, a);
}`;

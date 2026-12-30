// Google's "turbo" colormap (polynomial fit by Mikhailov, 2019): the usual way to paint
// a depth image, from far and cold to near and hot. The whole site is coloured with it.

const R = [0.13572138, 4.6153926, -42.66032258, 132.13108234, -152.94239396, 59.28637943];
const G = [0.09140261, 2.19418839, 4.84296658, -14.18503333, 4.27729857, 2.82956604];
const B = [0.1066733, 12.64194608, -60.58204836, 110.36276771, -89.90310912, 27.34824973];

const evaluate = (k, x) => {
  let v = 0;
  for (let i = k.length - 1; i >= 0; i--) v = v * x + k[i];
  return Math.round(Math.min(1, Math.max(0, v)) * 255);
};

export function turbo(x) {
  const c = Math.min(1, Math.max(0, x));
  return [evaluate(R, c), evaluate(G, c), evaluate(B, c)];
}

export const turboCss = (x) => `rgb(${turbo(x).join(" ")})`;

export const turboGradient = (from = 0.035, to = 1, steps = 28) =>
  `linear-gradient(90deg, ${Array.from({ length: steps + 1 }, (_, i) =>
    turboCss(from + ((to - from) * i) / steps),
  ).join(", ")})`;

export const turboGlsl = /* glsl */ `
vec3 turbo(float x) {
  const vec4 kR = vec4(0.13572138, 4.61539260, -42.66032258, 132.13108234);
  const vec4 kG = vec4(0.09140261, 2.19418839, 4.84296658, -14.18503333);
  const vec4 kB = vec4(0.10667330, 12.64194608, -60.58204836, 110.36276771);
  const vec2 kR2 = vec2(-152.94239396, 59.28637943);
  const vec2 kG2 = vec2(4.27729857, 2.82956604);
  const vec2 kB2 = vec2(-89.90310912, 27.34824973);
  x = clamp(x, 0.0, 1.0);
  vec4 v4 = vec4(1.0, x, x * x, x * x * x);
  vec2 v2 = v4.zw * v4.z;
  return clamp(vec3(dot(v4, kR) + dot(v2, kR2), dot(v4, kG) + dot(v2, kG2), dot(v4, kB) + dot(v2, kB2)), 0.0, 1.0);
}`;

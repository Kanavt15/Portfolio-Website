// The colour direction for every section. A number is a position on the turbo colormap;
// "ink" and "chalk" are the two colours off the end of it.
// The rule: cold pages hold hot things, hot pages hold cold things.
import { turbo } from "./turbo";

const INK = [28, 11, 36];
const CHALK = [255, 255, 255];
// Steps between the hot end of the scale and ink, and between ink and the cold end.
const EMBER = [[104, 9, 8], [74, 10, 20], [50, 11, 29]];
const NIGHT = [[37, 18, 60], [47, 27, 84], [58, 36, 112], [68, 50, 146]];

export const paint = (v) => (v === "ink" ? INK : v === "chalk" ? CHALK : Array.isArray(v) ? v : turbo(v));
export const css = (v) => `rgb(${paint(v).join(" ")})`;

/* page    the field
   rings   contour bands around the section's object, from the outside in
   steep   above 1, the bands bunch up at the rim and leave a wide flat top
   reach   how far they spread, as a multiple of the usual
   via     the stripes that lead into this section from the one before
   sheet   on phones, what the text sits on: a step along from the page
   fg      text, title, accent (buttons, markers, the detection box)
   heat    what the title warms (or cools) to under the pointer */
export const looks = {
  home: {
    page: 0.065, rings: [0.048, 0.035, 0.022, "ink"], steep: 3, via: [],
    fg: "chalk", title: "chalk", accent: 0.63, heat: [0.62, 0.9],
  },
  about: {
    page: "chalk", sheet: 0.64, rings: [0.64, 0.79, 0.91, "ink"], steep: 7, reach: 0.8, via: [0.12, 0.25, 0.4, 0.6, 0.74, 0.88],
    fg: "ink", title: 0.05, accent: 0.86, heat: [0.7, 0.9],
  },
  learncrew: {
    page: 0.12, sheet: 0.07, rings: [0.096, 0.074, 0.052, 0.032], via: ["ink", 0.025, 0.045, 0.065, 0.085, 0.103],
    fg: "chalk", title: 0.61, accent: 0.61, heat: [0.74, 0.92],
  },
  aushadhi: {
    page: 0.4, sheet: 0.33, rings: [0.33, 0.24, 0.13, 0.04], steep: 1.9, via: [0.14, 0.17, 0.21, 0.25, 0.3, 0.35],
    fg: "ink", title: 0.03, accent: 0.91, heat: [0.74, 0.92],
  },
  reface: {
    page: 0.58, sheet: 0.64, rings: [0.63, 0.67, 0.71, 0.76], via: [0.64, 0.73, 0.81, 0.77, 0.7, 0.63],
    fg: "ink", title: 0.045, accent: 0.075, heat: [0.09, 0.2],
  },
  "udyam-saathi": {
    page: 0.68, sheet: 0.74, rings: [0.73, 0.77, 0.81, 0.85], via: [0.47, 0.35, 0.26, 0.22, 0.32, 0.48],
    fg: "ink", title: 0.035, accent: 0.075, heat: [0.09, 0.2],
  },
  "cad-c": {
    page: "ink", sheet: NIGHT[0], rings: NIGHT, via: [0.88, 0.92, 0.97, ...EMBER],
    fg: "chalk", title: 0.74, accent: 0.74, heat: [0.3, 0.16],
  },
  experience: {
    page: 0.78, sheet: 0.72, rings: [0.74, 0.7, 0.66, 0.62], via: [0.05, 0.13, 0.26, 0.42, 0.58, 0.69],
    fg: "ink", title: 0.025, accent: 0.045, heat: [0.09, 0.2],
  },
  "central-railway": {
    page: 0.86, sheet: 0.91, rings: [0.88, 0.905, 0.935, 0.97], via: [0.74, 0.69, 0.64, 0.7, 0.76, 0.81],
    fg: "chalk", title: "chalk", accent: 0.36, heat: [0.36, 0.2],
  },
  skills: {
    page: "ink", sheet: NIGHT[0], rings: NIGHT, via: [0.88, 0.91, 0.94, 0.97, 0.99, "ink"],
    fg: "chalk", title: "chalk", accent: 0.62, heat: [0.3, 0.16],
  },
  awards: {
    page: 0.92, sheet: 0.97, rings: [0.95, 0.99, EMBER[0], "ink"], via: [0.05, 0.14, 0.28, 0.46, 0.65, 0.8],
    fg: "chalk", title: 0.65, accent: 0.65, heat: [0.6, 0.7],
  },
  contact: {
    page: "ink", sheet: NIGHT[0], rings: NIGHT, via: [0.84, 0.76, 0.66, 0.42, 0.22, 0.08],
    fg: "chalk", title: "chalk", accent: 0.62, heat: [0.3, 0.16],
  },
};

const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const textOn = (v) => (luminance(paint(v)) > 0.2 ? "ink" : "chalk");

/** The attributes a section needs to wear its look. */
export function wear(id) {
  const { page, sheet = page, fg, title, accent } = looks[id];
  return {
    "data-fg": fg === "ink" ? "dark" : "light",
    style: {
      "--own": css(page),
      "--sheet": css(sheet),
      "--title": css(title),
      "--accent": css(accent),
      "--on-accent": css(textOn(accent)),
    },
  };
}

/** Each group of skills gets its own stop on the scale. */
export const skillTone = (i) => 0.2 + i * 0.1;

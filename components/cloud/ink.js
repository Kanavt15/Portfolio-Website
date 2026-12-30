// Draws letters, words and logos to a small canvas so the cloud can take their shape.

const displayFont = () => getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif";

function canvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}

function wrap(ctx, words, limit) {
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > limit) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines;
}

export async function drawWords(text, { aspect = 1.6, indic = false } = {}) {
  const height = 300;
  const width = Math.round(height * Math.min(4, aspect));
  const c = canvas(width, height);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const family = indic ? `${displayFont()}, "Nirmala UI", "Kohinoor Devanagari", "Noto Sans", sans-serif` : displayFont();
  await document.fonts.load(`900 100px ${displayFont()}`).catch(() => {});
  const words = text.split(/\s+/);
  let size = 250;
  let lines = [];
  for (; size > 22; size *= 0.92) {
    ctx.font = `900 ${size}px ${family}`;
    lines = wrap(ctx, words, width * 0.96);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= width * 0.96 && lines.length * size * 0.92 <= height * 0.94) break;
  }
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, width / 2, height / 2 + (i - (lines.length - 1) / 2) * size * 0.92));
  return c;
}

export async function drawLogo(name) {
  try {
    let svg = await (await fetch(`/skill-icons/${name}.svg`)).text();
    // Firefox will not draw an SVG that has no size of its own.
    svg = svg.replace(/<svg([^>]*)>/, (_, attrs) => `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, "")} width="300" height="300">`);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const image = new Image();
    image.src = url;
    await image.decode();
    const c = canvas(300, 300);
    c.getContext("2d", { willReadFrequently: true }).drawImage(image, 0, 0, 300, 300);
    URL.revokeObjectURL(url);
    return c;
  } catch {
    return null;
  }
}

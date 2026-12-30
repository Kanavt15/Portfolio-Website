// Downloads the skill logos used by lib/data.js from Devicon at a pinned revision and
// records where each came from. Run: node scripts/download-skill-icons.mjs
import { createHash } from "node:crypto";
import { readdir, rm, writeFile } from "node:fs/promises";
import { skillGroups } from "../lib/data.js";

const COMMIT = "7330accdbc47e2dc0c19789a48533c4a3c50fe58";
const BASE = `https://raw.githubusercontent.com/devicons/devicon/${COMMIT}`;
const folder = new URL("../public/skill-icons/", import.meta.url);
const variants = { amazonwebservices: "original-wordmark" };

async function text(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  return response.text();
}

const names = [...new Set(skillGroups.flatMap((g) => g.items).map((s) => s.icon).filter(Boolean))].sort();
const icons = [];
for (let i = 0; i < names.length; i += 6)
  icons.push(
    ...(await Promise.all(
      names.slice(i, i + 6).map(async (name) => {
        const source = `${BASE}/icons/${name}/${name}-${variants[name] ?? "original"}.svg`;
        const svg = await text(source);
        if (!svg.includes("<svg") || /<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=\s*["']https?:/i.test(svg))
          throw new Error(`Unexpected SVG content: ${name}`);
        await writeFile(new URL(`${name}.svg`, folder), svg);
        return { file: `${name}.svg`, source, sha256: createHash("sha256").update(svg).digest("hex") };
      }),
    )),
  );

await writeFile(new URL("DEVICON-LICENSE.txt", folder), await text(`${BASE}/LICENSE`));
await writeFile(new URL("SOURCES.json", folder), JSON.stringify({ repo: "devicons/devicon", commit: COMMIT, icons }, null, 2) + "\n");

// Remove logos that are no longer listed as skills.
const keep = new Set([...icons.map((i) => i.file), "DEVICON-LICENSE.txt", "SOURCES.json"]);
for (const file of await readdir(folder)) if (!keep.has(file)) await rm(new URL(file, folder));
console.log(`Saved ${icons.length} logos.`);

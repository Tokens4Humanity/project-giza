// SPDX-License-Identifier: Apache-2.0
// Draws img/result.svg from results.json and the course heights. Deterministic.
// Usage: node experiments/lever-lines/figure.mjs
import fs from "node:fs";
import { levels } from "../../twin/model.js";
import { K } from "../../twin/whole/levers.js";

const here = new URL(".", import.meta.url);
const res = JSON.parse(fs.readFileSync(new URL("results.json", here)));
const later = res.addedAfterTheFirstResults;
const INK = "#1f2328", SOFT = "#5f6670", STONE = "#e4d6b4", JOINT = "#a8946a", BAD = "#a8321f", GOOD = "#1f6f4a", HALFWAY = "#c98a00";
const f = (v) => +v.toFixed(1);
const text = (x, y, s, { size = 14, fill = INK, anchor = "start", bold = false } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}" text-anchor="${anchor}"${bold ? ' font-weight="bold"' : ""}>${s}</text>`;
const line = (x1, y1, x2, y2, stroke, extra = "") => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" ${extra}/>`;

// Left: two real courses near 44.5 m, and a square core block of middle size (1.65 m2), to scale.
const i = 52, h1 = levels[i + 1] - levels[i], h2 = levels[i + 2] - levels[i + 1], block = Math.sqrt(1.65), M = 108;
function scene(title, say, colour, rise, joints, floor, id) {
  const edge = 150, d = K * rise * M, up = rise * M, wall = edge + d, b = block * M, bh = h1 * M, right = 360, bottom = floor + 58;
  // The face: treads of depth d and risers of height `up`, going up to the right.
  const outline = [[edge, bottom], [edge, floor], [wall, floor], [wall, floor - up], [wall + d, floor - up], [wall + d, floor - 2 * up], [right, floor - 2 * up], [right, bottom]];
  const points = outline.map((p) => p.map(f).join()).join(" ");
  const top = floor - Math.max(up, bh) - 16;
  let out = text(10, top - 26, title, { size: 15, bold: true }) + text(10, top - 7, say, { size: 14, fill: colour });
  out += `<clipPath id="${id}"><rect x="10" y="${f(floor - up - 8)}" width="${right - 10}" height="${f(bottom - floor + up + 8)}"/></clipPath>`;
  let stone = `<polygon points="${points}" fill="${STONE}" stroke="${JOINT}" stroke-width="1.5"/><clipPath id="${id}s"><polygon points="${points}"/></clipPath>`;
  for (const y of joints) stone += line(0, floor - y * M, right, floor - y * M, JOINT, `stroke-width="1" clip-path="url(#${id}s)"`);
  out += `<g clip-path="url(#${id})">${stone}</g>`;
  const x = wall - b, mid = wall - b / 2, cy = floor - bh / 2;
  out += `<rect x="${f(x)}" y="${f(floor - bh)}" width="${f(b)}" height="${f(bh)}" fill="${colour}" fill-opacity="0.22" stroke="${colour}" stroke-width="2"/>`;
  out += line(mid, cy, mid, floor + 24, colour, 'stroke-width="2" stroke-dasharray="4 3"') + `<circle cx="${f(mid)}" cy="${f(cy)}" r="5" fill="${colour}"/>`;
  out += line(edge, floor, edge, floor + 32, INK, 'stroke-width="1.5"');
  // The label goes on the side of the edge away from the dashed line.
  out += mid < edge ? text(edge + 8, floor + 30, "edge of the step", { size: 12, fill: SOFT }) : text(edge - 8, floor + 30, "edge of the step", { size: 12, fill: SOFT, anchor: "end" });
  return out;
}
const left = scene("One course for each step", "The middle is past the edge: it tips", BAD, h1, [0, -h1], 150, "one") +
  scene("Two courses for each step", "The middle is over the step: it stays", GOOD, h1 + h2, [h1, 0, -h1], 424, "two") +
  text(10, 502, "Side view of one face, to scale. Real courses near 45 m.", { size: 12, fill: SOFT });

// Right: draws done in 27 years against the most lines allowed.
const caps = later.lineCaps, X0 = 452, X1 = 772, Y0 = 426, Y1 = 96, top = 250;
const x = (n) => X0 + ((Math.log2(n) - 1) / 4) * (X1 - X0), y = (v) => Y0 - (v / top) * (Y0 - Y1);
const other = Math.max(...Object.entries(res.full).filter(([k]) => k !== "levers").map(([, v]) => v.in27));
const width = later.rampWidthAtHandoverM.p50, fit = width / res.lineSpacingM.p50;
const first = later.fewestLinesWithSurvives, need = caps.find((c) => c.lines === first).faceWidthNeededM.p50;
let right = text(400, 22, `Sets of ${res.draws} finished within 27 years`, { size: 15, bold: true });
right += text(400, 41, "with at most this many lever lines", { size: 14 }) + text(400, 60, "(added after the first results)", { size: 12, fill: SOFT });
for (let v = 0; v <= top; v += 50) right += line(X0 - 8, y(v), X1, y(v), "#e3e5e8") + text(X0 - 14, y(v) + 4, v, { size: 12, fill: SOFT, anchor: "end" });
for (const c of caps) right += text(x(c.lines), Y0 + 18, c.lines, { size: 12, fill: SOFT, anchor: "middle" });
right += text((X0 + X1) / 2, Y0 + 40, "Most lever lines at any height", { size: 13, anchor: "middle" });
right += line(X0 - 8, y(other), X1, y(other), INK, 'stroke-width="1.5" stroke-dasharray="7 4"');
right += text(X1, y(other) + 16, `best other way up: ${other}`, { size: 12, anchor: "end" });
right += line(x(fit), Y0, x(fit), y(150), SOFT, 'stroke-width="1.5" stroke-dasharray="3 3"');
right += text(X0, y(178), `A typical ramp, ${width} m wide,`, { size: 12, fill: SOFT }) + text(X0, y(178) + 15, `has room for about ${Math.round(fit)} lines`, { size: 12, fill: SOFT });
right += `<polyline points="${caps.map((c) => `${f(x(c.lines))},${f(y(c.levers.in27))}`).join(" ")}" fill="none" stroke="${SOFT}" stroke-width="1.5"/>`;
const COLOUR = { "the lead survives": GOOD, "the lead is weakened": HALFWAY, "the lead is lost": BAD };
for (const c of caps) {
    right += `<circle cx="${f(x(c.lines))}" cy="${f(y(c.levers.in27))}" r="5.5" fill="${COLOUR[c.verdict]}"/>`;
}
const at = caps.find((c) => c.lines === first);
right += text(x(first) + 12, y(at.levers.in27) + 12, `${first} lines, about ${Math.round(need)} m`, { size: 13, fill: GOOD, bold: true });
right += text(x(first) + 12, y(at.levers.in27) + 28, "fewest tested that", { size: 12, fill: GOOD });
right += text(x(first) + 12, y(at.levers.in27) + 42, "keep the lead", { size: 12, fill: GOOD });
right += text(X1, y(res.full.levers.in27) - 12, `no limit: ${res.full.levers.in27}`, { size: 12, anchor: "end" });
for (const [cx, colour, label] of [[458, GOOD, "lead kept"], [548, HALFWAY, "lead weakened"], [666, BAD, "lead lost"]])
  right += `<circle cx="${cx}" cy="80" r="5" fill="${colour}"/>` + text(cx + 10, 84, label, { size: 12 });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 510" width="800" height="510" font-family="Helvetica, Arial, sans-serif" role="img" aria-label="A block on a one course step tips, and on a two course step it stays. ${first} lever lines is the fewest tested that keeps the lead of ramp then levers, 7 weakens it, and 6 or fewer lose it.">
<rect width="800" height="510" fill="#ffffff"/>
${left}
${right}
</svg>
`;
fs.mkdirSync(new URL("img", here), { recursive: true });
fs.writeFileSync(new URL("img/result.svg", here), svg);

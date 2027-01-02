// SPDX-License-Identifier: Apache-2.0
// Usage: node experiments/whole-build/study.mjs [draws] [first part] [last part], then study.mjs extra, levers or after
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { audit } from "../../twin/whole/audit.js";
import { simulate, random, value, FIXED, PROPOSALS } from "../../twin/whole/engine.js";

const here = new URL(".", import.meta.url);
export const inputs = JSON.parse(fs.readFileSync(new URL("inputs.json", here))).inputs;
export const SEED = 4500;
export function draws(n) {
  const rnd = random(SEED);
  return Array.from({ length: n }, (_, id) => ({ id, p: Object.fromEntries(inputs.map((i) => [i.id, value(i, rnd())])) }));
}
const VARIANTS = { noReturn: { noReturn: true }, noRamps: { noRamps: true }, noEnds: { noPrep: true, noFinish: true },
  nothing: { noReturn: true, noRamps: true, noPrep: true, noFinish: true } };
const round = (x, d = 3) => (Number.isFinite(x) ? +x.toFixed(d) : null);

export function job({ kind, id, p, what }) {
  const seed = SEED + id;
  if (what === "base") {
    const r = simulate(kind, p, { seed, bindAt: true });
    const zones = Array.from({ length: 15 }, () => new Array(10).fill(0));
    r.bindAt.forEach((row, i) => row.forEach((v, j) => (zones[Math.min(14, Math.floor(r.courses[i].z / 10))][j] += v)));
    return { kind, id, what, years: round(r.years), last: round(r.lastStone), summit: round(r.summit), limit: round(r.limit, 1),
      fill: Math.round(r.fill), rock: Math.round(r.rockCut), idle: round(r.people.idle / r.people.roster), zones,
      roster: Math.round(r.people.roster), tally: r.tally.map((x) => Math.round(x)), voyage: round(r.trip.days, 2) };
  }
  if (what === "crew") {
    // Smallest roster, 500 to 100,000, that is done in 20 years. More people do not always help.
    const ok = (people) => simulate(kind, { ...p, people }, { seed, maxYears: 20 }).years <= 20;
    let lo = 500, hi = 100000;
    if (!ok(hi)) return { kind, id, what, people: null };
    while (hi / lo > 1.05) { const m = Math.sqrt(lo * hi); ok(m) ? (hi = m) : (lo = m); }
    return { kind, id, what, people: Math.round(hi) };
  }
  return { kind, id, what, years: round(simulate(kind, p, { ...VARIANTS[what], seed }).years) };
}

// Added after the first results. Lanes, ramps, boats and crews were choices, so take the best design for each draw.
export const GOOD = { openLanes: 16, openHeight: 17, starts: 4, boats: 30, barges: 40, tracks: 16 };
export const DESIGNS = {
  straight: [2, 4, 6, 8, 12].map((lanes) => ({ lanes })), wrap: [{}], edge: [{}],
  internal: [30, 50].map((handover) => ({ lanes: 8, handover })),
  levers: [4, 8, 12].flatMap((lanes) => [30, 50].map((handover) => ({ lanes, handover }))),
};
function choices(id, p) {
  const out = [], seed = SEED + id;
  for (const kind of PROPOSALS) for (const crew of ["drawn", 40000]) for (const closeUp of ["wrap", "edge", "internal"].includes(kind) ? [false, true] : [false]) {
    let years = Infinity, design = null;
    for (const d of DESIGNS[kind]) {
      const y = simulate(kind, { ...p, ...GOOD, ...d, people: crew === "drawn" ? p.people : crew }, { seed, closeUp }).years;
      if (y < years) [years, design] = [y, d];
    }
    out.push({ kind, id, what: "choices", crew, closeUp, years: round(years), design });
  }
  return out;
}
function books(id, p) {
  return PROPOSALS.map((kind) => {
    const r = simulate(kind, p, { seed: SEED + id, log: true }), a = audit(r.log, Number.isFinite(r.years) ? { blocks: r.blocks, fill: r.fill } : null);
    return { kind, id, what: "audit", postings: a.postings, problems: a.problems.length };
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === "extra") {
  const dir = process.env.OUT ?? fileURLToPath(new URL("raw", here)), out = [];
  for (const { id, p } of draws(100)) out.push(...choices(id, p), ...(id < 20 ? books(id, p) : []));
  fs.writeFileSync(`${dir}/extra.jsonl`, out.map((r) => JSON.stringify(r)).join("\n") + "\n");
} else if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === "levers") {
  // Slower levers, on 40 draws.
  for (const times of [1, 3, 6]) {
    FIXED.liftSeconds = 220 * times;
    const y = draws(40).map(({ id, p }) => simulate("levers", p, { seed: SEED + id }).years).sort((a, b) => a - b);
    console.log(`${times} times the lift time: middle ${y[20].toFixed(1)} years, ${y.filter((v) => v <= 20).length} of 40 in 20 years`);
  }
} else if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === "after") {
  // Three questions from a review of the results.
  const sorted = (a) => a.sort((x, y) => x - y), years = (kind, change) => sorted(draws(40).map(({ id, p }) => simulate(kind, { ...p, ...change }, { seed: SEED + id }).years));
  const dug = sorted(draws(100).map(({ id, p }) => simulate("straight", p, { seed: SEED + id }).dug / 1e6));
  console.log(`rock dug only for fill, straight ramp, 100 draws: ${[10, 50, 90].map((i) => dug[i].toFixed(1)).join(", ")} million m3 (10th, middle, 90th)`);
  for (const kind of PROPOSALS) console.log(`${kind}: middle ${years(kind, {})[20].toFixed(1)} years as drawn, ${years(kind, { hours: 10, rest: 1 })[20].toFixed(1)} with a 10-hour day and one rest day in ten (40 draws)`);
  console.log(`internal ramp taking over at 49 m, a third of the height: middle ${years("internal", { handover: 48.9 })[20].toFixed(1)} years (40 draws)`);
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Runs in parts of 20 draws, so it can stop and resume. `node study.mjs 500 0 25` does all 25.
  const n = +(process.argv[2] ?? 500), size = 20, from = +(process.argv[3] ?? 0), to = +(process.argv[4] ?? Math.ceil(n / size));
  const all = draws(n), dir = process.env.OUT ?? fileURLToPath(new URL("raw", here));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/draws.jsonl`, all.map((r) => JSON.stringify(r)).join("\n") + "\n");
  for (let part = from; part < to; part++) {
    const file = `${dir}/part-${String(part).padStart(2, "0")}.jsonl`, out = [];
    if (fs.existsSync(file)) continue;
    // The first 100 draws also get the leave-out runs and the search for the smallest roster.
    for (const d of all.slice(part * size, (part + 1) * size)) for (const kind of PROPOSALS)
      for (const what of ["base", ...(d.id < 100 ? [...Object.keys(VARIANTS), "crew"] : [])]) out.push(job({ ...d, kind, what }));
    fs.writeFileSync(file, out.map((r) => JSON.stringify(r)).join("\n") + "\n");
  }
}

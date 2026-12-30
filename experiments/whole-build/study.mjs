// SPDX-License-Identifier: Apache-2.0
// Usage: node experiments/whole-build/study.mjs [draws] [first part] [last part]
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { simulate, random, value, PROPOSALS } from "../../twin/whole/engine.js";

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

function job({ kind, id, p, what }) {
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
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

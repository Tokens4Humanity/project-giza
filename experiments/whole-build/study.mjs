// SPDX-License-Identifier: Apache-2.0
// Usage: node experiments/whole-build/study.mjs [draws] [workers]
import fs from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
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
    const ok = (people) => simulate(kind, { ...p, people }, { seed }).years <= 20;
    let lo = 500, hi = 100000;
    if (!ok(hi)) return { kind, id, what, people: null };
    while (hi / lo > 1.05) { const m = Math.sqrt(lo * hi); ok(m) ? (hi = m) : (lo = m); }
    return { kind, id, what, people: Math.round(hi) };
  }
  return { kind, id, what, years: round(simulate(kind, p, { ...VARIANTS[what], seed }).years) };
}

if (!isMainThread && workerData?.study) {
  parentPort.on("message", (j) => (j ? parentPort.postMessage(job(j)) : process.exit(0)));
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +(process.argv[2] ?? 500), workers = +(process.argv[3] ?? 3), all = draws(n), jobs = [];
  const part = Math.min(n, 100);
  for (const d of all) for (const kind of PROPOSALS) jobs.push({ ...d, kind, what: "base" });
  for (const what of Object.keys(VARIANTS)) for (const d of all.slice(0, part)) for (const kind of PROPOSALS) jobs.push({ ...d, kind, what });
  for (const d of all.slice(0, part)) for (const kind of PROPOSALS) jobs.push({ ...d, kind, what: "crew" });
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: workers }, () => new Promise((done, fail) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { study: true } });
    const give = () => { if (next < jobs.length) w.postMessage(jobs[next++]); else { w.postMessage(null); } };
    w.on("message", (r) => { out.push(r); if (out.length % 500 === 0) console.error(`${out.length} of ${jobs.length}`); give(); });
    w.on("error", fail); w.on("exit", done); give();
  })));
  const order = (r) => [r.what, r.id, PROPOSALS.indexOf(r.kind)];
  out.sort((a, b) => { const x = order(a), y = order(b); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1] || x[2] - y[2]; });
  const dir = process.env.OUT ?? fileURLToPath(new URL("raw/", here));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/runs.jsonl`, out.map((r) => JSON.stringify(r)).join("\n") + "\n");
  fs.writeFileSync(`${dir}/draws.jsonl`, all.map((r) => JSON.stringify(r)).join("\n") + "\n");
}

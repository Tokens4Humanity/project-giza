// SPDX-License-Identifier: Apache-2.0
// Lever lines on the faces: runs 1 to 5 of PLAN.md.
// Usage: node experiments/lever-lines/study.mjs [draws | probe | run | audit | after], then summary.mjs
//   draws  all 500 inputs as JSON lines, to stdout
//   probe  stages, lines, interval and left-out stones for 20 draws at five heights, to stdout
//   run    all runs on 4 processes, in parts of 20 draws, so it can stop and resume
//   audit  ledger audit with full rules, ten draws and five proposals
//   after  added after the first results: line caps, inputs at their worst end, and best layouts
import fs from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { audit } from "../../twin/whole/audit.js";
import { courses, random, route, side, simulate, value, PROPOSALS } from "../../twin/whole/engine.js";
import { K, strips } from "../../twin/whole/levers.js";
import { draws as published, DESIGNS, GOOD } from "../whole-build/study.mjs";

const here = new URL(".", import.meta.url);
export const inputs = JSON.parse(fs.readFileSync(new URL("inputs.json", here))).inputs;
export const SEED = 4501;
export const N = 500;
// The published draws, plus the new inputs from their own stream.
export function draws(n) {
  const rnd = random(SEED);
  return published(n).map(({ id, p }) => ({ id, p: { ...p, ...Object.fromEntries(inputs.map((i) => [i.id, value(i, rnd())])) } }));
}
export const FULL = { S: true, G: true, D: true, U: true, O: true };
// Rules added one at a time, then full without each, then two other ways to run the lines.
export const STEPS = ["S", "SG", "SGD", "SGDU", "SGDUO"];
export const LEFT_OUT = ["S", "G", "D", "U", "O"];
export const rules = (letters) => Object.fromEntries([...letters].map((x) => [x, true]));
// Lift times use their own seed, made from the draw.
export const leverOpt = (id, flags, cache) => ({ ...flags, seed: SEED * 1000 + id, cache });
export const HEIGHTS = [60, 80, 100, 120, 140];

const round = (x, d = 3) => (Number.isFinite(x) ? +x.toFixed(d) : null);

function run(kind, id, p, what, levers) {
  const r = simulate(kind, p, { seed: 4500 + id, ...(levers ? { levers } : {}) });
  return {
    kind, id, what, years: round(r.years), last: round(r.lastStone), summit: round(r.summit), limit: round(r.limit, 1),
    fill: Math.round(r.fill), rock: Math.round(r.rockCut), idle: round(r.people.idle / r.people.roster), infill: r.infill,
    bind: Array.from(r.bindDays), onLines: r.onLines && { days: r.onLines.days, mean: round(r.onLines.personDays / (r.onLines.days || 1), 1), peak: round(r.onLines.peak, 1), held: r.onLines.held },
  };
}

// The lever rules of ramp then levers for one draw, without the ledger.
export function leverWay(p, id, flags = FULL, cache = {}) {
  const cs = courses(p), way = route("levers", p, cs, { seed: 4500 + id, levers: leverOpt(id, flags, cache) });
  return { cs, way, w: way.rules };
}
const leftOut = (p, w, cs, sizes, n) => {
  const faces = cs.reduce((a, c) => a + side(c.mid) * c.h, 0);
  const core = strips(w.heights.slice(0, n), w.faceWidths.slice(0, n), sizes).reduce((a, v) => a + v, 0);
  // Casing before rounding to blocks, half of it on the two lever faces.
  const casing = cs.slice(w.first, w.first + n).reduce((a, c) => a + Math.min((p.casing * side(c.mid) * c.h) / faces, (c.gross - c.rock) * 0.9) / 2, 0);
  return [round(core, 2), round(casing, 2)];
};

export function probe(n = 20) {
  const out = [];
  for (const { id, p } of draws(n)) {
    const { cs, way, w } = leverWay(p, id);
    for (const z of HEIGHTS) {
      // The chain climbs every course that starts below z. The block is a core block of the next course.
      const dest = cs.find((c) => c.z >= z), chain = w.chain(z, dest.coreMass), m = chain.sizes.reduce((a, v) => a + v, 0);
      const [leftCore, leftCasing] = leftOut(p, w, cs, chain.sizes, m);
      const [leftCoreAll, leftCasingAll] = leftOut(p, w, cs, w.faces, w.heights.length);
      out.push({
        id, z, limit: round(way.limit, 3), courses: m, stages: chain.sizes.length, sizes: chain.sizes, lines: w.lines(z), linesAtCourse: w.lines(dest.z),
        mass: round(dest.coreMass, 4), interval: round(chain.interval, 2), time: round(chain.up, 2), slowest: round(chain.slow, 2), sum: round(chain.sum, 2),
        se: round(chain.se, 2), leftCore, leftCasing, leftCoreAll, leftCasingAll,
      });
    }
  }
  return out;
}

// Stages, spacing, waiting and timber for one draw. Timber is counted, not charged.
export function geometry(id, p, cache) {
  const { cs, way, w } = leverWay(p, id, FULL, cache);
  const above = cs.slice(w.first);
  const sizes = {};
  for (const s of w.faces) sizes[s] = (sizes[s] ?? 0) + 1;
  let busiest = { positions: 0 };
  for (const c of cs) {
    if (!(c.z > way.limit)) continue;
    const n = above.filter((q) => q.z < c.z).length;
    const stages = w.sizesFor(n).length, lines = w.lines(c.z);
    if (stages * lines > busiest.positions) busiest = { positions: stages * lines, stages, lines, z: round(c.z, 1) };
  }
  const heights = HEIGHTS.map((z) => {
    const c = cs.find((q) => q.z >= z), x = w.chain(z, c.coreMass);
    return { z, stages: x.sizes.length, lines: w.lines(z), interval: round(x.interval, 1), slowest: round(x.slow, 1), time: round(x.up, 1), sum: round(x.sum, 1), se: round(x.se / (x.interval || 1), 5) };
  });
  const [core, casing] = leftOut(p, w, cs, w.faces, w.heights.length);
  return {
    kind: "levers", id, what: "geometry", block: round(w.block), spacing: round(w.spacing), margin: round(p.margin, 4), reach: round(p.reach), walk: round(p.walk), spread: round(p.spread),
    // A square block rests with its middle on the step of a single course.
    midOnStep: round(above.filter((c) => K * c.h >= w.block / 2).length / above.length, 5), courses: above.length,
    sizes, linesAtHandover: w.lines(way.limit), busiest, heights, leftCore: Math.round(core), leftCasing: Math.round(casing),
  };
}

export function jobs({ id, p }) {
  const out = [], cache = {};
  for (const kind of PROPOSALS) {
    out.push(run(kind, id, p, "published"));
    for (const s of STEPS) out.push(run(kind, id, p, s, leverOpt(id, rules(s), cache)));
  }
  if (id < 100) for (const x of LEFT_OUT) out.push(run("levers", id, p, `without ${x}`, leverOpt(id, { ...FULL, [x]: false }, cache)));
  out.push(run("levers", id, p, "over the ramp", leverOpt(id, { ...FULL, overRamp: true }, cache)));
  out.push(run("levers", id, p, "human chain", leverOpt(id, { ...FULL, chain: true }, cache)));
  out.push(geometry(id, p, cache));
  return out;
}

// Added after the first results. How many lines does the lead need?
export const CAPS = [2, 3, 4, 5, 6, 7, 8, 12, 16, 24, 32];
// Each new input at the end of its range that is worst for the levers (all are the high end), then all four.
export const WORST = {
  ...Object.fromEntries(inputs.map((i) => [`worst ${i.id}`, { [i.id]: i.high }])),
  "worst all four": Object.fromEntries(inputs.map((i) => [i.id, i.high])),
};
// The threshold without rule O.
export const NO_O = { "no O, over the ramp": { overRamp: true }, "no O, cap 6": { cap: 6 } };
// Full rules with a change to the inputs or the flags, ramp then levers only.
function variant(id, p, what, flags, cache) {
  const r = simulate("levers", p, { seed: 4500 + id, levers: leverOpt(id, flags, cache) });
  return { kind: "levers", id, what: "variant", name: what, years: round(r.years), last: round(r.lastStone) };
}
function capped({ id, p }) {
  const cache = {};
  const caps = CAPS.map((cap) => {
    const r = simulate("levers", p, { seed: 4500 + id, levers: leverOpt(id, { ...FULL, cap }, cache) });
    const o = r.onLines;
    return {
      kind: "levers", id, what: "cap", cap, years: round(r.years), last: round(r.lastStone), infill: r.infill, days: o.days, full: o.full, held: o.held,
      spacing: round(r.way.rules.spacing), rampWidth: round(r.way.width(r.limit)),
    };
  });
  return [
    ...caps,
    ...Object.entries(WORST).map(([what, change]) => variant(id, { ...p, ...change }, what, FULL, cache)),
    ...Object.entries(NO_O).map(([what, change]) => variant(id, p, what, { ...FULL, ...change, O: false }, cache)),
  ];
}

// Added after the first results. The best layout for each draw, as in the whole-build 'extra' run, with full rules.
function layouts({ id, p }) {
  const cache = {}, out = [];
  for (const [kind, way] of [["levers", "over the ramp"], ["levers", "two faces"], ["straight", "two faces"], ["wrap", "two faces"], ["edge", "two faces"]])
    for (const crew of ["drawn", 40000]) for (const closeUp of kind === "wrap" || kind === "edge" ? [false, true] : [false]) {
      let best = null, design = null;
      for (const d of DESIGNS[kind]) {
        const levers = leverOpt(id, { ...FULL, overRamp: way === "over the ramp" }, cache);
        const r = simulate(kind, { ...p, ...GOOD, ...d, people: crew === "drawn" ? p.people : crew }, { seed: 4500 + id, closeUp, levers });
        if (!best || r.years < best.years) [best, design] = [r, d];
      }
      const o = best.onLines;
      out.push({ kind, id, what: "layout", way, crew, closeUp, design, years: round(best.years), last: round(best.lastStone), infill: best.infill, days: o.days, full: o.full, held: o.held });
    }
  return out;
}
export const afterJobs = (d) => [...capped(d), ...(d.id < 100 ? layouts(d) : [])];

export function audits(n = 10) {
  const out = [];
  for (const { id, p } of draws(n)) {
    const cache = {};
    for (const kind of PROPOSALS) {
      // No limit of 100 years here, so that every stone can be placed.
      const r = simulate(kind, p, { seed: 4500 + id, log: true, maxYears: 1000, levers: leverOpt(id, FULL, cache) });
      const done = Number.isFinite(r.years), a = audit(r.log, done ? { blocks: r.blocks, fill: r.fill } : null);
      out.push({ kind, id, what: "audit", years: round(r.years), allPlaced: done && r.blocks.every((v, k) => r.placed[k] === v), postings: a.postings, problems: a.problems });
    }
  }
  return out;
}

const raw = () => process.env.OUT ?? fileURLToPath(new URL("raw", here));
const lines = (rows) => rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
const SIZE = 20;

async function main(cmd = "run", a, b) {
  if (cmd === "draws") return process.stdout.write(lines(draws(N)));
  if (cmd === "probe") return process.stdout.write(lines(probe()));
  fs.mkdirSync(raw(), { recursive: true });
  if (cmd === "audit") {
    const rows = audits();
    fs.writeFileSync(`${raw()}/audit.jsonl`, lines(rows));
    return console.log(`${rows.length} ledgers, ${rows.reduce((s, r) => s + r.postings, 0)} postings, ${rows.reduce((s, r) => s + r.problems.length, 0)} problems, ${rows.filter((r) => !r.allPlaced).length} not fully placed`);
  }
  if (cmd === "worker" || cmd === "after-worker") {
    const all = draws(N), [prefix, work] = cmd === "worker" ? ["part", jobs] : ["after", afterJobs];
    for (let part = +a; part < Math.ceil(N / SIZE); part += +b) {
      const file = `${raw()}/${prefix}-${String(part).padStart(2, "0")}.jsonl`;
      if (fs.existsSync(file)) continue;
      fs.writeFileSync(`${file}.tmp`, lines(all.slice(part * SIZE, (part + 1) * SIZE).flatMap(work)));
      fs.renameSync(`${file}.tmp`, file);
      console.log(`${prefix} ${part} done`);
    }
    return;
  }
  if (cmd !== "run" && cmd !== "after") throw new Error(`unknown command ${cmd}`);
  const workers = +(a ?? 4), me = fileURLToPath(import.meta.url);
  await Promise.all(Array.from({ length: workers }, (_, i) => new Promise((ok, no) =>
    spawn(process.execPath, [me, cmd === "run" ? "worker" : "after-worker", i, workers], { stdio: "inherit" }).on("exit", (code) => (code ? no(new Error(`worker ${i} failed`)) : ok())))));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(...process.argv.slice(2));

// SPDX-License-Identifier: Apache-2.0
// Turns the raw runs into results.json, runs.csv and variants.csv.
// Usage: node experiments/lever-lines/summary.mjs [folder with the raw runs]
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { BIND, FIXED, PROPOSALS } from "../../twin/whole/engine.js";
import { DESIGNS } from "../whole-build/study.mjs";
import { CAPS, HEIGHTS, LEFT_OUT, N, NO_O, SEED, STEPS, WORST } from "./study.mjs";

const here = fileURLToPath(new URL(".", import.meta.url)), raw = process.argv[2] ?? `${here}raw`;
const read = (f) => fs.readFileSync(f, "utf8").trim().split("\n").map(JSON.parse);
const rows = fs.readdirSync(raw).filter((f) => /^part-\d+\.jsonl$/.test(f)).sort().flatMap((f) => read(`${raw}/${f}`));
rows.sort((a, b) => a.id - b.id || PROPOSALS.indexOf(a.kind) - PROPOSALS.indexOf(b.kind));
const by = new Map(rows.map((r) => [`${r.what}|${r.kind}|${r.id}`, r])), row = (what, kind, id) => by.get(`${what}|${kind}|${id}`);
const ids = [...new Set(rows.map((r) => r.id))];
if (ids.length !== N) throw new Error(`${ids.length} draws of ${N} are done`);
const inf = (y) => y ?? Infinity;
const q = (list, f) => { const a = [...list].sort((x, y) => x - y), i = f * (a.length - 1), lo = a[Math.floor(i)], hi = a[Math.ceil(i)]; return lo === hi || !Number.isFinite(hi) ? hi : lo + (hi - lo) * (i % 1); };
const r = (x, d = 2) => (Number.isFinite(x) ? +x.toFixed(d) : null);
const spread = (list, d = 2) => ({ p10: r(q(list, 0.1), d), p50: r(q(list, 0.5), d), p90: r(q(list, 0.9), d) });
const total = (list) => list.reduce((a, v) => a + v, 0);

// Years for each proposal, and in how many draws it is strictly the fastest.
function table(list, get) {
  const out = {};
  for (const k of PROPOSALS) {
    const y = list.map((id) => inf(get(k, id)));
    out[k] = {
      ...spread(y), in20: y.filter((v) => v <= 20).length, in27: y.filter((v) => v <= 27).length,
      fastest: list.filter((id, i) => PROPOSALS.every((o) => o === k || y[i] < inf(get(o, id)))).length,
    };
  }
  return out;
}
function verdict(t, n) {
  const fastest = t.levers.fastest > n / 2, most = PROPOSALS.every((k) => k === "levers" || t.levers.in27 > t[k].in27);
  return { fastestInMoreThanHalf: fastest, mostIn27: most, verdict: fastest && most ? "the lead survives" : !fastest && !most ? "the lead is lost" : "the lead is weakened" };
}

// Check 1. Published rules must repeat the published table exactly.
const saved = fs.readFileSync(new URL("../whole-build/runs.csv", import.meta.url), "utf8").trim().split("\n").slice(1).map((x) => x.split(","));
const same = (a, b) => (b === ">100" ? a === null : a !== null && +a === +b);
const check1 = { compared: saved.length, mismatches: 0 };
for (const [id, kind, years, last, summit, fill, rock, idle] of saved) {
  const x = row("published", kind, +id);
  if (!(same(x.years, years) && same(x.last, last) && same(x.summit, summit) && x.fill === +fill && x.rock === +rock && x.idle === +idle)) check1.mismatches++;
}

const names = ["published", ...STEPS];
const steps = Object.fromEntries(names.map((s) => [s, table(ids, (k, id) => row(s, k, id).years)]));
const fullYears = (k, id) => row("SGDUO", k, id).years;
// Lever variants stand against the other four with full rules.
const against = (what, list) => table(list, (k, id) => (k === "levers" ? row(what, k, id).years : fullYears(k, id)));
const first100 = ids.filter((id) => id < 100);
const leaveOut = { full: table(first100, fullYears) };
for (const x of LEFT_OUT) leaveOut[`without ${x}`] = against(`without ${x}`, first100);
const leave = Object.fromEntries(Object.entries(leaveOut).map(([w, t]) => [w, { levers: t.levers, othersBestIn27: Math.max(...PROPOSALS.filter((k) => k !== "levers").map((k) => t[k].in27)), ...verdict(t, first100.length) }]));
const ways = Object.fromEntries(["over the ramp", "human chain"].map((w) => { const t = against(w, ids); return [w, { levers: t.levers, ...verdict(t, ids.length) }]; }));

// Check 6. S, D and U must never make the middle draw faster.
const check6 = {};
for (const [rule, before, after] of [["S", "published", "S"], ["D", "SG", "SGD"], ["U", "SGD", "SGDU"]])
  check6[rule] = Object.fromEntries(PROPOSALS.map((k) => {
    const a = steps[before][k].p50, b = steps[after][k].p50, d = ids.map((id) => inf(row(after, k, id).years) - inf(row(before, k, id).years)).filter(Number.isFinite);
    return [k, { middleBefore: a, middleAfter: b, middleNotFaster: inf(b) >= inf(a), drawsFaster: d.filter((v) => v < 0).length, mostFasterDays: r(Math.max(0, -Math.min(...d)) * 365, 0) }];
  }));
check6.leftOutOf100 = Object.fromEntries(["S", "D", "U"].map((x) => [x, { without: leave[`without ${x}`].levers.p50, full: leave.full.levers.p50, fullNotFaster: inf(leave.full.levers.p50) >= inf(leave[`without ${x}`].levers.p50) }]));

const audits = fs.existsSync(`${raw}/audit.jsonl`) ? read(`${raw}/audit.jsonl`) : [];
const check2 = { ledgers: audits.length, postings: total(audits.map((a) => a.postings)), problems: total(audits.map((a) => a.problems.length)), notFullyPlaced: audits.filter((a) => !a.allPlaced).length, over100Years: audits.filter((a) => a.years > 100).length };

const geo = ids.map((id) => row("geometry", "levers", id));
const sizes = {};
for (const g of geo) for (const [s, n] of Object.entries(g.sizes)) sizes[s] = (sizes[s] ?? 0) + n;
const stageCount = total(Object.values(sizes));
const atHeight = HEIGHTS.map((z, i) => {
  const h = geo.map((g) => g.heights[i]);
  return {
    z, stages: spread(h.map((x) => x.stages), 0), lines: spread(h.map((x) => x.lines), 0),
    intervalSeconds: spread(h.map((x) => x.interval), 0), slowestStageSeconds: spread(h.map((x) => x.slowest), 0),
    intervalPenalty: spread(h.map((x) => x.interval / x.slowest - 1), 3), timeUpPenalty: spread(h.map((x) => x.time / x.sum - 1), 3),
    hoursUpTheLine: spread(h.map((x) => x.time / 3600), 2), relativeSamplingError: { middle: r(q(h.map((x) => x.se), 0.5), 5), worst: r(q(h.map((x) => x.se), 1), 5) },
  };
});

const onLines = Object.fromEntries(PROPOSALS.map((k) => {
  const l = ids.map((id) => row("SGDUO", k, id).onLines).filter((o) => o && o.days);
  return [k, l.length ? { draws: l.length, meanPeople: spread(l.map((o) => o.mean), 0), peakPeople: spread(l.map((o) => o.peak), 0), shareOfLineDaysHeldByLines: r(total(l.map((o) => o.held)) / total(l.map((o) => o.days)), 5) } : { draws: 0 }];
}));
const binds = Object.fromEntries(["published", "SGDUO"].map((s) => [s, Object.fromEntries(PROPOSALS.map((k) => {
  const sum = BIND.map((_, j) => total(ids.map((id) => row(s, k, id).bind[j]))), all = total(sum);
  return [k, Object.fromEntries(BIND.map((b, j) => [b, r(sum[j] / all, 3)]).filter((x) => x[1] >= 0.001))];
}))]));

// Timber on the faces at the busiest time, counted and not charged. Every dimension is assumed.
const TIMBER = {
  leversPerLineAndStage: [2, 4], leverLengthM: [3, 4], leverSectionM: [0.1, 0.15],
  supportsPerLineAndStage: [2, 4], supportStackM3: [0.1, 0.3],
};
const perPosition = [0, 1].map((i) => TIMBER.leversPerLineAndStage[i] * TIMBER.leverLengthM[i] * TIMBER.leverSectionM[i] ** 2 + TIMBER.supportsPerLineAndStage[i] * TIMBER.supportStackM3[i]);
const positions = geo.map((g) => g.busiest.positions);
const timber = {
  assumed: TIMBER, m3PerLineAndStage: perPosition.map((v) => r(v, 3)),
  busiestLineStages: spread(positions, 0), stagesThen: spread(geo.map((g) => g.busiest.stages), 0), linesThen: spread(geo.map((g) => g.busiest.lines), 0), heightThen: spread(geo.map((g) => g.busiest.z), 0),
  levers: { low: Math.round(q(positions, 0.1) * TIMBER.leversPerLineAndStage[0]), middle: [0, 1].map((i) => Math.round(q(positions, 0.5) * TIMBER.leversPerLineAndStage[i])), high: Math.round(q(positions, 0.9) * TIMBER.leversPerLineAndStage[1]) },
  m3: { low: Math.round(q(positions, 0.1) * perPosition[0]), middle: perPosition.map((v) => Math.round(q(positions, 0.5) * v)), high: Math.round(q(positions, 0.9) * perPosition[1]) },
  handToHandCrewPeople: spread(positions.map((v) => v * FIXED.leverTeam), 0),
};

const results = {
  draws: ids.length, seed: 4500, newSeed: SEED,
  verdict: verdict(steps.SGDUO, ids.length), full: steps.SGDUO, steps, leaveOut: leave, otherWaysToRunTheLines: ways,
  check1, check2, check6,
  midOnStepSingleCourse: spread(geo.map((g) => g.midOnStep), 4),
  stageSizeShare: Object.fromEntries(Object.entries(sizes).map(([s, n]) => [s, r(n / stageCount, 4)])),
  lineSpacingM: spread(geo.map((g) => g.spacing)), linesAtHandover: spread(geo.map((g) => g.linesAtHandover), 0), atHeight,
  leftOut: { coreM3: spread(geo.map((g) => g.leftCore), 0), casingM3: spread(geo.map((g) => g.leftCasing), 0), blocksLevers: spread(ids.map((id) => row("SGDUO", "levers", id).infill), 0) },
  onLines, binds, timber,
};
// Added after the first results: a cap on the number of lines, and the best layout for each draw.
const later = fs.readdirSync(raw).filter((f) => /^after-\d+\.jsonl$/.test(f)).sort().flatMap((f) => read(`${raw}/${f}`));
later.sort((a, b) => a.id - b.id);
const LABEL = "added after the first results";
if (later.length) {
  const dayShare = (l) => ({
    shareOfLiftingDaysLinesRanOut: r(total(l.map((x) => x.full)) / total(l.map((x) => x.days)), 4),
    shareOfLiftingDaysLinesStoppedTheNextStone: r(total(l.map((x) => x.held)) / total(l.map((x) => x.days)), 4),
  });
  const caps = CAPS.map((cap) => {
    const l = later.filter((x) => x.what === "cap" && x.cap === cap), at = new Map(l.map((x) => [x.id, x]));
    if (l.length !== N) throw new Error(`cap ${cap}: ${l.length} draws of ${N}`);
    const t = table(ids, (k, id) => (k === "levers" ? at.get(id).years : fullYears(k, id)));
    return {
      lines: cap, levers: t.levers, othersMostIn27: Math.max(...PROPOSALS.filter((k) => k !== "levers").map((k) => t[k].in27)), ...verdict(t, ids.length), ...dayShare(l),
      faceWidthNeededM: spread(l.map((x) => cap * x.spacing), 1), shareOfDrawsWhereItFitsTheRamp: r(l.filter((x) => cap * x.spacing <= x.rampWidth).length / l.length, 3),
    };
  });
  const variants = (names) => Object.fromEntries(Object.keys(names).map((w) => {
    const l = later.filter((x) => x.what === "variant" && x.name === w), at = new Map(l.map((x) => [x.id, x]));
    if (l.length !== N) throw new Error(`${w}: ${l.length} draws of ${N}`);
    const t = table(ids, (k, id) => (k === "levers" ? at.get(id).years : fullYears(k, id)));
    return [w, { levers: t.levers, othersMostIn27: Math.max(...PROPOSALS.filter((k) => k !== "levers").map((k) => t[k].in27)), ...verdict(t, ids.length) }];
  }));
  // Best layout: levers against the best of straight, wrap and edge, with or without teams closing up at corners.
  const best = new Map(later.filter((x) => x.what === "layout").map((x) => [`${x.id}|${x.kind}|${x.way}|${x.crew}|${x.closeUp}`, x]));
  const against100 = {};
  for (const way of ["over the ramp", "two faces"]) for (const crew of ["drawn", 40000]) for (const closeUp of [true, false]) {
    const others = (id) => [["straight", false], ["wrap", closeUp], ["edge", closeUp]].map(([k, c]) => [k, inf(best.get(`${id}|${k}|two faces|${crew}|${c}`).years)]);
    const mine = first100.map((id) => inf(best.get(`${id}|levers|${way}|${crew}|false`).years)), rest = first100.map(others);
    const count = (j, t) => rest.filter((o) => o[j][1] <= t).length;
    const most = (t) => Math.max(count(0, t), count(1, t), count(2, t));
    const mineIn = (t) => mine.filter((v) => v <= t).length;
    const fastest = mine.filter((v, i) => rest[i].every(([, o]) => v < o)).length;
    const first = fastest > first100.length / 2, top27 = mineIn(27) > most(27);
    against100[`lines ${way}, people ${crew}, ${closeUp ? "teams close up" : "no closing up"}`] = {
      in20: mineIn(20), in27: mineIn(27), fastest, othersMostIn20: most(20), othersMostIn27: most(27),
      verdict: first && top27 ? "the lead survives" : !first && !top27 ? "the lead is lost" : "the lead is weakened",
    };
  }
  const layouts = {};
  for (const x of later.filter((x) => x.what === "layout")) {
    const name = `${x.kind === "levers" ? `ramp then levers, ${x.way}` : x.kind}, people ${x.crew}${x.closeUp ? ", next team closes up" : ""}`;
    (layouts[name] ??= []).push(x);
  }
  results.addedAfterTheFirstResults = {
    note: "Exploratory. Added after the first results. These runs do not decide the verdict.",
    rampWidthAtHandoverM: spread(later.filter((x) => x.what === "cap" && x.cap === CAPS[0]).map((x) => x.rampWidth), 1),
    worstNewInputs: variants(WORST), withoutOpenFaces: variants(NO_O),
    layoutsTried: Object.fromEntries(Object.entries(DESIGNS).filter(([k]) => k !== "internal").map(([k, l]) => [k, l.length])),
    bestLayoutAgainstOtherWays: against100,
    lineCaps: caps, fewestLinesWithSurvives: caps.find((c) => c.verdict === "the lead survives")?.lines ?? null,
    bestLayoutFullRulesFirst100: Object.fromEntries(Object.entries(layouts).map(([name, l]) => {
      const years = l.map((x) => inf(x.years)), used = {};
      for (const x of l) used[JSON.stringify(x.design)] = (used[JSON.stringify(x.design)] ?? 0) + 1;
      return [name, { draws: l.length, ...spread(years), in20: years.filter((v) => v <= 20).length, in27: years.filter((v) => v <= 27).length, mostOften: Object.entries(used).sort((a, b) => b[1] - a[1])[0], ...dayShare(l) }];
    })),
  };
}
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
fs.writeFileSync(`${here}results.json`, JSON.stringify(sorted(results), null, 1) + "\n");

const y = (v) => v ?? ">100";
const main = [`draw,proposal,published,${STEPS.slice(0, -1).join(",")},full,full_last_stone_year,full_summit_year,ramp_m3,rock_cut_m3,full_idle_share,blocks_left_out`];
for (const id of ids) for (const k of PROPOSALS) {
  const f = row("SGDUO", k, id);
  main.push([id, k, ...names.map((s) => y(row(s, k, id).years)), y(f.last), y(f.summit), f.fill, f.rock, f.idle, f.infill].join());
}
fs.writeFileSync(`${here}runs.csv`, main.join("\n") + "\n");
// One row for each draw and one column for each other run, to keep the file small. Runs named "later-" were
// added after the first results. A best layout also has its lanes, and for levers where the ramp stops.
const short = { "over the ramp": "over-ramp", "human chain": "hand-chain", ...Object.fromEntries(LEFT_OUT.map((x) => [`without ${x}`, `no-${x}`])) };
const slug = (s) => s.replaceAll(",", "").replaceAll(" ", "-");
const columns = new Map(), put = (name, id, v) => {
  if (!columns.has(name)) columns.set(name, new Map());
  columns.get(name).set(id, v);
};
for (const x of rows) if (x.what in short) put(short[x.what], x.id, y(x.years));
for (const x of later) {
  if (x.what === "cap") put(`later-cap-${x.cap}`, x.id, y(x.years));
  else if (x.what === "variant") put(`later-${slug(x.name)}`, x.id, y(x.years));
  else {
    const way = x.kind === "levers" ? (x.way === "over the ramp" ? "ramp" : "faces") : x.kind;
    const name = `later-best-${way}-${x.crew}${x.closeUp ? "-closeup" : ""}`;
    put(name, x.id, y(x.years));
    if (x.design && Object.keys(x.design).length) put(`${name}-design`, x.id, [x.design.lanes, x.design.handover].filter((v) => v !== undefined).join("/"));
  }
}
fs.writeFileSync(`${here}variants.csv`, [["draw", ...columns.keys()].join(), ...ids.map((id) => [id, ...[...columns.values()].map((c) => c.get(id) ?? "")].join())].join("\n") + "\n");

console.log(JSON.stringify(results.verdict), "check1", JSON.stringify(check1), "check2", JSON.stringify(check2));
for (const s of names) for (const k of PROPOSALS) console.log(s, k, JSON.stringify(steps[s][k]));
for (const [w, v] of Object.entries(leave)) console.log(w, JSON.stringify(v));
console.log(JSON.stringify(ways));
if (later.length) {
  const a = results.addedAfterTheFirstResults;
  console.log(`${LABEL}: fewest lines with "survives": ${a.fewestLinesWithSurvives}, ramp width ${JSON.stringify(a.rampWidthAtHandoverM)}`);
  for (const c of a.lineCaps) console.log(JSON.stringify(c));
  for (const [n, v] of Object.entries(a.bestLayoutFullRulesFirst100)) console.log(n, JSON.stringify(v));
  for (const key of ["worstNewInputs", "withoutOpenFaces", "bestLayoutAgainstOtherWays"]) for (const [n, v] of Object.entries(a[key])) console.log(n, JSON.stringify(v));
}

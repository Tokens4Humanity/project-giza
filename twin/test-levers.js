// Lever lines on the faces: the checks of experiments/lever-lines/PLAN.md that fit in a quick test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { audit } from "./whole/audit.js";
import { middle, random, simulate, PROPOSALS } from "./whole/engine.js";
import { K, line, lineCount, lognormals, stageRises, stageSeconds, stages, strips } from "./whole/levers.js";
import { draws, inputs, FULL, HEIGHTS, leverOpt, leverWay, rules } from "../experiments/lever-lines/study.mjs";
import { inputs as published } from "../experiments/whole-build/study.mjs";

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

// Stages by hand. A 1.4 m block with 0.1 m margin needs a 0.8 m step, so 0.8 / k = 1.018 m of rise.
assert.deepEqual(stages([0.6, 0.6, 0.6, 0.6, 0.6], 1.4, 0.1), [2, 3]); // the last course alone is too shallow
assert.deepEqual(stages([1.1, 0.5], 1.4, 0.1), [2]);
assert.deepEqual(stages([1.1, 0.6, 0.6], 1.4, 0.1), [1, 2]);
assert.deepEqual(stages([0.5], 1.4, 0.1), [1]); // nothing below to join
assert.deepEqual(stages([], 1.4, 0.1), []);
assert.deepEqual(stageRises([1, 2, 3, 4], [1, 3]), [1, 9]);
// Strips by hand: three courses in one stage, 10 m wide, on two faces. The top course loses no core.
{
  const s = strips([0.6, 0.6, 0.7], [10, 10, 10], [3]);
  near(s[0], 2 * 10 * 0.6 * K * 1.3);
  near(s[1], 2 * 10 * 0.6 * K * 0.7);
  near(s[2], 0);
  assert.deepEqual(strips([0.6, 0.7], [10, 10], [1, 1]), [0, 0]);
}
// 100 m of face and a 1.4 m block with 2 m at each end: 18 lines.
assert.equal(lineCount(100, 1.4 + 2 * 2), 18);
assert.equal(lineCount(3, 5.4), 1);
// One stage of 813 mm: 200 s up, k * 813 mm sideways at 190 mm per 20 s, and a reset.
near(stageSeconds(0.813, 2.5, 60, false), 280);
near(stageSeconds(0.813, 2.5, 60, true), 200 + ((K * 0.813) / 0.19) * 20 + 60);
near(stageSeconds(0.813, 5, 60, true), 2 * (200 + ((K * 0.813) / 0.19) * 20) + 60);

// Check 3. No spread: the interval is the slowest stage and the time is the sum.
const none = lognormals(random(1), 0, 7000, 220);
assert.ok(none.f.every((v) => v === 1));
{
  const times = [300, 500, 420, 200], x = line(times, none, 500);
  near(x.interval, 500, 1e-6);
  near(x.time, 1420, 1e-6);
  // By hand, entering as soon as stage 1 is free: blocks queue below the slow stage and wait.
  const greedy = line(times, none);
  near(greedy.interval, 500, 1e-6);
  assert.ok(greedy.time > 1420);
}
const some = draws(3);
for (const { id, p } of some) {
  const { w } = leverWay(p, id);
  for (const z of HEIGHTS) {
    const c = w.chain(z, 2.7), x = line(c.times, none, c.slow);
    near(x.interval, c.slow, 1e-6);
    near(x.time, c.sum, 1e-5);
  }
}
for (let seed = 1; seed <= 5; seed++) near(line([400], lognormals(random(seed), 0.6, 6800, 1)).interval / 400, 1, 0.02);

// Check 1, a few draws. Without the new rules the published years repeat exactly. study.mjs does all 500.
{
  const saved = readFileSync(new URL("../experiments/whole-build/runs.csv", import.meta.url), "utf8").trim().split("\n").slice(1).map((x) => x.split(","));
  for (const id of [2, 275]) {
    const p = draws(id + 1)[id].p;
    for (const k of PROPOSALS) {
      const r = simulate(k, p, { seed: 4500 + id }), y = Number.isFinite(r.years) ? r.years.toFixed(3) : ">100";
      const row = saved.find((x) => +x[0] === id && x[1] === k);
      assert.equal(y, row[2] === ">100" ? row[2] : (+row[2]).toFixed(3), `${id} ${k}`);
      assert.equal(r.onLines, undefined);
    }
  }
}

// Check 2. The full audit with full rules, on middle values with a large crew. Every stone is placed.
const lots = { ...middle([...published, ...inputs]), people: 60000 }, cache = {};
const full = Object.fromEntries(PROPOSALS.map((k) => [k, simulate(k, lots, { log: true, levers: leverOpt(0, FULL, cache) })]));
for (const [k, r] of Object.entries(full)) {
  assert.ok(Number.isFinite(r.years), k);
  const a = audit(r.log, { blocks: r.blocks, fill: r.fill });
  assert.deepEqual(a.problems, [], k);
  assert.deepEqual(r.placed, r.blocks, k);
  assert.deepEqual(r.blocks, full.straight.blocks, k);
}
// Open faces: stones are left out above the height where levers take over, and set last.
{
  const r = full.levers, w = r.way.rules, left = r.seq.slice(r.main);
  assert.ok(left.length > 0 && left.every((q) => q.infill && q.c.z >= r.limit - 1e-9));
  assert.ok(left.every((q, i) => !i || q.c.z < left[i - 1].c.z)); // from the top down
  assert.ok(left.some((q) => q.n[0] > 0) && left.every((q) => q.n[1] === Math.round(q.c.casing / 2)));
  assert.equal(r.way.infillTeams(100), w.lines(100)); // one setting team for each line
}

// Added after the first results: the cap on lines is a minimum with the count from the faces.
{
  const p = middle([...published, ...inputs]), open = leverWay(p, 0).w, four = leverWay(p, 0, { ...FULL, cap: 4 }).w;
  for (const z of [50, 100, 140, 146]) assert.equal(four.lines(z), Math.min(4, open.lines(z)));
  assert.ok(four.lines(60) < open.lines(60));
  const run = (cap) => simulate("levers", p, { levers: leverOpt(0, cap ? { ...FULL, cap } : FULL, cache) });
  const free = run(), wide = run(1e6), one = run(1);
  assert.equal(wide.years, free.years);
  assert.equal(one.way.infillTeams(100), 1);
  assert.ok(one.years > free.years && one.onLines.full > free.onLines.full);
}

// Check 6. S, D and U each make every chain slower or dearer, and the middle values no faster.
for (const { id, p } of some) {
  const of = (flags) => leverWay(p, id, rules(flags)).w;
  for (const z of HEIGHTS) {
    assert.ok(of("GS").chain(z, 2.7).sum > of("G").chain(z, 2.7).sum);
    assert.ok(of("GD").lift(z, 2.7, 8).hours > of("G").lift(z, 2.7, 8).hours);
    const a = of("G").chain(z, 2.7), b = of("GU").chain(z, 2.7);
    assert.ok(b.interval >= a.interval && b.up >= a.up);
  }
}
{
  const p = middle([...published, ...inputs]), years = (flags) => simulate("levers", p, { levers: leverOpt(0, rules(flags), cache) }).years;
  const y = Object.fromEntries(["", "S", "SG", "SGD", "SGDU"].map((f) => [f, years(f)]));
  assert.ok(y.S >= y[""] - 2 / 365 && y.SGD >= y.SG - 2 / 365 && y.SGDU >= y.SGD - 2 / 365, JSON.stringify(y));
}
console.log(`lever lines: ${PROPOSALS.map((k) => `${k} ${full[k].years.toFixed(1)}`).join(", ")} years with full rules and 60,000 people`);

// The whole-build ledger must balance, repeat published results and fail when it is broken.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { audit } from "./whole/audit.js";
import { courses, maxSpacing, middle, PROPOSALS, route, sharedInterval, simulate, voyage } from "./whole/engine.js";
import { advance } from "./whole/scene.js";
import { draws, inputs } from "../experiments/whole-build/study.mjs";

const p = middle(inputs), lots = { ...p, people: 60000 };
const runs = Object.fromEntries(PROPOSALS.map((k) => [k, simulate(k, lots, { log: true })]));
for (const [k, r] of Object.entries(runs)) {
  assert.ok(Number.isFinite(r.years), k);
  const good = audit(r.log, { blocks: r.blocks, fill: r.fill });
  assert.deepEqual(good.problems, [], k);
  assert.ok(good.postings > 5e4);
}
// Every proposal places the same stones.
for (const r of Object.values(runs)) assert.deepEqual(r.blocks, runs.straight.blocks);
// One changed posting must be caught: a lost block, a skipped stage, a crew counted twice.
{
  const { log, blocks, fill } = runs.levers, end = { blocks, fill };
  const change = (find, edit) => {
    const i = log.findIndex(find), copy = log.slice();
    copy[i] = edit([...copy[i]]);
    return audit(copy, end).problems.length;
  };
  assert.ok(change((x) => x[2] === "placed" && x[4] > 1, (x) => ((x[4] -= 1), x)));
  assert.ok(change((x) => x[1] === "quarry", (x) => ((x[2] = "terrace"), x)));
  assert.ok(change((x) => x[2] === "ascent", (x) => ((x[4] *= 1.01), x)));
}
// Published bay limits and all 42 verdicts of the return-traffic test.
assert.ok(Math.abs(maxSpacing(480, 0.3) - 109.6) < 0.1);
assert.ok(Math.abs(maxSpacing(900, 0.3) - 206.5) < 0.1);
{
  const [head, ...rows] = readFileSync(new URL("../experiments/return-traffic/results.csv", import.meta.url), "utf8").trim().split(/\r?\n/).map((x) => x.split(","));
  const col = (n) => head.indexOf(n);
  assert.equal(rows.length, 42);
  for (const r of rows) {
    const ours = r[col("mode")] === "dedicated" || sharedInterval(+r[col("bay_spacing_m")], 0.3) <= 60 * r[col("interval_min")];
    assert.equal(ours, r[col("verdict")].startsWith("sustains"), r.join());
  }
}
// Lifting work with no rock and no mortar, against docs/04-lift.md.
{
  const solid = simulate("levers", { ...lots, rock: 0, mortar: 0, density: 2.5, graniteMass: 5000 });
  const c = solid.courses, mass = c.reduce((a, q) => a + q.core * q.coreMass + q.casing * q.casingMass + q.small * 4 + q.beams * p.beamMass, 0);
  const joules = (solid.energy / (mass * 1000)) * 5.9e9;
  assert.ok(Math.abs(joules / 2.121e12 - 1) < 0.01, `${joules}`);
}
// Rosell Roig's schedule: 2.3 million blocks, four minutes, ten hours, six days a week, 13.67 years.
{
  const q = { ...p, rock: 0, mortar: 0, footprint: 1.27 ** 2, grade: Math.tan((7 * Math.PI) / 180), openLanes: 12, openHeight: 10 };
  const cs = courses(q), way = route("edge", q, cs);
  let blocks = 0, minutes = 0;
  for (const c of cs) {
    const n = c.core + c.casing;
    const lanes = c.z < 10 ? 12 : c.z < 17 ? 6 : Math.max(1, way.turns(c.z) - 1);
    blocks += n;
    minutes += (n * 4) / lanes;
  }
  const years = minutes / 60 / 10 / (365.25 * (6 / 7));
  console.log(`edge ramps with the author's hours and pace: ${Math.round(blocks)} blocks, ${years.toFixed(1)} years (published 2.3 million, 13.67)`);
  assert.ok(Math.abs(years / 13.67 - 1) < 0.1, `${years}`);
}
// Two published draws again, in both models.
{
  const at = (f) => fileURLToPath(new URL(`../experiments/whole-build/${f}`, import.meta.url)), all = draws(276);
  const saved = readFileSync(at("runs.csv"), "utf8").trim().split("\n").slice(1).map((x) => x.split(","));
  const lines = [0, 275].map((id) => JSON.stringify(all[id])).join("\n");
  const other = execFileSync("python3", [at("second_model.py")], { input: lines }).toString().trim().split("\n").map(JSON.parse);
  for (const { id, ...second } of other) for (const k of PROPOSALS) {
    const row = saved.find((x) => +x[0] === id && x[1] === k), y = simulate(k, all[id].p, { seed: 4500 + id }).years;
    assert.equal(Number.isFinite(y) ? y.toFixed(3) : ">100", row[2] === ">100" ? row[2] : (+row[2]).toFixed(3), `${id} ${k}`);
    assert.ok(Math.abs(second[k] - +row[8]) < 0.002);
    if (Number.isFinite(y)) assert.ok(Math.abs(second[k] / y - 1) < 0.35);
  }
}
// Break it.
for (const k of PROPOSALS) assert.ok(simulate(k, lots, { noReturn: true }).years <= runs[k].years + 2 / 365, k);
assert.equal(simulate("levers", lots, { boats: 0 }).years, Infinity);
assert.ok(simulate("levers", { ...p, people: 5000 }).years > runs.levers.years);
assert.ok(simulate("straight", lots, { noRamps: true, noFinish: true }).years < runs.straight.years);
// The replay never leaves the build, even when the first frame is older than the click on Play.
assert.equal(advance(0, 1000, 950, 365, 7000), 0);
assert.equal(advance(12, 1000, 100, 365, 7000), 12);
assert.ok(Math.abs(advance(12, 1000, 1050, 365, 7000) - 30.25) < 1e-9);
assert.equal(advance(6999, 1000, 9000, 365, 7000), 7000);
const v = voyage(p);
console.log(`whole build: ${PROPOSALS.map((k) => `${k} ${runs[k].years.toFixed(1)}`).join(", ")} years with 60,000 people; voyage ${v.days.toFixed(1)} days`);

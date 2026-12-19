import assert from "node:assert/strict";
import { beams, levels, full, H, hill, profile, conflicts } from "./model.js";
import { schedule, rig, haul } from "./analysis.js";
const close = (a, b) =>
  assert(Math.abs(a - b) < 1e-7 * Math.max(1, b), `${a} != ${b}`);
assert.equal(levels.length, 204);
assert(levels.every((v, i) => i === 0 || v > levels[i - 1]));
close(levels[201], 5407.9 * 0.0254);
close(levels[50], 1697 * 0.0254);
for (const key of ["n", "s"])
  close(
    beams.reduce((v, x) => v + x[key], 0),
    412.3 * 0.0254,
  );
for (const west of [true, false]) {
  const e = schedule(west);
  assert.equal(e.length, new Set(e.map((x) => x.id)).size);
  assert.equal(e.at(-1).z, H);
  assert.deepEqual(
    e.filter((x) => x.group === "beam").map((x) => x.beam),
    Array.from({ length: 9 }, (_, i) => (west ? 9 - i : i + 1)),
  );
  for (const [i, v] of e.entries()) {
    if (i) {
      assert.equal(v.after, e[i - 1].id);
      assert.equal(v.previewStart, e[i - 1].previewEnd);
      assert(v.previewEnd > v.previewStart);
      assert(v.z >= e[i - 1].z);
    }
  }
  close(
    e.reduce((s, v) => s + (v.gross_m3 || 0), 0),
    full,
  );
}
for (const h of [0, 6.6, 12.5, 20, 35, 40])
  for (const ratio of [0, 45, 100]) {
    const g = hill({ ...profile, height: h, ratio });
    close(g.volume, g.volumeTo(H));
    let sum = 0;
    for (let i = 0; i < 10000; i++)
      sum += (4 * (g.a + ((g.b - g.a) * (i + 0.5)) / 10000) ** 2 * h) / 10000;
    close(g.volume, sum);
  }
assert.equal(
  conflicts({ ...profile, height: 14.5, width: 100, ratio: 90 }).filter(
    (c) => c.conflict,
  ).length,
  0,
);
assert.equal(hill({ ...profile, width: 100, south: 5 }).fits, false);
for (let j = 1; j < 8; j++)
  for (const grade of [2, 5, 10, 20]) {
    const r = haul({ ...rig, grade }, j);
    close(
      r.work,
      ((r.mass + rig.sledge) * 9810 * (48.83 + r.run * rig.mu)) / 1e6,
    );
    assert(r.crew * rig.effort >= r.force);
  }
console.log(
  "Level order, beam breadths, both sequences, volume integration, containment, energy and crew checks passed.",
);
import { ramp } from "./analysis.js";
for (const grade of [2, 5, 10, 25]) {
  const r = ramp(grade);
  close(r.run, haul({ ...rig, grade }, 1).run);
  const cross = Array.from(
    { length: 1000 },
    (_, i) => (48.83 * (i + 0.5)) / 1000,
  );
  close(
    r.fill,
    cross.reduce(
      (sum, z) =>
        sum +
        (12 * (r.foot - (z * 100) / grade - 115.15 * (1 - z / H)) * 48.83) /
          1000,
      0,
    ),
  );
}

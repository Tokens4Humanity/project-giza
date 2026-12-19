import { foot, levels as rows13, audit } from "./plate.js";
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
      ((r.mass + rig.sledge) * 9810 * (roof + r.run * rig.mu)) / 1e6,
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
    (_, i) => (roof * (i + 0.5)) / 1000,
  );
  close(
    r.fill,
    cross.reduce(
      (sum, z) =>
        sum +
        (12 * (r.foot - (z * 100) / grade - 115.15 * (1 - z / H)) * roof) /
          1000,
      0,
    ),
  );
}
import {
  support,
  stones,
  walls,
  passage,
  roof,
  floor,
  chord,
  edge,
  west,
} from "./chamber.js";
for (const side of ["north", "south", "east", "west"]) {
  const rows = walls.filter((w) => w.name.startsWith(side));
  close(rows[0].z0, foot);
  close(rows.at(-1).z1, roof);
  for (let i = 0; i < 5; i++) {
    const parts = rows.filter((x) => x.name.startsWith(side + i));
    for (const x of parts) {
      close(x.z0, rows13[i]);
      close(x.z1, rows13[i + 1]);
    }
    for (let j = 1; j < parts.length; j++)
      close(parts[j - 1].poly[0][1], parts[j].poly[2][1]);
  }
}
const northRow = walls.find((w) => w.name === "north0");
close(northRow.poly[2][1], passage.poly[0][1]);
close(passage.poly[2][1], edge);
close(passage.poly[1][0], 8.4);
close(passage.z1, northRow.z1);
for (const L of [6, 8, 9]) {
  const p = { ...rig, length: L },
    parts = stones(p);
  for (const [i, part] of parts.entries()) {
    close(part.z0, roof);
    const v = support(p, i);
    close(v.rN + v.rS, v.weight);
    close(v.rN * v.N.center + v.rS * v.S.center, v.weight * v.whole.center);
    if (i) {
      close(parts[i - 1].poly[2][1], part.poly[1][1]);
      close(parts[i - 1].poly[3][1], part.poly[0][1]);
    }
  }
  close(
    parts.reduce((sum, c) => sum + chord(c.poly, 0, 0), 0),
    edge - west,
  );
}
console.log(
  "Idealized doorway, wall courses, support planes, joints, static force and moment balance and central column passed",
);
import { horizontal } from "./routes.js";
close(horizontal.at(-1)[0] - horizontal[0][0], 38.72992);
close(horizontal[5][0] - horizontal[0][0], 33.1978);
close(horizontal[5][1] - horizontal[6][1], 0.50038);
import { roofed, openFloor } from "./routes.js";
close(roofed[0][0] - horizontal[0][0], 5.07);
close(roofed[0][1], openFloor.at(-1)[1]);
assert(horizontal[0][2] === null && horizontal[1][2] === null);
for (const [s, z, t] of roofed) assert(t > z);

close(roof - floor, 230.09 * 0.0254);
close(rows13[1] - floor, 41.93 * 0.0254);
assert(Math.abs(audit[0].rise - 0.82 * 25.4) < 1);
assert.equal(walls.filter((x) => x.name.startsWith("north4")).length, 3);
assert.equal(walls.filter((x) => x.name.startsWith("south4")).length, 2);
console.log(
  "Plate XIII mean heights, joint closure and north-wall rise checked",
);
import { channels } from "./shafts.js";
import { radius as atHeight } from "./model.js";
for (const [id, c] of Object.entries(channels)) {
  const end = c.path.at(-1);
  assert(Math.abs(end[0]) < atHeight(end[2]));
  if (id.startsWith("k")) {
    close(Math.abs(c.projection[0]), atHeight(c.projection[2]));
    assert(end[2] > 77 && end[2] < 80);
  } else {
    assert(!c.projection);
    close(Math.abs(c.path[0][0]) - 2.59, 0.17);
  }
}

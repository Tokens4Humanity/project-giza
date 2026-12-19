import data from "./module-results.json" with { type: "json" };
import { seat } from "./seat.js";
import assert from "node:assert/strict";
import { levels } from "./model.js";
import pts from "./shaft-stations.json" with { type: "json" };
const close = (x, y) => assert(Math.abs(x - y) < 1e-7);
const { section, samples } = data;
assert.equal(samples.length, 62);
const exceptions = [];
for (const r of samples) {
  const p = pts[r.key],
    idx = r.n - p.first,
    [x, y] = p.points[idx],
    [u, v] = p.points[idx + 1],
    scale = 230.3 / 28414;
  close(r.rise, (v - y) * scale);
  close(r.length, Math.hypot(v - y, u - x) * scale);
  const counts = Array.from({ length: 201 }, (_, i) => {
    const z = r.z + (i - 100) / 100;
    return 1 + levels.filter((t) => z < t && t < z + r.rise).length;
  });
  assert.deepEqual(r.bands, [
    Math.min(...counts),
    counts[100],
    Math.max(...counts),
  ]);
  if (r.bands[0] === 1) exceptions.push(r.id);
  for (const plumb of [true, false]) {
    const { volumes, clearance, shear } = seat(r, section, plumb),
      s = r.rise / r.run;
    const {
      outer_width: W,
      cover_depth: C,
      opening: [w, h],
    } = section;
    const integral = (width, height) => {
      let q = 0;
      for (let j = 0; j < 100; j++)
        q +=
          ((width * height) / 100) *
          (r.length + (((j + 0.5) * height) / 100) * shear);
      return q;
    };
    close(volumes[2], integral(W, C) - integral(w, h));
    // Project endpoints in world horizontal coordinates: parallel vertical faces have zero drift.
    const a = Math.atan(s);
    const dx = C * Math.sin(a) - shear * C * Math.cos(a);
    close(dx / Math.cos(a), clearance);
    if (plumb) close(dx, 0);
    else assert(dx > 0);
  }
}
assert.deepEqual(exceptions, ["qs7", "qs8"]);
console.log("62 spans, 124 joint cases and 12462 course comparisons passed");

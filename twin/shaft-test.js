import { study, h, scale, outlet, count } from "./shaft-study.js";
import { levels } from "./model.js";
import assert from "node:assert/strict";
let rows = study();
const max = Math.max(
  ...levels
    .slice(1)
    .map((z, i) => z - levels[i])
    .filter((v, i) => levels[i] >= 47 && levels[i] <= 73),
);
console.log({
  scale,
  outlet,
  offset: 78.43 - outlet,
  max,
  first: h[0],
  last: h.at(-1),
  min: Math.min(...rows.map((r) => r.rise)),
  longest: rows.at(-1),
  n: count(0),
  shifted: count(78.43 - outlet),
});
console.log(
  rows
    .map((r) =>
      [r.id, r.length.toFixed(2), r.rise.toFixed(2), r.bands].join(":"),
    )
    .join(" "),
);
const trials = Array.from({ length: 201 }, (_, i) => i / 100 - 1);
console.log(
  "min/max hits",
  Math.min(...trials.map((d) => count(d))),
  Math.max(...trials.map((d) => count(d))),
);
for (const d of trials) {
  const a = study(d);
  assert.equal(a.length, 18);
  for (const r of a) {
    assert(r.bands >= 2);
    assert(r.rise < r.length);
    assert(
      Math.abs(
        (Math.atan2(r.rise, Math.sqrt(r.length ** 2 - r.rise ** 2)) * 180) /
          Math.PI -
          32.6,
      ) < 0.5,
    );
  }
}
assert(Math.abs(rows.at(-1).length - 4.37) < 0.02);

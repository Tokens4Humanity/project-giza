import { hill, full, conflicts, checks } from "./model.js";
import { haul, rig } from "./analysis.js";
import { writeFileSync } from "node:fs";
const mode = process.argv[2];
let records = [],
  counts = {};
if (mode === "hill") {
  for (let height = 5; height <= 40; height += 0.5)
    for (let width = 60; width <= 100; width += 2)
      for (let ratio = 20; ratio <= 90; ratio += 5)
        for (let south = -20; south <= 20; south += 5)
          for (let east = -20; east <= 20; east += 5) {
            const p = { height, width, ratio, south, east },
              g = hill(p);
            counts.total = (counts.total || 0) + 1;
            if (!g.fits) continue;
            for (const shift of [0.5, 1, 2]) {
              // Vary only the three proxies for outer rock, not the inner masonry points.
              const key = "inward" + shift;
              counts[key] ??= 0;
              if (
                checks.every(
                  ([s0, x, y, z, k]) =>
                    g.contains(
                      Math.abs(x) > 110 ? x - Math.sign(x) * shift : x,
                      Math.abs(y) > 110 ? y - Math.sign(y) * shift : y,
                      z,
                    ) ===
                    (k === "rock"),
                )
              )
                counts[key]++;
            }
            const flags = conflicts(p)
              .filter((x) => x.conflict)
              .map((x) => x.name);
            counts.valid = (counts.valid || 0) + 1;
            counts["flags" + flags.length] =
              (counts["flags" + flags.length] || 0) + 1;
            const key = (height - 5) * 2;
            if (
              !records[key] ||
              records[key].flags.length > flags.length ||
              (records[key].flags.length === flags.length &&
                records[key].volume < g.volume)
            )
              records[key] = {
                ...p,
                flags,
                volume: g.volume,
                share: g.volume / full,
              };
          }
} else if (mode === "haul") {
  for (let index = 1; index <= 7; index++)
    for (const length of [7, 8, 9])
      for (const depth of [1, 1.5, 2])
        for (const density of [2.6, 2.7, 2.8])
          for (const mu of [0.1, 0.2, 0.3])
            for (const grade of [5, 10, 15, 20])
              for (const effort of [150, 200, 250]) {
                const p = { ...rig, length, depth, density, mu, grade, effort },
                  a = haul(p, index);
                if (Math.abs((a.force * a.travel) / 1e6 - a.work) > 1e-8)
                  throw Error();
                records.push({ beam: index + 1, ...p, ...a });
              }
  counts.total = records.length;
  for (const k of ["mass", "force", "crew", "work"]) {
    const arr = records.map((x) => x[k]);
    counts[k] = [Math.min(...arr), Math.max(...arr)];
  }
} else throw Error("Choose hill or haul");
const result = {
  mode,
  counts,
  records:
    mode === "hill"
      ? records
      : records.filter(
          (r) =>
            r.length === 8 &&
            r.density === 2.7 &&
            r.effort === 200 &&
            r.mu === 0.2 &&
            r.depth === 1.5,
        ),
};
writeFileSync(
  new URL(`./${mode}.json`, import.meta.url),
  JSON.stringify(result, null, 2) + "\n",
);
console.log(counts);

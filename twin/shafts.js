import { levels, radius } from "./model.js";
// Diagram, not surveyed centerlines. Reported Upuaut mouth elevations; casing extension is a separate illustrative projection.
function upper(sign) {
  const north = sign < 0,
    start = north ? 8.4 : 13.63,
    z = 43.95,
    e = 5,
    turn = start + sign * (north ? 2.63 : 1.72);
  const course = north ? 102 : 101,
    lip = north ? 78.43 : 77.55,
    projected = levels[north ? 102 : 103];
  const end = [sign * radius(projected), north ? 1 : 5, projected];
  const line = north
    ? [
        [start, e, z],
        [turn, e, z],
        [1.6, 1, 46.7],
      ]
    : [
        [start, e, z],
        [turn, e, z],
      ];
  const last = line.at(-1),
    t = (lip - last[2]) / (projected - last[2]);
  const marker = last.map((a, i) => a + (end[i] - a) * t);
  return { path: [...line, marker], projection: end, course };
}
function lower(sign) {
  const north = sign < 0,
    start = sign * 2.59,
    run = north ? 1.93 : 1.96,
    a = ((north ? 37.47 : 39.61) * Math.PI) / 180;
  const path = [
    [start + sign * 0.17, 4.8, 22.6],
    [start + sign * run, 4.8, 22.6],
  ];
  const advance = (d, bearing) => {
    const [x, y, z] = path.at(-1);
    path.push([
      x + sign * d * Math.cos(a) * Math.cos(bearing),
      y - d * Math.cos(a) * Math.sin(bearing),
      z + d * Math.sin(a),
    ]);
  };
  // Use ~65 m overall as a display convention. Dogleg segments illustrative, not observations.
  if (north) {
    advance(17, 0);
    advance(6, Math.PI / 4);
  }
  advance(65 - run - (north ? 23 : 0), 0);
  return { path };
}
export const channels = {
  kn: upper(-1),
  ks: upper(1),
  qn: lower(-1),
  qs: lower(1),
};

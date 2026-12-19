// Derived numerical observations only, not original CAD graphics. Intersection of shaft cover joints with channel-floor line, N6–23. North-facing profile offsets in DWF units.
import { levels } from "./model.js";
const x = [
  16215, 16438, 16704, 16927, 17181, 17398, 17618, 17841, 18067, 18279, 18503,
  18720, 18944, 19151, 19351, 19569, 19818, 20038, 20493,
];
const y = [
  10217, 10360, 10530, 10672, 10835, 10974, 11114, 11257, 11402, 11538, 11681,
  11820, 11963, 12095, 12223, 12363, 12522, 12662, 12953,
];
export const scale = 230.3 / (30207 - 1793);
export const h = y.map((v) => (v - 4225) * scale);
export const outlet = (13972 - 4225) * scale;
export const nearest = (z) =>
  levels.reduce((a, b) => (Math.abs(z - a) < Math.abs(z - b) ? a : b));
export function study(offset = 0) {
  return h.slice(1).map((end, i) => {
    const lo = h[i] + offset,
      hi = end + offset;
    const crossing = levels.filter((z) => z > lo && z < hi);
    return {
      id: i + 6,
      lo,
      hi,
      rise: end - h[i],
      length: Math.hypot(x[i + 1] - x[i], y[i + 1] - y[i]) * scale,
      crossing,
      bands: 1 + crossing.length,
      delta: hi - nearest(hi),
    };
  });
}
export const count = (offset, tol = 0.05) =>
  h.filter((z) => Math.abs(z + offset - nearest(z + offset)) <= tol).length;

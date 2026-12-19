// Petrie Plate XIII and Chapter VII, §§51–54,64. Plate scales: 1:50 nominal, full-size deviations.
export const px = 0.0254;
export const floor = 1692.8 * px;
export const foot = floor - 5.11 * px;
export const levels = Array.from(
  { length: 6 },
  (_, k) => foot + k * 47.04 * px,
);
export const roof = levels[5];
export const northJoints = [62.1, 248.8],
  southJoints = [189.2];
// Four corners clockwise from NW. Manual pixel readings near the nominal corner axes on the 2535x671 scan.
// The local first-course datum corrects for small tilt in the scanned image. The nominal course pitch uses the plate's scale.
const walls = [
  ["N", "NW", "NE", 412.59, 722, [454, 454], [106, 35]],
  ["E", "NE", "SE", 206.43, 359, [455, 457], [35, 160]],
  ["S", "SE", "SW", 412.53, 721, [457, 462], [161, 202]],
  ["W", "SW", "NW", 206.35, 360, [462, 463], [203, 117]],
];
export const audit = walls.map(
  ([side, start, end, nominal, width, base, ceil]) => {
    const scale = (width * 50) / nominal;
    const deviation = ceil.map(
      (y, k) => ((base[k] - y - (4 * 47.04 * scale) / 50) / scale) * 25.4,
    );
    return {
      side,
      start,
      end,
      nominal,
      width,
      base,
      ceil,
      scale,
      deviation,
      rise: deviation[1] - deviation[0],
    };
  },
);

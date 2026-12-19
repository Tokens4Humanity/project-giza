// Local idealization of King's Chamber; meters in south/east/elevation axes.
import { beams } from "./model.js";
import {
  floor,
  roof,
  foot,
  levels as rows,
  northJoints,
  southJoints,
  px,
} from "./plate.js";
export { floor, roof };
export const north = 8.4,
  south = 13.63,
  edge = 7.746,
  west = edge - 412.3 * 0.0254,
  doorWest = 6.71;
const rect = (a, b, l, r) => [
  [a, l],
  [b, l],
  [b, r],
  [a, r],
];
const solid = (name, poly, z0, z1) => ({ name, poly, z0, z1 });
export const walls = [];
const wall = (id, a, b, l, r, z0, z1) =>
  walls.push(solid(id, rect(a, b, l, r), z0, z1));
// Assumed slab under the clear chamber, separate from load-bearing course bases.
wall("floor", north, south, west, edge, 42.4, floor);
wall("sill", north - 2, north, doorWest, edge, foot, floor);
for (let k = 0; k < 5; k++) {
  const z0 = rows[k],
    z1 = rows[k + 1];
  for (const side of ["north", "south"]) {
    const isN = side === "north",
      end = isN && k === 0 ? doorWest : edge;
    const stops =
      k === 4
        ? [
            edge,
            ...(isN ? northJoints : southJoints).map((x) => edge - x * px),
            west,
          ]
        : [end, west];
    for (let j = 1; j < stops.length; j++)
      wall(
        side + k + (k === 4 ? "_" + j : ""),
        isN ? north - 2 : south,
        isN ? north : south + 2,
        stops[j],
        stops[j - 1],
        z0,
        z1,
      );
  }
  wall("east" + k, north - 2, south + 2, edge, edge + 1, z0, z1);
  wall("west" + k, north - 2, south + 2, west - 1, west, z0, z1);
}
export const passage = solid(
  "door",
  rect(5.84, north, doorWest, edge),
  floor,
  rows[1],
);
export function stones(r) {
  let n = edge,
    s = edge;
  return beams.map((b) => {
    const l = 11.015 - r.length / 2,
      h = 11.015 + r.length / 2;
    const obj = solid(
      b.id,
      [
        [l, n],
        [h, s],
        [h, s - b.s],
        [l, n - b.n],
      ],
      roof,
      roof + r.depth,
    );
    n -= b.n;
    s -= b.s;
    return obj;
  });
}
// Uniform bulk density, two narrow simple reaction lines at the centroids of the contact patches.
export function support(r, index) {
  const beam = beams[index],
    L = r.length,
    a = (L - (south - north)) / 2;
  if (!(a > 0 && a <= 2))
    throw RangeError("Assumed bearing outside modeled walls");
  function patch(start, w1, w2, len) {
    return {
      area: (len * (w1 + w2)) / 2,
      center: start + (len * (w1 + 2 * w2)) / (3 * (w1 + w2)),
    };
  }
  const w = (x) => beam.n + ((beam.s - beam.n) * x) / L;
  const N = patch(0, w(0), w(a), a),
    S = patch(L - a, w(L - a), w(L), a),
    whole = patch(0, beam.n, beam.s, L);
  const weight = whole.area * r.depth * r.density * 9.81;
  const rs = (weight * (whole.center - N.center)) / (S.center - N.center);
  return {
    N,
    S,
    whole,
    weight,
    rN: weight - rs,
    rS: rs,
    kPaN: (weight - rs) / N.area,
    kPaS: rs / S.area,
  };
}
// Intersect a horizontal, parallel ray with convex plan polygons. Half-open boundaries avoid duplicate faces.
export function chord(poly, x, angle) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const cuts = [];
  for (let i = 0; i < poly.length; i++) {
    const [s, e] = poly[i],
      [a, b] = poly[(i + 1) % poly.length];
    const u = (s - 11.015) * cos - (e - 2.51) * sin,
      v = (a - 11.015) * cos - (b - 2.51) * sin;
    if (u <= x !== v <= x) {
      const t = (x - u) / (v - u);
      cuts.push((s + t * (a - s)) * sin + (e + t * (b - e)) * cos);
    }
  }
  return cuts.length === 2 ? Math.abs(cuts[1] - cuts[0]) : 0;
}
export function project(canvas, r, seated, z, deg) {
  const w = 760,
    h = 410,
    c = canvas.getContext("2d");
  canvas.width = w;
  canvas.height = h;
  const pixels = new Float32Array(w * h),
    image = c.createImageData(w, h),
    scale = 41;
  for (const part of [
    ...walls,
    ...stones(r).filter((v) => seated.includes(v.name)),
  ]) {
    const low = Math.max(0, Math.ceil((part.z0 - 41.65) * scale - 0.5)),
      high = Math.min(
        h,
        Math.ceil(
          ((part.name.startsWith("beam") ? part.z1 : Math.min(z, part.z1)) -
            41.65) *
            scale -
            0.5,
        ),
      );
    if (high <= low) continue;
    for (let i = 0; i < w; i++) {
      const thickness = chord(
        part.poly,
        (i + 0.5 - w / 2) / scale,
        (deg * Math.PI) / 180,
      );
      if (thickness > 0)
        for (let j = low; j < high; j++)
          pixels[(h - 1 - j) * w + i] += thickness * r.density;
    }
  }
  for (let i = 0; i < pixels.length; i++) {
    const f = Math.min(1, pixels[i] / 45) ** 0.72;
    image.data.set(
      [6 + 242 * f, 15 + 240 * f, 23 + 232 * Math.sqrt(f), 255],
      4 * i,
    );
  }
  c.putImageData(image, 0, 0);
  return pixels;
}

// SPDX-License-Identifier: Apache-2.0
// Rules for lever lines that stand on the faces. Pure functions. No dependencies.
// Rules: experiments/lever-lines/PLAN.md, "Rules to test". Opt-in through opt.levers in engine.js.

export const K = 115.15 / 146.6; // plan: k = R/H, depth of step for each metre of rise
// Hodges, as reported by De Haan 2009, p. 6: 200 s up 0.813 m and 20 s to move 190 mm sideways.
const UP = 200, RISE = 0.813, OVER = 20, SHIFT = 0.19;

// Stages (G). Fewest courses that give a step of b / 2 + margin, from the bottom up.
// A last group that is too shallow joins the one below. Returns the number of courses in each stage.
export function stages(rises, block, margin) {
  const need = block / 2 + margin, out = [];
  let n = 0, sum = 0;
  for (const h of rises) {
    n++;
    sum += h;
    if (K * sum >= need - 1e-12) {
      out.push(n);
      n = 0;
      sum = 0;
    }
  }
  if (n) out.length ? (out[out.length - 1] += n) : out.push(n);
  return out;
}

// Rise of each stage.
export function stageRises(rises, sizes) {
  let i = 0;
  return sizes.map((n) => {
    let sum = 0;
    for (let j = 0; j < n; j++) sum += rises[i++];
    return sum;
  });
}

export const lineCount = (span, spacing) => Math.max(1, Math.floor(span / spacing));

// Seconds for one stage: one lift, one sideways move and one reset (seconds).
// Mass in tonnes. Without the S rule, the published 220 s include one 20 s sideways move for each 0.813 m.
export function stageSeconds(rise, mass, reset, sideways) {
  const f = Math.max(1, mass / 2.5);
  const move = sideways ? ((UP * rise) / RISE + ((K * rise) / SHIFT) * OVER) : ((UP + OVER) * rise) / RISE;
  return move * f + reset;
}

// Uneven lifts (U): lognormal factors with mean 1 and coefficient of variation `spread`.
// One factor for each block (row) and stage (column). rnd() gives uniform numbers.
export function lognormals(rnd, spread, rows, cols) {
  const s2 = Math.log(1 + spread * spread), s = Math.sqrt(s2), f = new Float64Array(rows * cols);
  for (let i = 0; i < f.length; i += 2) {
    const r = Math.sqrt(-2 * Math.log(1 - rnd())), a = 2 * Math.PI * rnd();
    f[i] = Math.exp(s * r * Math.cos(a) - s2 / 2);
    if (i + 1 < f.length) f[i + 1] = Math.exp(s * r * Math.sin(a) - s2 / 2);
  }
  return { rows, cols, f };
}

// A line with no room to wait. D_i(n) = max(D_(i-1)(n) + T_i(n), D_(i+1)(n-1)), a max-plus recursion.
// A block enters when the first stage is free, or not before n * entry seconds.
// Returns the long-run seconds between blocks, the mean seconds from first lift to last,
// and the standard error of the interval from 20 batches.
export function line(times, factors, entry = 0, measured = 6000) {
  const N = times.length;
  if (!N) return { interval: 0, time: 0, se: 0 };
  const warm = Math.max(200, 4 * N), total = warm + measured, batch = measured / 20;
  if (factors && (N > factors.cols || total > factors.rows)) throw new Error("factor table too small");
  const d = new Float64Array(N + 2), marks = [];
  let time = 0;
  for (let n = 0; n < total; n++) {
    if (n >= warm && (n - warm) % batch === 0) marks.push(d[N]);
    const start = Math.max(d[1], n * entry), row = factors ? n * factors.cols : 0;
    let t = start;
    for (let i = 1; i <= N; i++) {
      t += factors ? times[i - 1] * factors.f[row + i - 1] : times[i - 1];
      if (t < d[i + 1]) t = d[i + 1];
      d[i] = t;
    }
    if (n >= warm) time += t - start;
  }
  marks.push(d[N]);
  const each = marks.slice(1).map((v, i) => (v - marks[i]) / batch);
  const interval = (marks[marks.length - 1] - marks[0]) / measured;
  const mean = each.reduce((a, v) => a + v, 0) / each.length;
  const se = Math.sqrt(each.reduce((a, v) => a + (v - mean) ** 2, 0) / (each.length - 1) / each.length);
  return { interval, time: time / measured, se };
}

// Open faces (O). Core left out behind the casing on the two lever faces, for each course, in m3.
// Depth is k times the rises of the courses above it in the same stage. widths is the face width of each course.
export function strips(rises, widths, sizes) {
  const out = [];
  let i = 0;
  for (const n of sizes) {
    let above = 0;
    for (let j = i + n - 1; j >= i; j--) {
      out[j] = 2 * widths[j] * rises[j] * K * above;
      above += rises[j];
    }
    i += n;
  }
  return out;
}

const COLS = 220, MEASURED = 6000; // stages at most, blocks measured after the warm-up

// The rules as one route uses them. lv = { S, G, D, U, O, chain, overRamp, cap, seed, cache, random }.
// limit is the height where levers take over. Staging starts at the first course at or above it.
export function leverRules(p, cs, limit, lv, { side, width }) {
  const block = Math.sqrt(p.footprint); // a square block
  let first = cs.findIndex((c) => c.z >= limit - 1e-9);
  if (first < 0) first = cs.length;
  const heights = cs.slice(first).map((c) => c.h);
  const cache = lv.cache ?? {}; // share one object for all runs of one draw
  const sizesFor = (n) => (lv.G ? stages(heights.slice(0, n), block, p.margin) : new Array(n).fill(1));
  const faces = sizesFor(heights.length); // the stairs as they stand on the finished faces
  // Lines on half the perimeter, or only across the width of the ramp at the handover.
  const spacing = lv.G ? block + 2 * p.reach : p.leverSpace;
  // lv.cap (added after the first results): never more than this many lines at any height.
  const lines = (z) => Math.min(lv.cap ?? Infinity, lineCount(lv.overRamp ? Math.min(width(limit), side(z)) : 2 * side(z), spacing));
  function uneven(times) {
    const key = `${lv.seed}|${p.spread}|${times.join()}`;
    cache.map ??= new Map();
    if (!cache.map.has(key)) {
      const name = `${lv.seed}|${p.spread}`;
      cache.factors ??= {};
      cache.factors[name] ??= lognormals(lv.random(lv.seed), p.spread, MEASURED + 4 * COLS, COLS);
      cache.map.set(key, line(times, cache.factors[name], 0, MEASURED));
    }
    return cache.map.get(key);
  }
  // The chain for a block that goes to height z: every course from the handover to below z.
  function chain(z, mass) {
    let n = 0;
    while (n < heights.length && cs[first + n].z < z) n++;
    const sizes = sizesFor(n), rises = stageRises(heights, sizes);
    const times = rises.map((r) => stageSeconds(r, mass, p.leverReset * 60, lv.S));
    const rise = rises.reduce((a, v) => a + v, 0), slow = Math.max(0, ...times), sum = times.reduce((a, v) => a + v, 0);
    const u = lv.U && n ? uneven(times) : null;
    return { sizes, rises, times, rise, slow, sum, interval: u ? u.interval : slow, up: u ? u.time : sum, se: u ? u.se : 0 };
  }
  function lift(z, mass, team) {
    const c = chain(z, mass);
    // A hand to hand chain pays a crew at every stage for the whole interval. Else one crew stays with
    // its block and, under D, walks back down the stairs.
    const crewSeconds = lv.chain ? c.times.length * c.interval : c.up + (lv.D ? p.walk * c.rise : 0);
    return { lines: lines(z), minutes: c.interval / 60, hours: (crewSeconds * team) / 3600 };
  }
  // Shares of core and casing left out of a course on the two lever faces, set last (O).
  function omitted(c) {
    const i = cs.indexOf(c) - first, strip = strips(heights, faceWidths, faces)[i];
    const core = Math.min(c.core, Math.round((strip * (1 - p.mortar)) / c.coreVolume));
    return [c.core ? core / c.core : 0, c.casing ? 0.5 : 0];
  }
  const faceWidths = cs.slice(first).map((c) => side(c.mid));
  return { first, block, spacing, heights, faces, faceWidths, sizesFor, lines, chain, lift, omitted };
}

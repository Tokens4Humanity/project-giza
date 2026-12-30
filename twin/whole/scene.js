// SPDX-License-Identifier: Apache-2.0
// One axonometric view from the southeast. x east, y north, z up, metres.
import { side } from "./engine.js";
const C = Math.SQRT1_2, TILT = 0.5, RISE = 0.87;
const flat = (x, y, z) => [(x + y) * C, (y - x) * C * TILT * -1 * -1 + z * RISE];
export function palette() {
  const s = getComputedStyle(document.documentElement), get = (n) => s.getPropertyValue(`--${n}`).trim();
  return Object.fromEntries(["card", "ink", "muted", "line", "sand", "stone", "stone2", "edge", "clad", "clad2", "ramp", "ramp2", "water", "dot", "back", "route", "people", "works", "terrace", "supply", "other"].map((n) => [n, get(n)]));
}
// Where the replay is after one frame. A frame can carry an earlier time than the click that started it.
export const advance = (day, last, now, perSecond, end) => Math.max(0, Math.min(end, day + Math.max(0, Math.min(0.1, (now - last) / 1000)) * perSecond));
const hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
// A point t metres along a spiral that climbs with grade s, starting at a corner at height z0.
function spiral(start, z0, z1, s, out) {
  const sin = s / Math.hypot(1, s), runs = [];
  let z = z0, face = start;
  while (z < z1 - 1e-6) {
    const w = side(z), dz = Math.min(z1 - z, Math.max(1, w) * sin), f = dz / (Math.max(1, w) * sin);
    const a = corner(face, z, 0, out), b = corner(face, z + dz, f, out);
    runs.push({ face: ((face % 4) + 4) % 4, a, b });
    z += dz;
    face++;
  }
  return runs;
}
// Faces in order: 0 south, 1 east, 2 north, 3 west. f runs along the face.
function corner(face, z, f, out = 0) {
  const r = side(z) / 2 + out, u = -r + 2 * r * f, q = ((face % 4) + 4) % 4;
  return q === 0 ? [u, -r, z] : q === 1 ? [r, u, z] : q === 2 ? [-u, r, z] : [-r, -u, z];
}
export function draw(canvas, run, day, tick, colors, wholeSite) {
  const k = devicePixelRatio || 1, W = canvas.clientWidth, Hh = canvas.clientHeight;
  if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(Hh * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(Hh * k); }
  const g = canvas.getContext("2d"), c = colors, { p, kind } = run, F = run.fields;
  const z = Math.min(run.top, F.z[day]), infill = F.front[day] >= run.main, up = infill ? 146.6 : z;
  const total = run.fill, left = F.fill[day], s = p.grade, ended = infill && F.front[day] >= run.count;
  const share = ended ? left / total : 1, straight = kind === "straight" || kind === "internal" || kind === "levers";
  const crown = kind === "straight" ? run.limit : p.handover;
  let rampZ = straight ? Math.min(up, crown) * Math.cbrt(share) : 0;
  if (straight && left < 1 && (up > crown || ended)) rampZ = 0;
  if (kind === "internal" && up > p.handover && left < 1) rampZ = 0;
  const rampLength = rampZ / s;
  const reach = Math.max(wholeSite ? 700 : 0, rampLength + 40);
  // Fit the view.
  const down = Math.max(108, (reach + 115) * C * TILT), across = Math.max(390, reach * C + 330);
  const scale = Math.min(W / across, (Hh - 40) / (down + 138));
  const ox = reach > 60 ? Math.max(W * 0.5, W - 235 * scale) : W * 0.5, cy = Hh - 22 - down * scale;
  const P = (q) => { const [x, y] = flat(...q); return [ox + x * scale, cy - y * scale]; };
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, W, Hh);
  g.fillStyle = c.sand; g.fillRect(0, 0, W, Hh);
  const poly = (pts, fill, stroke, width = 1) => {
    g.beginPath(); pts.forEach((q, i) => { const a = P(q); i ? g.lineTo(...a) : g.moveTo(...a); }); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  };
  const line = (pts, stroke, width, dash) => {
    g.beginPath(); pts.forEach((q, i) => { const a = P(q); i ? g.lineTo(...a) : g.moveTo(...a); });
    g.strokeStyle = stroke; g.lineWidth = width; g.setLineDash(dash ?? []); g.stroke(); g.setLineDash([]);
  };
  const dots = [], put = (n, place, color = c.dot) => { for (let i = 0; i < Math.round(n / 50); i++) dots.push([place(i), color]); };
  const label = (q, text, dx = 0, dy = 0) => {
    const [x, y] = P(q); if (x < -20 || x > W + 20 || y > Hh + 10) return;
    g.font = "13px Inter, system-ui"; g.fillStyle = c.ink; g.fillText(text, Math.max(6, Math.min(W - g.measureText(text).width - 6, x + dx)), Math.min(Hh - 8, y + dy));
  };
  // Ground: quarry to the south, bank to the east.
  const qy = -run.quarryNear;
  poly([[-170, qy, 0], [120, qy, 0], [120, qy - 230, 0], [-170, qy - 230, 0]], c.stone2, c.edge);
  poly([[-160, qy - 9, 0], [110, qy - 9, 0], [110, qy - 222, 0], [-160, qy - 222, 0]], c.stone);
  const use = run.average(day);
  put(use.quarry, (i) => [-155 + 260 * hash(i + 1), qy - 12 - 205 * hash(i + 900), 0]);
  // Yard stock, east of the ramp: one square for 200 blocks.
  const yard = F.yard0[day] + F.yard1[day] + F.yard2[day], cell = 7;
  for (let i = 0; i < yard / 200; i++) {
    const x = 135 + (i % 6) * cell, y = -150 + Math.floor(i / 6) * cell;
    poly([[x, y, 0], [x + cell - 2, y, 0], [x + cell - 2, y + cell - 2, 0], [x, y + cell - 2, 0]], i < F.yard1[day] / 200 ? c.clad : c.stone, c.edge, 0.6);
  }
  put(use.road, (i) => { const t = (hash(i + 7) + tick * 0.1) % 1; return [70 + 65 * t, qy + (-150 - qy) * t, 0]; });
  const r0 = side(0) / 2;
  // Straight ramp behind or in front of the south face.
  const width = Math.min(p.lanes * 4.5, side(rampZ)), rampFoot = (h) => -side(h) / 2 - 0;
  // Faces, course by course.
  const steps = [];
  for (const h of run.levels) { if (h >= z) break; steps.push(h); }
  const clad = F.dressed[day], cladDown = clad > 0 ? 146.6 * (1 - Math.sqrt(clad)) : 999;
  const open = run.p.openHeight, opens = up <= open + 1.5 || (left > 0 && kind !== "wrap" && !straight && !ended && left > total * 0.02);
  const shortRamp = (face, f) => {
    const h = Math.min(up, open) * (up > open ? Math.cbrt(Math.min(1, left / total)) : 1), r = side(h) / 2, len = Math.max(0, h / s - (r0 - r)), u = -r0 * 0.86 + 2 * r0 * 0.86 * f;
    if (len <= 0) return;
    const at = (a, d, q) => (face === 0 ? [a, -d, q] : [d, a, q]), w = 2.3;
    poly([at(u - w, r, h), at(u + w, r, h), at(u + w, r0 + len, 0), at(u - w, r0 + len, 0)], c.ramp, c.ramp2, 0.7);
    poly([at(u + (face ? -w : w), r, h), at(u + (face ? -w : w), r0 + len, 0), at(u + (face ? -w : w), r0, 0)], c.ramp2);
  };
  const face = (h0, h1, fill1, fill2) => {
    const a = side(h0) / 2, b = side(h1) / 2;
    poly([[-a, -a, h0], [a, -a, h0], [b, -b, h1], [-b, -b, h1]], fill1);
    poly([[a, -a, h0], [a, a, h0], [b, b, h1], [b, -b, h1]], fill2);
  };
  if (z > 0) {
    face(0, z, c.stone, c.stone2);
    g.globalAlpha = 0.33;
    for (let i = 0; i < steps.length; i += scale > 1.4 ? 2 : 5) { const a = side(steps[i]) / 2; line([[-a, -a, steps[i]], [a, -a, steps[i]], [a, a, steps[i]]], c.edge, 0.6); }
    g.globalAlpha = 1;
    if (cladDown < z) face(Math.max(0, cladDown), z, c.clad, c.clad2);
    const t = side(z) / 2;
    if (t > 0.6) poly([[-t, -t, z], [t, -t, z], [t, t, z], [-t, t, z]], c.clad2, c.edge, 0.7);
  }
  const visible = (q) => q.face === 0 || q.face === 1;
  let climbs = [];
  if (kind === "edge" && up > open) {
    const top = Math.min(up, run.limit), floor = infill && !ended ? F.low[day] : ended ? 1e9 : open;
    for (let n = 0; n < 4; n++) {
      const runs = spiral(n, open, infill ? Math.min(run.limit, floor) : top, s, 0);
      if (!ended) for (const q of runs) { if (visible(q)) line([q.a, q.b], c.ramp2, Math.max(2.4, 4.3 * scale)); }
      climbs.push(runs);
    }
  }
  if (kind === "wrap" && up > open && left > 1) {
    const top = Math.min(up, run.limit) * (ended ? Math.cbrt(share) : 1), n = Math.max(1, p.starts);
    for (let i = 0; i < n; i++) {
      const runs = spiral(i, 0, top, s, 3);
      for (const q of runs) if (visible(q)) {
        const lower = (v) => [v[0] + Math.sign(v[0]) * 1, v[1] - 1, Math.max(0, v[2] - 6)];
        poly([q.a, q.b, lower(q.b), lower(q.a)], c.ramp2); line([q.a, q.b], c.ramp, Math.max(2.5, 5 * scale));
      }
      if (i < run.turns(Math.min(top, up))) climbs.push(runs);
    }
  }
  if (kind === "internal" && up > p.handover) {
    const runs = spiral(0, p.handover, Math.min(up, run.limit), s, 0);
    if (!ended) for (const q of runs) if (visible(q)) line([q.a, q.b], c.ramp2, 2, [5, 5]);
    climbs = [runs];
  }
  if (rampZ > 0.5) {
    const top = -side(rampZ) / 2, foot = top - rampLength, w = width / 2, b = p.batter * rampZ;
    poly([[w, top, rampZ], [w + b, top, 0], [w, foot, 0]], c.ramp2, c.ramp2);
    poly([[-w, top, rampZ], [w, top, rampZ], [w, foot, 0], [-w, foot, 0]], c.ramp, c.ramp2);
    climbs = kind === "straight" || up <= crown ? [[{ face: 0, a: [0, foot, 0], b: [0, top, rampZ], w: width * 0.7 }]] : climbs;
  }
  if (opens) for (let i = 0; i < Math.ceil(p.openLanes / 4); i++) { shortRamp(1, (i + 0.5) / Math.ceil(p.openLanes / 4)); if (!(rampZ > 0.5 && Math.abs(i + 0.5 - Math.ceil(p.openLanes / 4) / 2) < 0.6)) shortRamp(0, (i + 0.5) / Math.ceil(p.openLanes / 4)); }
  if (kind === "levers" && up > p.handover && !ended) {
    const n = 14;
    for (let i = 0; i < n; i++) for (const f of [0, 1]) line([corner(f, p.handover, (i + 0.5) / n), corner(f, up, (i + 0.5) / n)], c.ramp2, 1, [2, 3]);
    climbs = [0, 1].flatMap((f) => Array.from({ length: n }, (_, i) => [{ face: f, a: corner(f, p.handover, (i + 0.5) / n), b: corner(f, up, (i + 0.5) / n) }]));
    climbs.push([{ face: 0, a: [0, -side(p.handover) / 2 - rampLength, 0], b: [0, -side(rampZ) / 2, rampZ], w: width * 0.7 }]);
  }
  // People.
  const along = (runs, t) => { const q = runs[Math.min(runs.length - 1, Math.floor(t * runs.length))], f = (t * runs.length) % 1; return [q, q.a.map((v, j) => v + (q.b[j] - v) * f)]; };
  const walkers = climbs.filter((r) => r.length);
  const climb = (i, down) => {
    if (!walkers.length) { const r = side(Math.min(up, open)) / 2, t = hash(i + 40), a = (hash(i + 77) - 0.5) * 2 * r0 * 0.8; return i % 2 ? [a, -r - 60 * t, 0] : [r + 60 * t, a, 0]; }
    const [q, at] = along(kind === "levers" && i % 2 ? walkers.at(-1) : walkers[i % walkers.length], (hash(i + 11) + (down ? -1 : 1) * tick * 0.06 + 40) % 1);
    if (q.face > 1) return null;
    if (q.w) at[0] += (hash(i + 5) - 0.5) * q.w;
    return at;
  };
  put(use.ascent * 0.55, (i) => climb(i, false)); put(use.ascent * 0.45, (i) => climb(i + 3000, true), c.back);
  const t = (side(z) / 2) * 0.92;
  put(use.set, (i) => [t * (2 * hash(i + 21) - 1), t * (2 * hash(i + 55) - 1), z]);
  put(use.ramps + use.remove, (i) => climb(i + 6000, i % 2) ?? [130 * hash(i), qy + 60 * hash(i + 3), 0], c.works);
  put(use.prepare, (i) => [(hash(i) - 0.5) * 230, (hash(i + 99) - 0.5) * 230, 0]);
  put(use.dress, (i) => { const f = i % 2, h = Math.min(z, Math.max(1, Math.min(cladDown, 145))); return corner(f, h, hash(i + 8)); });
  put(use.idle, (i) => [150 + 60 * hash(i + 14), -90 + 170 * hash(i + 15), 0], c.other);
  for (const [q, color] of dots) if (q) {
    const [x, y] = P(q); g.beginPath(); g.arc(x, y, 2.1, 0, 7); g.fillStyle = color; g.fill();
  }
  label([135, -160, 0], `Yard ${Math.round(yard).toLocaleString("en")} blocks`, 4, 18);
  label([-150, qy, 0], "Quarry", 0, -6);
  if (use.idle > 200) label([150, 85, 0], "No work today", -20, -8);
  // Scale.
  const nice = [50, 100, 200, 500].find((m) => m * scale > 45) ?? 500;
  g.strokeStyle = c.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 14 - nice * scale, Hh - 14); g.lineTo(W - 14, Hh - 14); g.stroke();
  g.font = "13px Inter, system-ui"; g.fillStyle = c.ink; g.textAlign = "right"; g.fillText(`${nice} m`, W - 14, Hh - 21); g.textAlign = "left";
}

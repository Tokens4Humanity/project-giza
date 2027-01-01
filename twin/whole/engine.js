// SPDX-License-Identifier: Apache-2.0
// One conserved ledger for the whole build, one step per day. No dependencies.
// Rules, inputs and limits: experiments/whole-build/README.md
import { levels } from "../model.js";
import { leverRules } from "./levers.js";

const H = 146.6,
  R = 115.15,
  G = 9.81,
  BASE = 4 * R * R;
export const side = (z) => 2 * R * Math.max(0, 1 - z / H);
export const PROPOSALS = ["straight", "wrap", "edge", "internal", "levers"];
export const FIXED = {
  quarryArea: 138000, // m², AERA's 2.76 million m³ at a mean depth of 20 m
  sled: 0.06, // sledge mass as a share of its load, 150 kg on 2.5 t
  helpers: 4, // De Haan 2009
  back: 1.0, // m/s, empty return
  gap: 15, // m between teams, Rosell Roig
  laneWidth: 4.5, // m, loaded lane and its return path
  edgeWidth: 3.8,
  edgeHeight: 4.26,
  wrapWidth: 5,
  headroom: 3,
  beams: [9, 9, 9, 8, 8], // nine over the chamber (Petrie), the rest assumed
  beamLevels: [48.84, 51.5, 54.2, 56.9, 59.6],
  graniteFrom: 42,
  graniteDensity: 2.7,
  smallGranite: 4, // t
  casingFootprint: 1.45, // m², gives about 1 m³ and 2.5 t
  casingDensity: 2.5,
  harborClimb: 40, // m from the river bank to the base
  fillDensity: 1.7,
  bulking: 1.3, // compacted fill from 1 m³ of solid waste
  dig: 1.5, // person-hours per m³ when waste runs out
  liftSeconds: 220, // Hodges, as reported by De Haan 2009: 200 s up 0.813 m and 20 s sideways
  liftHeight: 0.813,
  leverTeam: 8,
  setTeam: 8,
  boatCrew: 40,
  rampRoom: 5, // m² of ramp for each person: 40 people on 42 m of a 4.5 m lane
  yard: 8000, // blocks
  quarryStock: 10000,
  prepPeople: 2000,
  aswanPeople: 2500,
  slip: 0.061, // 3.5 degrees, Rosell Roig's terrace slips
  drink: 0.01, // m³ per person and day
  quarryWater: 0.225, // m³ per m³ of block, Burgos and Laroze: 150 to 300 L
  waterHours: 14, // person-hours per m³, 20 L over 500 m and back
  sledHours: 40,
  sledTimber: 0.25,
  ropeMetres: 60,
  ropeHours: 0.5, // per metre
  maxYears: 100,
};
export const TASKS = [
  "prepare", "quarry", "tura", "boats", "granite", "road", "ascent", "set",
  "ramps", "remove", "dress", "tools", "water",
];
export const BIND = [
  "site", "people", "quarry room", "route", "tracks", "terrace", "ramp",
  "Tura stone", "granite", "finish",
];
const B = Object.fromEntries(BIND.map((x, i) => [x, i]));
const CORE = 0, CASING = 1, SMALL = 2, BEAM = 3;

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function value(input, u) {
  const { low, high, scale } = input;
  if (scale === "log") return low * (high / low) ** u;
  if (scale === "int") return Math.min(high, low + Math.floor(u * (high - low + 1)));
  if (scale === "logint") return Math.round(low * (high / low) ** u);
  return low + (high - low) * u;
}
export const middle = (inputs) =>
  Object.fromEntries(inputs.map((i) => [i.id, value(i, 0.5)]));

// The published lane rule. A crew must clear a segment up, and one down, inside the interval.
export const sharedInterval = (spacing, up, down = FIXED.back, margin = 5) =>
  spacing / up + spacing / down + margin;
export const maxSpacing = (seconds, up, down = FIXED.back, margin = 5) =>
  (seconds - margin) / (1 / up + 1 / down);

export function gang(mass, slope, p) {
  const m = mass * 1000 * (1 + FIXED.sled), c = 1 / Math.sqrt(1 + slope * slope);
  return Math.max(2, Math.ceil((m * G * (slope + p.mu) * c) / p.pull));
}
// Person-hours to drag one load and walk back.
function drag(mass, path, slope, p, extraMinutes = 0) {
  const n = gang(mass, slope, p) + FIXED.helpers;
  return (n * (path / p.speed + (p.noReturn ? 0 : path / FIXED.back) + extraMinutes * 60)) / 3600;
}
const teamLength = (mass, p) => (gang(mass, p.grade, p) / 2) * 1.5 + 3;

export function courses(p) {
  const z = [...levels];
  const last = z[z.length - 1];
  for (let i = 1; i <= 14; i++) z.push(last + ((H - last) * i) / 14);
  const f = (y) =>
    y <= 3 ? 0.7188 : y <= 8 ? 0.7188 - ((y - 3) * 0.3702) / 5
      : y <= 13 ? 0.3486 - ((y - 8) * 0.2133) / 5 : 0;
  const out = [];
  let rockShape = 0, faces = 0;
  for (let i = 0; i + 1 < z.length; i++) {
    const a = z[i], b = z[i + 1], h = b - a, mid = (a + b) / 2;
    const gross = (BASE * H * ((1 - a / H) ** 3 - (1 - b / H) ** 3)) / 3;
    const share = Math.min(1, f(mid));
    rockShape += gross * share;
    faces += side(mid) * h;
    out.push({ z: a, h, mid, gross, share });
  }
  const scale = p.rock / rockShape, granite = p.graniteMass / FIXED.graniteDensity;
  const beamCount = FIXED.beams.reduce((x, y) => x + y);
  const beamVolume = (beamCount * p.beamMass) / FIXED.graniteDensity;
  const small = Math.max(0, granite - beamVolume);
  const zone = out.filter((c) => c.z >= FIXED.graniteFrom && c.z < FIXED.beamLevels[0]);
  for (const c of out) {
    const rock = Math.min(c.gross, c.gross * c.share * scale);
    let casing = Math.min((p.casing * side(c.mid) * c.h) / faces, (c.gross - rock) * 0.9);
    let gran = zone.includes(c) ? small / zone.length : 0;
    c.beams = 0;
    c.rock = rock;
    const casingBlock = FIXED.casingFootprint * c.h;
    c.casing = Math.round(casing / casingBlock);
    c.casingMass = casingBlock * FIXED.casingDensity;
    c.small = Math.round((gran * FIXED.graniteDensity) / FIXED.smallGranite);
    c.left = c.gross - rock - c.casing * casingBlock - gran;
  }
  FIXED.beamLevels.forEach((y, i) => {
    const c = out.find((q) => q.z + q.h > y);
    c.beams += FIXED.beams[i];
    c.left -= (FIXED.beams[i] * p.beamMass) / FIXED.graniteDensity;
  });
  for (const c of out) {
    c.coreVolume = p.footprint * c.h;
    c.core = Math.max(0, Math.round((c.left * (1 - p.mortar)) / c.coreVolume));
    c.coreMass = c.coreVolume * p.density;
  }
  return out;
}

// Everything a proposal decides, as functions of height.
export function route(kind, p, cs, opt = {}) {
  const F = FIXED, s = p.grade, sin = s / Math.hypot(1, s);
  const straight = kind === "straight" || kind === "internal" || kind === "levers";
  // Where a team in line no longer fits on one side.
  let limit = H;
  for (const c of cs)
    if (c.z > p.openHeight) {
      const room = kind === "internal" ? side(c.z) - 20 : side(c.z);
      if (room < teamLength(Math.max(c.coreMass, c.casingMass), p) + F.gap) {
        limit = c.z;
        break;
      }
    }
  if (kind === "levers") limit = p.handover;
  const straightTop = kind === "straight" ? limit : straight ? p.handover : p.openHeight;
  const width = (z) => Math.min(p.lanes * F.laneWidth, side(z));
  const outer = 4, face = H / R; // the retaining wall leans 4 to 1
  const reach = F.wrapWidth / (1 / face - 1 / outer);
  const wrapSection = (F.wrapWidth * reach) / 2;
  const turns = (z) =>
    kind === "wrap" ? Math.max(1, Math.min(p.starts, Math.floor((4 * side(z) * s) / (reach + F.headroom))))
      : kind === "edge" ? Math.max(1, Math.min(4, Math.floor((4 * side(z) * s) / (F.edgeHeight + F.headroom))))
        : 1;
  const ramp = (z, w) =>
    Math.max(0, z / s - (z * R) / H) * ((w * z) / 2 + (p.batter * z * z) / 3);
  // Cumulative fill needed before stone can arrive at height z, every 0.5 m.
  const step = 0.5, fill = [0], crest = [2000];
  let spiral = 0;
  for (let z = step; z < H + step; z += step) {
    const o = Math.min(z, p.openHeight);
    let v = p.openLanes * ramp(o, F.laneWidth);
    let area = z <= p.openHeight ? (p.openLanes * F.laneWidth * z) / s : 0;
    if (straight) {
      const top = Math.min(z, straightTop);
      v += ramp(top, width(top));
      if (z <= straightTop) area += (width(z) * z) / s;
    }
    if (kind === "wrap" && z <= limit) {
      spiral += (turns(z) * wrapSection * step) / sin;
      area += (turns(z) * F.wrapWidth * z) / sin;
    }
    v += spiral;
    fill.push(Math.max(fill[fill.length - 1], v));
    crest.push(Math.max(2000, area));
  }
  const at = (list, z) => list[Math.min(list.length - 1, Math.ceil(z / step - 1e-9))];
  const legs = (z) => {
    // path along the route and corners passed, from the ground to z
    let corners = 0;
    if ((kind === "wrap" || kind === "edge" || kind === "internal") && z > p.openHeight) {
      const from = kind === "internal" ? p.handover : p.openHeight;
      for (let y = from; y < z; y += Math.max(1, side(y)) * sin) corners++;
    }
    return { path: z / sin, corners };
  };
  // A sled that turns blocks the corner. With opt.closeUp the next team closes up meanwhile.
  const turn = (seconds) => (opt.closeUp ? Math.max(seconds, p.corner * 60) : seconds + p.corner * 60);
  const cycle = (h, mass) =>
    ((F.liftSeconds * h) / F.liftHeight) * Math.max(1, mass / 2.5) + p.leverReset * 60;
  // Optional rules for lever lines, experiments/lever-lines/PLAN.md. Without opt.levers nothing changes.
  const rules = opt.levers ? leverRules(p, cs, limit, { random, seed: opt.seed ?? 1, ...opt.levers }, { side, width }) : null;
  function lift(z, mass) {
    if (rules) return rules.lift(z, mass, F.leverTeam);
    // lever chain from the end of the route
    let seconds = 0, slow = 0;
    for (const c of cs)
      if (c.z >= limit - 1e-9 && c.z < z) {
        const t = cycle(c.h, mass);
        seconds += t;
        slow = Math.max(slow, t);
      }
    return {
      lines: Math.max(1, Math.floor((2 * side(z)) / p.leverSpace)),
      minutes: slow / 60,
      hours: (seconds * F.leverTeam) / 3600,
    };
  }
  // Lanes, minutes between loads and person-hours for one block.
  function ascent(z, mass) {
    const y = Math.min(z, limit), low = y <= p.openHeight || (straight && y <= straightTop);
    const cell = teamLength(mass, p) + F.gap;
    let lanes, seconds = cell / p.speed;
    if (y <= p.openHeight) lanes = p.openLanes + (straight ? Math.floor(width(y) / F.laneWidth) : 0);
    else if (low) lanes = Math.max(1, Math.floor(width(y) / F.laneWidth));
    else if (kind === "wrap") {
      lanes = turns(y);
      seconds = turn(seconds);
    } else if (kind === "edge") {
      const n = turns(y);
      lanes = n > 1 && !opt.noReturn ? n - 1 : n;
      seconds = turn(seconds);
      if (n === 1 && !opt.noReturn) seconds = Math.max(seconds, sharedInterval(side(y), p.speed));
    } else {
      lanes = 1;
      seconds = turn(seconds);
      if (!opt.noReturn) seconds = Math.max(seconds, sharedInterval(side(y) - 20, p.speed));
    }
    seconds = Math.max(seconds, (p.unload * 60) / 2); // two places to unload on each lane
    const { path, corners } = legs(y);
    const back = opt.noReturn ? 0 : path / F.back;
    const n = gang(mass, s, p) + F.helpers;
    const flat = 0.3 * side(z); // across the terrace
    let hours = (n * (path / p.speed + back + (corners * p.corner + p.unload) * 60 + flat / p.speed)) / 3600;
    const out = { lanes, minutes: seconds / 60, hours, lines: 0, liftMinutes: 0 };
    if (z > limit) {
      const l = lift(z, mass);
      out.hours += l.hours;
      if (rules) out.leverHours = l.hours;
      out.lines = l.lines;
      out.liftMinutes = l.minutes;
    }
    return out;
  }
  // Volume left out by recessed edge ramps on a course, as shares of core and casing.
  function omitted(c) {
    if (rules && opt.levers.O && c.z >= limit - 1e-9) return rules.omitted(c);
    if (kind !== "edge" || c.z <= p.openHeight || c.z >= limit) return [0, 0];
    const length = (turns(c.z) * c.h) / sin;
    const all = Math.min(0.9, (length * F.edgeWidth * F.edgeHeight) / c.gross);
    const faceArea = (4 * side(c.mid) * c.h) / 0.7862;
    return [all, Math.min(0.9, (length * F.edgeHeight) / faceArea)];
  }
  return {
    kind, limit, straightTop, straight, turns, ascent, omitted, width, rules,
    // Setting teams for stones left out: one for each lever line above the handover.
    infillTeams: (z) => (opt.levers?.O && z >= limit - 1e-9 ? rules.lines(z) : 2 * turns(z)),
    // Fill that no longer carries traffic when the work is at height z.
    spare(z) {
      if (opt.noRamps || z <= p.openHeight) return 0;
      const first = p.openLanes * ramp(p.openHeight, F.laneWidth);
      return kind === "internal" && z > p.handover ? fill[fill.length - 1] : first;
    },
    needs: (z) => (opt.noRamps ? 0 : at(fill, z)),
    crest: (z) => at(crest, z),
  };
}

// Days between loaded departures of one boat and its crew. Nothing here is taken from Merer.
export function voyage(p) {
  const people = FIXED.boatCrew, blocks = Math.max(1, Math.floor(p.boatLoad / 2.5));
  const load = (drag(2.5, p.turaRoad, 0, p, 20) * blocks) / (people * p.hours * p.fatigue);
  const unload = (blocks * 2.5 * 1) / (people * p.hours * p.fatigue); // one person-hour per tonne ashore
  return { blocks, days: load + unload + 2, load, unload };
}

export function simulate(kind, p, opt = {}) {
  if (opt.noReturn) p = { ...p, noReturn: true };
  const F = FIXED, cs = courses(p), way = route(kind, p, cs, opt), rnd = random(opt.seed ?? 1);
  // One sequence of work: every course upward, then the stones left out, downward.
  const seq = [], infill = [];
  for (const [i, c] of cs.entries()) {
    const [a, b] = way.omitted(c), core = Math.round(c.core * a), casing = Math.round(c.casing * b);
    seq.push({ c, course: i, n: [c.core - core, c.casing - casing, c.small, c.beams], infill: false });
    if (core + casing) infill.unshift({ c, course: i, n: [core, casing, 0, 0], infill: true });
  }
  const main = seq.length;
  seq.push(...infill);
  const total = [0, 0, 0, 0], ends = [[], [], [], []];
  for (const q of seq) for (let k = 0; k < 4; k++) ends[k].push((total[k] += q.n[k]));
  const mass = (q, k) => [q.c.coreMass, q.c.casingMass, F.smallGranite, p.beamMass][k];
  const volume = (q, k) => [q.c.coreVolume, F.casingFootprint * q.c.h][k];
  const cache = new Map();
  const ascent = (j, k) => {
    const id = j * 4 + k;
    if (!cache.has(id)) cache.set(id, way.ascent(seq[j].c.z, mass(seq[j], k)));
    return cache.get(id);
  };
  // Counters of blocks past each stage. cut, landed, yard, top, set.
  const cut = [0, 0, 0, 0], landed = [0, 0, 0, 0], yard = [0, 0, 0, 0], top = [0, 0, 0, 0], set = [0, 0, 0, 0];
  const at = [0, 1, 2, 3, 4].map(() => [0, 0, 0, 0]); // segment pointers for each counter
  const next = (stage, count, k) => {
    const e = ends[k];
    let j = at[stage][k];
    while (j < e.length && count[k] >= e[j]) j++;
    return (at[stage][k] = j);
  };
  let waste = 0, builtFill = 0, removed = 0, dug = 0, mortar = 0, energy = 0, rockCut = 0;
  let level = 0, prepLeft = opt.noPrep ? 0 : p.prep, dressed = 0, front = 0;
  let sleds = 0, sledWear = 0, ropeWear = 0, copper = 0, water = 0, timber = 0, timberPlaced = 0;
  let boatTurn = 0, bargeTurn = 0;
  const granitePot = [0, 0, 0, 0], debt = new Float64Array(TASKS.length); // hours owed to a task
  const afloat = [], tally = new Float64Array(TASKS.length), idleTotal = { idle: 0, rest: 0, absent: 0, support: 0, roster: 0 };
  const log = opt.log ? [] : null, days = opt.days ? [] : null;
  const bindDays = new Float64Array(BIND.length), bindAt = opt.bindAt ? cs.map(() => new Float64Array(BIND.length)) : null;
  const post = (d, from, to, item, q) => { if (log && q > 1e-9) log.push([d, from, to, item, q]); };
  const trip = voyage(p), eff = p.hours * p.fatigue;
  const ride = []; // beams that must climb with the terrace
  seq.forEach((q, j) => { if (q.n[BEAM] && q.c.z > way.straightTop) ride.push(j); });
  const rideCount = ride.reduce((a, j) => a + seq[j].n[BEAM], 0);
  const rideEnd = ride.length ? ends[BEAM][ride[ride.length - 1]] : 0;
  const gate = kind === "wrap" || kind === "edge" ? p.openHeight : way.straightTop;
  const slipGang = (p.beamMass * 1000 * G * (F.slip + p.mu)) / p.pull;
  const name = ["core", "casing", "granite", "beam"];
  const topArea = 0.97 * 0.6;
  const faceArea = (4 * R * 2 * Math.hypot(H, R)) / 2;
  let done = [null, null, null], d = 0, lastBlock = null; // prep, last block, all
  const boats = opt.boats ?? p.boats;
  const events = [];
  // Only counted with opt.levers: person-days on the lines, days when the lines ran out (full),
  // and days when that was what stopped the next stone (held).
  const onLines = opt.levers ? { days: 0, personDays: 0, peak: 0, held: 0, full: 0 } : null;
  const note = (d, text) => events.push([d, text]);
  let phase = prepLeft > 0 ? 0 : 1;
  if (phase) done[0] = 0;
  note(0, "Work starts on the site");
  const maxDays = (opt.maxYears ?? F.maxYears) * 365;
  const use = new Float64Array(TASKS.length);
  for (; d < maxDays; d++) {
    const doy = d % 365, flood = doy < p.season, hot = doy < 45 || doy >= 290;
    const roster = p.people * (flood ? 1 + p.floodExtra : 1);
    const support = roster * p.support, absent = (roster - support) * p.absent;
    const able = roster - support - absent;
    const off = d % 10 >= 10 - p.rest, storm = rnd() < p.storm / 365;
    use.fill(0);
    let bind = -1;
    // River. Boats and barges move on every day of the season.
    while (afloat.length && afloat[0][0] <= d) {
      const [, k, n] = afloat.shift();
      landed[k] += n;
      post(d, "river", "bank", name[k], n);
    }
    let crews = 0;
    if (flood && landed[CASING] + afloatOf(afloat, CASING) < total[CASING] && cut[CASING] > landed[CASING] + afloatOf(afloat, CASING)) {
      crews = Math.min(boats, able / F.boatCrew / 2);
      boatTurn += crews / trip.days;
      while (boatTurn >= 1) {
        boatTurn--;
        const n = Math.min(trip.blocks, cut[CASING] - landed[CASING] - afloatOf(afloat, CASING));
        if (n > 0) {
          afloat.push([d + 1, CASING, n]);
          post(d, "Tura", "river", "casing", n);
        }
      }
    }
    use[3] = crews * F.boatCrew;
    const granSent = landed[SMALL] + landed[BEAM] + afloatOf(afloat, SMALL) + afloatOf(afloat, BEAM);
    if (flood && granSent < total[SMALL] + total[BEAM]) {
      bargeTurn += p.barges / p.season;
      while (bargeTurn >= 1) {
        bargeTurn--;
        const k = cut[BEAM] > landed[BEAM] + afloatOf(afloat, BEAM) ? BEAM : SMALL;
        const n = Math.min(k === BEAM ? 1 : Math.floor(70 / F.smallGranite), cut[k] - landed[k] - afloatOf(afloat, k));
        if (n > 0) {
          afloat.push([d + 30, k, n]);
          afloat.sort((a, b) => a[0] - b[0]);
          debt[4] += 100 * 60 * eff; // a crew of 100 for a voyage of 60 days
          post(d, "Aswan", "river", name[k], n);
        }
      }
    }
    if (off || storm) {
      const rest = able - use[3];
      settle(d, roster, support, absent, rest, 0, use, storm && !off ? 2 : 1, -1);
      continue;
    }
    const day = eff * (hot ? p.heat : 1); // effective hours in one person-day
    let L = able * day - use[3] * day;
    const spend = (task, hours) => { L -= hours; use[task] += hours / day; };
    // Work owed since yesterday: tools, water, voyages, beams to raise.
    const drink = roster * F.drink;
    debt[12] += drink * F.waterHours;
    water += drink; post(d, "Nile", "used", "water", drink);
    let x;
    for (let i = TASKS.length - 1; i >= 0; i--) if (debt[i] > 0) {
      x = Math.min(L * 0.5, debt[i]);
      spend(i, x); debt[i] -= x;
    }
    let trips = 0, m3 = 0;
    if (phase === 0) {
      x = Math.min(L, prepLeft * eff, F.prepPeople * day);
      spend(0, x);
      prepLeft -= x / eff;
      bind = B.site;
      if (prepLeft <= 1e-6) { phase = 1; done[0] = d + 1; note(d + 1, "Site leveled. The first course can start"); }
    }
    // The working front: the first course not finished.
    const advance = () => {
      while (front < seq.length) {
        let open = false;
        for (let k = 0; k < 4; k++) if (set[k] < ends[k][front]) open = true;
        if (open) break;
        // Beams that ride with the terrace are raised by one course.
        if (rideCount && front < main && seq[front].c.z + seq[front].c.h > gate) {
          let left = 0;
          for (const j of ride) if (j > front) left += seq[j].n[BEAM];
          debt[6] += (left * slipGang * (seq[front].c.h / F.slip / p.speed + 3600)) / 3600;
        }
        front++;
        if (front === main && lastBlock === null) { lastBlock = d + 1; note(d + 1, "The top course is set"); }
      }
    };
    // Ramps, one course ahead of the front.
    let raising = false;
    if (front < main) {
      const z = seq[front].c.z, want = Math.min(way.limit, z + 2.5);
      const need = way.needs(want);
      if (builtFill < need - 1e-6) {
        raising = true;
        const mid = Math.min(want, way.limit) / 2;
        const perTonne = drag(2.5, p.quarryRoad + mid / p.grade, p.grade * 0.5, p, 20) / 2.5;
        const each = perTonne * F.fillDensity + p.fillWork;
        // Room for the people who place it, and for its sledges on tracks of their own.
        const room = ((way.crest(want) / F.rampRoom) * day) / p.fillWork;
        const track = (p.hours * 3600 * way.ascent(z, 2.5).lanes * p.speed) / (teamLength(2.5, p) + F.gap);
        const loads = (track * 2.5) / F.fillDensity;
        let q = Math.max(0, Math.min(need - builtFill, (L * 0.6) / each, room, loads));
        const fromWaste = Math.min(q, waste * F.bulking);
        const extra = q - fromWaste;
        if (extra > 0) { const hours = Math.min(L * 0.1, extra * F.dig); q = fromWaste + hours / F.dig; spend(8, hours); }
        const digUsed = Math.max(0, q - fromWaste);
        spend(8, q * each);
        waste -= fromWaste / F.bulking;
        dug += digUsed;
        builtFill += q;
        trips += (q * F.fillDensity) / 2.5;
        post(d, "waste", "ramp", "fill", fromWaste);
        post(d, "ground", "ramp", "fill", digUsed);
      }
      while (level < way.limit && way.needs(level + 0.5) <= builtFill + 1e-6) level += 0.5;
    }
    let laneMinutes = p.hours * 60 * (raising ? 1 - p.laneLoss : 1), usedLane = 0, usedLine = 0, usedTeam = 0;
    let why = -1, lineHours = 0, lineFull = false;
    const ready = (j) => (level >= Math.min(seq[j].c.z, way.limit) - 0.5) || seq[j].infill;
    for (let pass = 0; phase === 1 && pass < 2; pass++) {
      advance();
      if (front >= seq.length) break;
      const q0 = seq[front], z = q0.c.z, area = side(z) ** 2;
      const teams = q0.infill ? way.infillTeams(z) : Math.max(1, Math.floor((area * topArea) / p.teamSpace));
      // Beams that must ride with the terrace hold the work until they are all on it.
      const held = rideCount > 0 && front < main && z >= gate && top[BEAM] < rideEnd;
      if (held) why = B.granite;
      // Setting.
      for (let k = 3; k >= 0 && !held; k--) {
        for (;;) {
          const j = next(4, set, k);
          if (j > front + 1 || j >= seq.length) break;
          if (j >= main && front < main) break;
          const stock = top[k] - set[k];
          if (stock <= 0) break;
          const minutes = k === BEAM ? 300 : k === SMALL ? p.setTime * p.casingTime : p.setTime * (k === CASING ? p.casingTime : 1);
          const crew = k === BEAM ? 200 : F.setTeam;
          const load = k === BEAM ? minutes * 8 : minutes; // a beam takes the room of eight teams
          const free = teams * p.hours * 60 - usedTeam;
          let n = Math.min(stock, ends[k][j] - set[k], Math.max(0, Math.ceil(free / load)));
          if (n <= 0) { why = B.terrace; break; }
          const hours = (crew * minutes) / 60;
          const can = Math.floor(L / hours);
          if (can <= 0) { why = B.people; break; }
          n = Math.min(n, can);
          spend(7, n * hours);
          usedTeam += n * load;
          set[k] += n;
          const q = seq[j];
          energy += n * mass(q, k) * 1000 * G * q.c.mid;
          if (k < 2) mortar += (n * volume(q, k) * p.mortar) / (1 - p.mortar);
          post(d, "terrace", "placed", name[k], n);
          advance();
        }
      }
      if (front >= seq.length) break;
      // Ascent.
      const qf = seq[front], zf = qf.c.z;
      const cap = Math.max(20, (side(zf) ** 2 * 0.15) / 4);
      for (let k = 3; k >= 0; k--) {
        for (;;) {
          const j = next(3, top, k);
          if (j >= seq.length) break;
          const riding = k === BEAM && ride.includes(j);
          if (!riding && j > front + 1) break;
          if (j >= main && front < main) break;
          if (!riding && !ready(j)) { if (why < 0) why = B.ramp; break; }
          const stock = yard[k] - top[k];
          if (stock <= 0) break;
          const room = cap - (top[0] - set[0] + top[1] - set[1] + top[2] - set[2]);
          if (room <= 0 && k !== BEAM) { if (why < 0) why = B.terrace; break; }
          const a = riding ? way.ascent(Math.min(zf, way.straightTop), p.beamMass) : ascent(j, k);
          let n = Math.min(stock, ends[k][j] - top[k], k === BEAM ? 1 : Math.ceil(room));
          const takes = k === BEAM ? (p.hours * 60) / 2 : a.minutes / a.lanes; // a beam holds the ramp for half a day
          n = Math.min(n, Math.max(0, Math.ceil((laneMinutes - usedLane) / takes)));
          if (a.lines) n = Math.min(n, Math.max(0, Math.ceil((p.hours * 60 - usedLine) / (a.liftMinutes / a.lines))));
          if (n <= 0) { why = B.route; if (a.lines && usedLine >= p.hours * 60) lineFull = true; break; }
          const can = Math.floor(L / a.hours);
          if (can <= 0) { why = B.people; break; }
          n = Math.min(n, can);
          spend(6, n * a.hours);
          usedLane += n * takes;
          if (a.leverHours) lineHours += n * a.leverHours;
          if (a.lines) usedLine += (n * a.liftMinutes) / a.lines;
          top[k] += n;
          trips += n;
          post(d, "yard", "terrace", name[k], n);
        }
      }
    }
    if (phase === 1) advance();
    // Tracks from the quarry and the bank to the yard.
    let trackMinutes = p.hours * 60 * p.tracks;
    for (let k = 3; k >= 0; k--) {
      const src = k === CORE ? cut : landed;
      const kept = k === CORE ? F.yard : F.yard / 2;
      for (;;) {
        const j = next(2, yard, k);
        if (j >= seq.length) break;
        let n = Math.min(src[k] - yard[k], ends[k][j] - yard[k], kept - (yard[k] - top[k]));
        if (n <= 0) break;
        const m = mass(seq[j], k);
        let path, slope;
        if (k === CORE) {
          const depth = p.quarryDepth * Math.min(1, cut[CORE] / total[CORE]);
          path = Math.max(p.quarryRoad, depth / p.grade); slope = depth / path;
        } else { path = F.harborClimb / p.grade; slope = p.grade; }
        const each = drag(m, path, slope, p, 20);
        const takes = (teamLength(m, p) + F.gap) / p.speed / 60;
        n = Math.min(n, Math.max(0, Math.ceil(trackMinutes / takes)), Math.floor(L / each));
        if (n <= 0) break;
        spend(5, n * each);
        trackMinutes -= n * takes;
        yard[k] += n;
        trips += n;
        post(d, k === CORE ? "quarry" : "bank", "yard", name[k], n);
      }
    }
    // Aswan, then Tura, then the main quarry.
    const personDay = eff; // rates are for a full cool day
    let room = Math.min(F.aswanPeople * day, L * 0.25);
    for (const k of [BEAM, SMALL]) {
      if (cut[k] >= total[k]) continue;
      const each = ((k === BEAM ? p.beamMass : F.smallGranite) / F.graniteDensity / p.graniteRate) * personDay;
      granitePot[k] += room;
      spend(4, room);
      const n = Math.min(total[k] - cut[k], Math.floor(granitePot[k] / each));
      granitePot[k] -= n * each;
      cut[k] += n;
      post(d, "Aswan rock", "Aswan", name[k], n);
      break;
    }
    if (cut[CASING] < total[CASING] && cut[CASING] - landed[CASING] < 12000) {
      const j = next(0, cut, CASING), v = volume(seq[j], CASING) / (1 - p.breakage);
      const each = (v / p.quarryRate) * personDay + p.shapeCasing;
      const n = Math.min(ends[CASING][j] - cut[CASING], Math.floor((L * 0.25) / each));
      if (n > 0) { spend(2, n * each); cut[CASING] += n; post(d, "Tura rock", "Tura", "casing", n); }
    }
    let quarryRoom = (F.quarryArea / p.quarrySpace) * day, quarryWhy = -1;
    for (;;) {
      const j = next(0, cut, CORE);
      if (j >= seq.length) break;
      const v = seq[j].c.coreVolume, gross = v / (1 - p.breakage);
      const each = (gross / p.quarryRate) * personDay + p.shape;
      let n = Math.min(ends[CORE][j] - cut[CORE], F.quarryStock - (cut[CORE] - yard[CORE]));
      if (n <= 0) break;
      const byRoom = Math.floor(quarryRoom / each), byPeople = Math.floor(L / each);
      if (byRoom <= 0) { quarryWhy = B["quarry room"]; break; }
      if (byPeople <= 0) { quarryWhy = B.people; break; }
      n = Math.min(n, byRoom, byPeople);
      spend(1, n * each);
      quarryRoom -= n * each;
      cut[CORE] += n;
      const w = n * (gross - v) + n * gross * p.wasteRatio;
      waste += w;
      rockCut += n * v + w;
      m3 += n * gross;
      post(d, "Giza rock", "quarry", "core", n);
      post(d, "Giza rock", "waste", "fill", w * F.bulking);
    }
    // What stopped the next block.
    if (phase === 1 && front < seq.length) {
      if (why < 0) {
        const lack = (k) => top[k] - set[k] <= 0 && set[k] < ends[k][Math.min(front, seq.length - 1)];
        const k = [BEAM, SMALL, CASING, CORE].find(lack);
        if (k === BEAM || k === SMALL) why = landed[k] > top[k] ? B.people : B.granite;
        else if (k === CASING) why = landed[CASING] > yard[CASING] || yard[CASING] > top[CASING] ? B.people : B["Tura stone"];
        else if (yard[CORE] > top[CORE]) why = B.people;
        else if (cut[CORE] > yard[CORE]) why = trackMinutes <= 0 ? B.tracks : B.people;
        else why = quarryWhy >= 0 ? quarryWhy : B.people;
      }
      bind = why;
    }
    if (onLines && lineHours > 0) {
      const people = lineHours / day;
      onLines.days++;
      onLines.personDays += people;
      onLines.peak = Math.max(onLines.peak, people);
    }
    if (onLines && lineFull) onLines.full++;
    if (onLines && lineFull && why === B.route) onLines.held++;
    // Strip temporary works as soon as no load needs them. The rest waits for the last stone.
    const loose = opt.noFinish || phase === 0 ? 0 : (front >= seq.length ? builtFill : Math.min(builtFill, way.spare(seq[front].c.z))) - removed;
    if (loose > 1e-6 && (front >= seq.length || !raising)) {
      const zt = front >= seq.length ? way.limit * Math.cbrt(1 - removed / builtFill) : p.openHeight;
      const down = drag(2.5, p.quarryRoad + (0.4 * zt) / p.grade, 0, p, 10) / 2.5;
      const each = down * F.fillDensity + p.stripWork;
      const top = Math.max(0.5, Math.min(zt, way.straight ? way.straightTop : way.limit));
      const v = Math.max(0, Math.min(loose, (L * 0.9) / each, ((way.crest(top) / F.rampRoom) * day) / p.stripWork));
      spend(9, v * each);
      removed += v;
      trips += (v * F.fillDensity) / 2.5;
      post(d, "ramp", "dump", "fill", v);
    }
    // Dress the faces, from the top.
    if (phase === 1 && front >= main) {
      if (front >= seq.length && done[1] === null) { done[1] = d + 1; note(d + 1, "The last stone is set"); }
      const zi = front < seq.length ? seq[front].c.z : 0;
      if (!opt.noFinish) {
        if (dressed < faceArea - 1e-6) {
          const cover = kind === "wrap" && builtFill > 0 ? way.limit * Math.cbrt(Math.max(0, 1 - removed / Math.max(1, builtFill))) : zi;
          const free = faceArea * (1 - Math.max(0, cover) / H) ** 2;
          const y = H * (1 - Math.sqrt(dressed / faceArea)), fit = Math.max(8, ((4 * side(y)) / 1.5) * 3);
          const v = Math.max(0, Math.min(free - dressed, (Math.min(L, fit * day) / personDay) * p.dress));
          spend(10, (v / p.dress) * personDay);
          dressed += v;
          post(d, "rough face", "dressed face", "face", v);
        }
      }
      if (front >= seq.length && bind < 0) bind = B.finish;
      if (front >= seq.length && (opt.noFinish || (builtFill - removed <= 1e-6 && dressed >= faceArea - 1e-6))) done[2] = d + 1;
    }
    // Tools worn today are replaced tomorrow.
    const wear = trips / p.sledLife, rope = (trips / p.ropeLife) * F.ropeMetres, moving = (use[5] + use[6] + use[8] + use[9]) / 40;
    const more = Math.max(0, moving - sleds);
    sleds += more;
    sledWear += wear;
    ropeWear += rope;
    timber += (wear + more) * F.sledTimber;
    debt[11] += (wear + more) * F.sledHours + (rope + more * F.ropeMetres) * F.ropeHours;
    copper += (m3 * p.copper) / 1000;
    const wet = m3 * F.quarryWater;
    water += wet;
    debt[12] += wet * F.waterHours;
    post(d, "Nile", "used", "water", wet);
    post(d, "workshop", "in use", "sledge", wear + more);
    post(d, "in use", "worn", "sledge", wear);
    post(d, "workshop", "in use", "rope", rope + more * F.ropeMetres);
    post(d, "in use", "worn", "rope", rope);
    settle(d, roster, support, absent, 0, Math.max(0, L / day), use, 0, bind);
    if (done[2] !== null) { d++; note(d, "Ramps gone, faces dressed"); break; }
  }
  function afloatOf(list, k) { let n = 0; for (const a of list) if (a[1] === k) n += a[2]; return n; }
  function settle(d, roster, support, absent, rest, idle, use, stop, bind) {
    let sum = 0;
    for (let i = 0; i < use.length; i++) { tally[i] += use[i]; sum += use[i]; }
    idleTotal.idle += idle; idleTotal.rest += rest; idleTotal.absent += absent;
    idleTotal.support += support; idleTotal.roster += roster;
    const gap = roster - support - absent - rest - idle - sum;
    if (Math.abs(gap) > 1e-6 * roster) throw new Error(`people do not balance on day ${d}: ${gap}`);
    if (bind >= 0) {
      bindDays[bind]++;
      if (bindAt && phase === 1 && front < main) bindAt[seq[front].course][bind]++;
    }
    if (log) {
      log.push([d, "roster", "support", "people", support], [d, "roster", "absent", "people", absent]);
      if (rest) log.push([d, "roster", "rest", "people", rest]);
      if (idle) log.push([d, "roster", "idle", "people", idle]);
      use.forEach((n, i) => { if (n) log.push([d, "roster", TASKS[i], "people", n]); });
      log.push([d, "country", "roster", "people", roster]);
    }
    if (days) days.push({
      front, z: front < seq.length ? seq[front].c.z : H, set: set.slice(), yard: yard.map((v, k) => v - top[k]),
      top: top.map((v, k) => v - set[k]), quarry: cut[CORE] - yard[CORE], tura: cut[CASING] - landed[CASING],
      river: afloatOf(afloat, CASING), fill: builtFill - removed, level, use: Array.from(use), idle, rest, support, absent, roster,
      stop, bind, dressed: dressed / faceArea, cut: cut.slice(), landed: landed.slice(), inYard: yard.slice(), inTop: top.slice(),
    });
  }
  const years = (v) => (v === null ? Infinity : v / 365);
  return {
    kind, years: years(done[2]), lastStone: years(done[1]), summit: years(lastBlock), prep: years(done[0]),
    blocks: total.slice(), infill: infill.reduce((a, q) => a + q.n[0] + q.n[1], 0),
    fill: builtFill, removed, dug, waste, rockCut, energy, mortar, copper, water, timber, sledWear, ropeWear,
    limit: way.limit, tally: Array.from(tally), people: idleTotal, bindDays: Array.from(bindDays), bindAt,
    log, days, events, seq, courses: cs, way, main, placed: set.slice(), trip,
    balance: { cut, landed, yard, top, set, dressed: dressed / faceArea },
    ...(onLines ? { onLines } : {}),
  };
}

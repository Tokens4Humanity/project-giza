// SPDX-License-Identifier: Apache-2.0
// Reads postings only. It shares no code or state with the engine.
const OUTSIDE = new Set(["Giza rock", "Tura rock", "Aswan rock", "ground", "Nile", "workshop", "country", "rough face"]);
// Stages a stone must pass, in order.
const PATHS = {
  core: ["Giza rock", "quarry", "yard", "terrace", "placed"],
  casing: ["Tura rock", "Tura", "river", "bank", "yard", "terrace", "placed"],
  granite: ["Aswan rock", "Aswan", "river", "bank", "yard", "terrace", "placed"],
  beam: ["Aswan rock", "Aswan", "river", "bank", "yard", "terrace", "placed"],
};
export function audit(log, expected) {
  const book = new Map(), problems = [], key = (a, i) => a + "|" + i;
  let last = -1;
  const roster = new Map();
  for (const [n, [day, from, to, item, q]] of log.entries()) {
    const bad = (why) => problems.length < 20 && problems.push(`posting ${n}, day ${day}: ${why}`);
    if (!(q > 0) || !Number.isFinite(q)) bad(`quantity ${q}`);
    if (day < last) bad("out of order");
    last = day;
    if (item === "people") {
      if (from === "country") {
        const spent = roster.get(day) ?? 0;
        if (Math.abs(spent - q) > 1e-6 * q) bad(`tasks use ${spent} of ${q} people`);
        roster.delete(day);
      } else roster.set(day, (roster.get(day) ?? 0) + q);
      continue;
    }
    const path = PATHS[item];
    if (path) {
      const i = path.indexOf(from);
      if (i < 0 || path[i + 1] !== to) bad(`${item} cannot go from ${from} to ${to}`);
      if (!Number.isInteger(q)) bad("part of a block");
    }
    if (!OUTSIDE.has(from)) {
      const left = (book.get(key(from, item)) ?? 0) - q;
      if (left < -1e-4) bad(`${from} is short of ${item} by ${-left}`);
      book.set(key(from, item), left);
    }
    book.set(key(to, item), (book.get(key(to, item)) ?? 0) + q);
  }
  if (roster.size) problems.push(`${roster.size} days without a roster`);
  const has = (a, i) => book.get(key(a, i)) ?? 0;
  if (expected) {
    for (const [i, name] of ["core", "casing", "granite", "beam"].entries())
      if (has("placed", name) !== expected.blocks[i]) problems.push(`${name}: ${has("placed", name)} placed, ${expected.blocks[i]} designed`);
    if (Math.abs(has("ramp", "fill")) > 1e-3) problems.push(`${has("ramp", "fill")} m³ of ramp left standing`);
    if (Math.abs(has("dump", "fill") - expected.fill) > 1e-3) problems.push("ramp fill built and removed differ");
  }
  return { postings: log.length, problems, book: Object.fromEntries(book) };
}

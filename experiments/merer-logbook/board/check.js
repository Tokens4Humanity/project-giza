// Run: node check.js. Refuses pieces without a source and links to missing pieces.
const vm = require("vm"), fs = require("fs");
const c = {}; vm.createContext(c);
vm.runInContext(fs.readFileSync("board-data.js", "utf8") + fs.readFileSync("board-days.js", "utf8") + ";this.D=LOGBOOK;this.DP=PIECE_ENTRIES;this.Z=ZONES;this.L=LINKS;this.F=SOURCES;this.S=STATUS_LABELS", c);
const errors = [], ids = new Set();
for (const p of c.Z.flatMap(z => z.pieces)) {
  if (ids.has(p.id)) errors.push("duplicate id " + p.id); ids.add(p.id);
  if (p.kind !== "gap" && !p.src.length) errors.push("no source: " + p.id);
  if (!c.S[p.status]) errors.push("bad status: " + p.id);
  p.src.filter(s => !c.F[s]).forEach(s => errors.push(`unknown source ${s} in ${p.id}`));
}
c.L.forEach(([a, b]) => { if (!ids.has(a) || !ids.has(b)) errors.push(`bad link ${a} ${b}`); });
const days = new Set(c.D.map(d => d.id));
Object.entries(c.DP).forEach(([p, l]) => { if (!ids.has(p)) errors.push("unknown piece " + p); l.filter(d => !days.has(d)).forEach(d => errors.push("unknown entry " + d)); });
c.D.filter(d => !d.pdf).forEach(d => errors.push("no page: " + d.id));
console.log(`${days.size} logbook entries`);
console.log(errors.length ? errors.join("\n") : `ok: ${ids.size} pieces, ${c.L.length} links`);
process.exit(errors.length ? 1 : 0);

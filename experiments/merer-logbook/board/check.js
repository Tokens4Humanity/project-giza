// Run: node mural-check.js  . Refuses pieces without a source and links to missing pieces.
const vm = require("vm"), fs = require("fs");
const c = { OBJETOS: [] }; vm.createContext(c);
vm.runInContext(fs.readFileSync("mural-dados.js", "utf8") + fs.readFileSync("mural-dias.js", "utf8") + ";this.D=DIARIO;this.DP=DIAS_DA_PECA;this.Z=ZONAS;this.L=LIGAS;this.F=FONTES;this.S=SELOS", c);
const erros = [], ids = new Set();
for (const p of c.Z.flatMap(z => z.pecas)) {
  if (ids.has(p.id)) erros.push("duplicate id " + p.id); ids.add(p.id);
  if (p.kind !== "gap" && !p.src.length) erros.push("no source: " + p.id);
  if (!c.S[p.status]) erros.push("bad status: " + p.id);
  p.src.filter(s => !c.F[s]).forEach(s => erros.push(`unknown source ${s} in ${p.id}`));
}
c.L.forEach(([a, b]) => { if (!ids.has(a) || !ids.has(b)) erros.push(`bad link ${a} ${b}`); });
const dias = new Set(c.D.map(d => d.id));
Object.entries(c.DP).forEach(([p, l]) => { if (!ids.has(p)) erros.push("unknown piece " + p); l.filter(d => !dias.has(d)).forEach(d => erros.push("unknown entry " + d)); });
c.D.filter(d => !d.pdf).forEach(d => erros.push("no page: " + d.id));
console.log(`${dias.size} logbook entries`);
console.log(erros.length ? erros.join("\n") : `ok: ${ids.size} pieces, ${c.L.length} links`);
process.exit(erros.length ? 1 : 0);

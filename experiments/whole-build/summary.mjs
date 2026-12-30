// SPDX-License-Identifier: Apache-2.0
// Turns the raw runs into results.json, runs.csv, variants.csv, web/build.json and the tables in web/build.html.
// Usage: node experiments/whole-build/summary.mjs [folder with the raw runs]
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PROPOSALS, BIND, TASKS, random, voyage, middle } from "../../twin/whole/engine.js";
import { draws, inputs } from "./study.mjs";
const here = fileURLToPath(new URL(".", import.meta.url)), raw = process.argv[2] ?? `${here}raw`;
const rows = fs.readdirSync(raw).filter((f) => /^part-\d+\.jsonl$/.test(f)).sort().flatMap((f) => fs.readFileSync(`${raw}/${f}`, "utf8").trim().split("\n").map(JSON.parse));
const base = rows.filter((r) => r.what === "base"), ids = [...new Set(base.map((r) => r.id))].sort((a, b) => a - b), n = ids.length;
const P = draws(Math.max(...ids) + 1).map((d) => d.p), inf = (y) => y ?? Infinity;
const q = (list, f) => { const a = [...list].sort((x, y) => x - y), i = f * (a.length - 1), lo = a[Math.floor(i)], hi = a[Math.ceil(i)]; return lo === hi || !Number.isFinite(hi) ? hi : lo + (hi - lo) * (i % 1); };
const r1 = (x, d = 1) => (Number.isFinite(x) ? +x.toFixed(d) : null), share = (l, f) => r1(l.filter(f).length / l.length, 3);
const get = (kind, what = "base") => rows.filter((r) => r.kind === kind && r.what === what).sort((a, b) => a.id - b.id);
const proposals = {};
for (const k of PROPOSALS) {
  const b = get(k), y = b.map((r) => inf(r.years)), many = b.filter((r) => P[r.id].people >= 20000), crew = get(k, "crew").map((r) => r.people ?? Infinity);
  const zones = Array.from({ length: 15 }, (_, i) => {
    const t = b.reduce((a, r) => a.map((v, j) => v + r.zones[i][j]), new Array(BIND.length).fill(0)), s = t.reduce((a, v) => a + v, 0);
    return { from: i * 10, days: Math.round(s / n), share: Object.fromEntries(BIND.map((x, j) => [x, r1(t[j] / (s || 1), 3)]).filter((x) => x[1] >= 0.005)) };
  });
  const part = get(k).filter((r) => r.id < 100);
  proposals[k] = {
    years: Object.fromEntries([0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95].map((f) => [`p${f * 100}`, r1(q(y, f))])),
    lastStone: r1(q(b.map((r) => inf(r.last)), 0.5)), within5: share(y, (v) => v <= 5), within20: share(y, (v) => v <= 20), within27: share(y, (v) => v <= 27), within100: share(y, (v) => v <= 100),
    count20: y.filter((v) => v <= 20).length, count27: y.filter((v) => v <= 27).length, stoneWithin20: share(b, (r) => inf(r.last) <= 20),
    with20000people: { draws: many.length, within20: share(many, (r) => inf(r.years) <= 20), median: r1(q(many.map((r) => inf(r.years)), 0.5)) },
    breaks: { teamNoLongerFits: [0.1, 0.5, 0.9].map((f) => r1(q(b.map((r) => r.limit), f))) },
    rampVolume: [0.1, 0.5, 0.9].map((f) => Math.round(q(b.map((r) => r.fill), f))), idle: r1(q(b.map((r) => r.idle), 0.5), 3),
    smallestRoster: { draws: crew.length, never: crew.filter((v) => v === Infinity).length, p10: r1(q(crew, 0.1), 0), p25: r1(q(crew, 0.25), 0), p50: r1(q(crew, 0.5), 0), p75: r1(q(crew, 0.75), 0) },
    leaveOut: Object.fromEntries([["complete", part], ...["noReturn", "noRamps", "noEnds", "nothing"].map((w) => [w, get(k, w)])].map(([w, l]) => [w, { median: r1(q(l.map((r) => inf(r.years)), 0.5)), within20: share(l, (r) => inf(r.years) <= 20) }])),
    tasks: Object.fromEntries(TASKS.map((t, j) => [t, r1(b.reduce((a, r) => a + r.tally[j] / r.roster, 0) / n, 4)])), zones,
  };
}
// How much of the spread each input explains by itself. Years above 100 count as 100.
const explain = (y, x) => {
  const order = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((v) => v[1]), m = y.reduce((a, b) => a + b, 0) / y.length;
  let between = 0;
  for (let b = 0; b < 10; b++) { const s = order.slice(Math.floor((b * y.length) / 10), Math.floor(((b + 1) * y.length) / 10)).map((i) => y[i]), a = s.reduce((p, c) => p + c, 0) / s.length; between += s.length * (a - m) ** 2; }
  return between / y.reduce((a, v) => a + (v - m) ** 2, 0);
};
const sensitivity = {}, rnd = random(77);
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
for (const k of PROPOSALS) {
  const y = get(k).map((r) => Math.min(100, inf(r.years)));
  const list = inputs.map((i) => [i.id, r1(explain(y, ids.map((d) => P[d][i.id])), 3)]).sort((a, b) => b[1] - a[1]);
  const control = Array.from({ length: 200 }, () => explain(mix(y), ids.map((d) => P[d].people)));
  sensitivity[k] = { shuffled95: r1(q(control, 0.95), 3), top: Object.fromEntries(list.slice(0, 6)) };
}
// Best designs, run after the first results, and the audited ledgers.
const extra = fs.existsSync(`${raw}/extra.jsonl`) ? fs.readFileSync(`${raw}/extra.jsonl`, "utf8").trim().split("\n").map(JSON.parse) : [];
const bestDesign = {};
for (const k of PROPOSALS) for (const crew of ["drawn", 40000]) for (const closeUp of [false, true]) {
  const l = extra.filter((r) => r.what === "choices" && r.kind === k && r.crew === crew && r.closeUp === closeUp);
  if (!l.length) continue;
  const y = l.map((r) => inf(r.years)), used = {};
  for (const r of l) { const d = JSON.stringify(r.design); used[d] = (used[d] ?? 0) + 1; }
  (bestDesign[k] ??= []).push({ people: crew, nextTeamClosesUp: closeUp, draws: l.length, within20: share(y, (v) => v <= 20), within27: share(y, (v) => v <= 27), median: r1(q(y, 0.5)), p10: r1(q(y, 0.1)), p90: r1(q(y, 0.9)), mostOften: Object.entries(used).sort((a, b) => b[1] - a[1])[0] });
}
const audits = extra.filter((r) => r.what === "audit"), audited = { ledgers: audits.length, postings: audits.reduce((a, r) => a + r.postings, 0), problems: audits.reduce((a, r) => a + r.problems, 0) };
// The second model, same draws.
const second = `${raw}/second.jsonl`;
if (!fs.existsSync(second)) fs.writeFileSync(second, execFileSync("python3", [`${here}second_model.py`, `${raw}/draws.jsonl`], { maxBuffer: 1e8 }));
const other = Object.fromEntries(fs.readFileSync(second, "utf8").trim().split("\n").map(JSON.parse).map((r) => [r.id, r]));
const gaps = {}, all = []; let agree = 0;
for (const k of PROPOSALS) {
  const g = [];
  for (const r of get(k)) {
    const a = inf(r.years), b = other[r.id][k];
    if ((a <= 20) === (b <= 20)) agree++;
    if (a <= 100 && b <= 100) g.push(Math.abs(b / a - 1));
  }
  all.push(...g);
  gaps[k] = { compared: g.length, median: r1(q(g, 0.5), 4), within25: share(g, (v) => v <= 0.25), worst: r1(q(g, 1), 3) };
}
const any = (get) => Object.fromEntries([20, 27].map((t) => [`in${t}`, ids.filter((id) => PROPOSALS.some((k) => get(id, k) <= t)).length]));
const ledgerYears = Object.fromEntries(PROPOSALS.map((k) => [k, Object.fromEntries(get(k).map((r) => [r.id, inf(r.years)]))]));
const counts = { ledger: any((id, k) => ledgerYears[k][id]), secondModel: { ...any((id, k) => other[id][k]), ...Object.fromEntries(PROPOSALS.map((k) => [k, { in20: ids.filter((id) => other[id][k] <= 20).length, in27: ids.filter((id) => other[id][k] <= 27).length }])) } };
const pass = ids.map((id) => PROPOSALS.filter((k) => inf(base.find((r) => r.kind === k && r.id === id).years) <= 20));
const trips = ids.map((id) => voyage(P[id]).days), rock = base.map((r) => r.rock);
const results = {
  draws: n, seed: 4500, inputs: inputs.length, audited, proposals, bestDesign, sensitivity,
  anyWayUp: counts, anyWithin20: share(pass, (x) => x.length > 0), allWithin20: pass.filter((x) => x.length === 5).length, noneWithin20: share(pass, (x) => !x.length),
  secondModel: { overall: { compared: all.length, median: r1(q(all, 0.5), 4), within25: share(all, (v) => v <= 0.25), sameAnswerAt20: r1(agree / base.length, 3) }, ...gaps },
  merer: { predicted: [0.1, 0.5, 0.9].map((f) => r1(q(trips, f))), observed: 5.4, inside: q(trips, 0.1) <= 5.4 && q(trips, 0.9) >= 5.4 },
  quarry: { cut: [0.1, 0.5, 0.9].map((f) => Math.round(q(rock, f))), missing: 2760000 },
};
fs.writeFileSync(`${here}results.json`, JSON.stringify(results, null, 1) + "\n");
fs.writeFileSync(`${here}runs.csv`, ["draw,proposal,years,last_stone_year,summit_year,ramp_m3,rock_cut_m3,idle_share,second_model_years", ...base.sort((a, b) => a.id - b.id || PROPOSALS.indexOf(a.kind) - PROPOSALS.indexOf(b.kind)).map((r) => [r.id, r.kind, r.years ?? ">100", r.last ?? ">100", r.summit ?? ">100", r.fill, r.rock, r.idle, other[r.id][r.kind]].join())].join("\n") + "\n");
const more = [...rows.filter((r) => r.what !== "base"), ...extra].filter((r) => r.what !== "audit");
fs.writeFileSync(`${here}variants.csv`, ["draw,proposal,run,people,next_team_closes_up,years,smallest_roster,design", ...more.sort((a, b) => (a.what < b.what ? -1 : a.what > b.what ? 1 : a.id - b.id || PROPOSALS.indexOf(a.kind) - PROPOSALS.indexOf(b.kind))).map((r) => [r.id, r.kind, r.what, r.crew ?? "drawn", r.closeUp ?? false, r.what === "crew" ? "" : (r.years ?? ">100"), r.what === "crew" ? (r.people ?? ">100000") : "", r.design ? Object.entries(r.design).map((x) => x.join(" ")).join(" ") : ""].join())].join("\n") + "\n");
// The page opens on the draw that lies closest to the middle of all five ways up.
const typical = ids.map((id) => [id, Math.max(...PROPOSALS.map((k) => Math.abs(Math.log(Math.min(100, ledgerYears[k][id]) / Math.min(100, proposals[k].years.p50)))))]).sort((a, b) => a[1] - b[1])[0][0];
// The page: inputs, a few scenarios and the spread.
const best = ids.map((id, i) => ({ id, n: pass[i].length, people: P[id].people })).filter((d) => d.n).sort((a, b) => b.n - a.n || a.people - b.people)[0];
const PAPER = { people: 60000, hours: 10, rest: 1, storm: 10, fatigue: 0.95, heat: 1, speed: 0.15, pull: 300, mu: 0.2, grade: 0.12278, corner: 2.8, openLanes: 12, openHeight: 10, rock: 0, mortar: 0, footprint: 1.61, unload: 5, barges: 40 };
const short = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, +v.toPrecision(7)]));
fs.writeFileSync(new URL("../../web/build.json", import.meta.url), JSON.stringify({
  inputs, short: ["people", "hours", "quarryRate", "speed", "unload", "corner", "lanes", "setTime"],
  spread: Object.fromEntries(PROPOSALS.map((k) => [k, { draws: n, middle: Math.round(proposals[k].years.p50), in20: proposals[k].count20, in27: proposals[k].count27 }])),
  presets: {
    typical: { name: `Draw ${typical}, a middle result`, p: short(P[typical]), seed: 4500 + typical, kind: "levers" },
    middle: { name: "Middle of every range, kinder than most", p: {} },
    crowd: { name: "Middle values, 40,000 people", p: { people: 40000 } },
    good: { name: `Draw ${best.id}: ${best.n} of 5 fit in 20 years`, p: short(P[best.id]), seed: 4500 + best.id },
    paper: { name: "Hours and pace of the edge ramp paper", p: PAPER, kind: "edge" },
    slow: { name: `Draw ${ids[0]}, picked by order`, p: short(P[ids[0]]), seed: 4500 + ids[0] },
  },
}) + "\n");
// Static tables of the page.
const NAMES = { straight: "Straight ramp", wrap: "Wrapping ramp", edge: "Recessed edge ramps", internal: "Internal ramp", levers: "Ramp, then levers" };
const OF = { site: "other", people: "people", "quarry room": "supply", route: "route", tracks: "supply", terrace: "terrace", ramp: "works", "Tura stone": "supply", granite: "supply", finish: "other" };
const SAY = { route: "Room on the route", people: "Too few people", works: "Ramp not ready", terrace: "Room on top", supply: "Stone not here yet", other: "Clearing" };
const pc = (x) => (x > 0 && x < 0.01 ? "under 1%" : `${Math.round(100 * x)}%`), yr = (x) => (x === null ? "over 100" : String(Math.round(x)));
const best40 = (k) => { const x = (bestDesign[k] ?? []).find((v) => v.people === 40000 && !v.nextTeamClosesUp); return x ? `${Math.round(x.within20 * x.draws)} in 20 years, ${Math.round(x.within27 * x.draws)} in 27` : ""; };
const spanRow = (k) => {
  const x = proposals[k], lo = x.years.p10 ?? 100, hi = x.years.p90 ?? 100, mid = x.years.p50 ?? 100;
  return `<tr><th scope="row">${NAMES[k]}</th><td data-name="Years"><div class="span" role="img" aria-label="${yr(x.years.p10)} to ${yr(x.years.p90)} years, middle ${yr(x.years.p50)}"><i style="left:${lo}%;width:${(hi - lo).toFixed(1)}%"></i><b style="left:${mid}%"></b><u style="left:20%"></u><u style="left:27%"></u></div>${yr(x.years.p10)} to ${yr(x.years.p90)}, middle ${yr(x.years.p50)}</td><td data-name="Done in 20 years">${x.count20} (${pc(x.within20)})</td><td data-name="Done in 27 years">${x.count27} (${pc(x.within27)})</td><td data-name="Best layout, 40,000 people, of 100">${best40(k)}</td></tr>`;
};
const bands = [[0, 2], [2, 5], [5, 8], [8, 11], [11, 15]];
const heat = bands.map(([a, b]) => `<tr><th scope="row">${a * 10} to ${b === 15 ? 147 : b * 10} m</th>${PROPOSALS.map((k) => {
  const sum = {}; let all = 0;
  for (const z of proposals[k].zones.slice(a, b)) for (const [w, v] of Object.entries(z.share)) { sum[OF[w]] = (sum[OF[w]] ?? 0) + v * z.days; all += v * z.days; }
  const [w, v] = Object.entries(sum).sort((x, y) => y[1] - x[1])[0];
  return `<td><i style="background:var(--${w})"></i>${SAY[w]} ${pc(v / all)}</td>`;
}).join("")}</tr>`).join("\n");
const table = `<table class="results"><thead><tr><th>Way up</th><th>Years, 8 in 10 draws. Dashed lines: 20 and 27</th><th>Done in 20 years, of ${n}</th><th>Done in 27 years, of ${n}</th><th>Best layout, 40,000 people, of 100</th></tr></thead><tbody>\n${PROPOSALS.map(spanRow).join("\n")}\n</tbody></table>
<h2>What stops the work at each height</h2>
<p>The constraint that held back the next stone on the most days, and its share of those days.</p>
<div class="wide"><table class="heat"><thead><tr><th>Height</th>${PROPOSALS.map((k) => `<th>${NAMES[k]}</th>`).join("")}</tr></thead><tbody>\n${heat}\n</tbody></table></div>`;
const page = new URL("../../web/build.html", import.meta.url), html = fs.readFileSync(page, "utf8");
fs.writeFileSync(page, html.replace(/(<!--TABLES-->)[\s\S]*?(<!--\/TABLES-->)/, (_, a, b) => `${a}\n${table}\n${b}`));
console.log(JSON.stringify(audited)); for (const [k, l] of Object.entries(bestDesign)) for (const x of l) console.log(k, JSON.stringify(x));
console.log(JSON.stringify({ n, any: counts, typical, all5: results.allWithin20, second: results.secondModel.overall, merer: results.merer, quarry: results.quarry, best }));
for (const k of PROPOSALS) { const x = proposals[k]; console.log(k, JSON.stringify(x.years), "w20", x.within20, "20k", JSON.stringify(x.with20000people), "crew", JSON.stringify(x.smallestRoster), "\n  leave", JSON.stringify(x.leaveOut), "\n  sens", JSON.stringify(sensitivity[k]), "lim", x.breaks.teamNoLongerFits.join(), "idle", x.idle); }

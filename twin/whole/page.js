// SPDX-License-Identifier: Apache-2.0
import { simulate, PROPOSALS, TASKS, BIND, middle, side } from "./engine.js";
import { Select } from "./select.js";
import { audit } from "./audit.js";
import { advance, draw, palette } from "./scene.js";

if (typeof document === "undefined") {
  // The same file is the worker that builds.
  onmessage = ({ data: { kind, p, seed, books, id, closeUp, noReturn } }) => {
    const r = simulate(kind, p, { seed, days: !books, log: books, closeUp, noReturn });
    if (books) {
      const done = Number.isFinite(r.years);
      const a = audit(r.log, done ? { blocks: r.blocks, fill: r.fill } : null);
      return postMessage({ id, books: true, postings: a.postings, problems: a.problems, done });
    }
    const n = r.days.length, f = {}, make = (k, get) => { const a = (f[k] = new Float32Array(n)); for (let i = 0; i < n; i++) a[i] = get(r.days[i]); };
    for (const k of ["front", "z", "fill", "idle", "rest", "support", "absent", "roster", "stop", "bind", "dressed", "quarry", "tura", "river"]) make(k, (d) => d[k]);
    for (const k of ["set", "top", "yard", "cut", "landed", "inYard", "inTop"]) for (let j = 0; j < 4; j++) make(k + j, (d) => d[k][j]);
    TASKS.forEach((t, j) => make(`use ${t}`, (d) => d.use[j]));
    const { years, lastStone, summit, prep, blocks, fill, limit, main, events, infill, rockCut } = r;
    postMessage({ id, n, fields: f, kind, p, years, lastStone, summit, prep, blocks, fill, limit, main, events, infill, rockCut,
      count: r.seq.length, levels: r.courses.map((c) => c.z), turns: r.courses.map((c) => r.way.turns(c.z)),
      seqZ: r.seq.map((q) => q.c.z), ends: r.seq.map((q) => q.n[0]), course: r.seq.map((q) => q.course) }, Object.values(f).map((a) => a.buffer));
  };
} else start();

function start() {
  const $ = (id) => document.getElementById(id), num = (x, d = 0) => x.toLocaleString("en", { maximumFractionDigits: d, minimumFractionDigits: d });
  const NAMES = { straight: "Straight ramp", wrap: "Wrapping ramp", edge: "Recessed edge ramps", internal: "Internal ramp", levers: "Ramp, then levers" };
  const GROUPS = [["route", "Room on the route"], ["people", "Too few people"], ["works", "Ramp not ready"], ["terrace", "Room on top"], ["supply", "Stone not here yet"], ["other", "Clearing or finishing"]];
  const OF = { site: "other", people: "people", "quarry room": "supply", route: "route", tracks: "supply", terrace: "terrace", ramp: "works", "Tura stone": "supply", granite: "supply", finish: "other" };
  const SAY = { site: "The site is still being cleared and leveled.", people: "People. Every hour of the day is used.", "quarry room": "The quarry. No more cutters fit.",
    route: "The way up. No more teams fit on it.", tracks: "The tracks from the quarry.", terrace: "The top. No more setting teams fit.", ramp: "The ramp. It has not reached this course.",
    "Tura stone": "Casing stone. The boats have not brought enough.", granite: "Granite from Aswan has not arrived.", finish: "Nothing. The stone is set. Ramps are being removed." };
  const LABEL = { quarry: "Quarry", ascent: "Going up", road: "To the yard", set: "Setting", ramps: "Build ramps", remove: "Remove ramps", tura: "Tura quarry", boats: "Boats", granite: "Granite", tools: "Tools", water: "Water", dress: "Dressing", prepare: "Leveling" };
  let data, run, day = 0, playing = false, last = 0, tick = 0, kind = "levers", p, colors = palette(), whole = false, job = 0, timer, seed = 1;
  const mirrors = new Map();
  let preset;
  const speed = Select($("speed"), "Playback speed", {
    60: "2 months a second", 365: "1 year a second", 1100: "3 years a second"
  }, "365", () => {});
  const worker = new Worker(document.querySelector("script[src*='build.js']").src);
  const ask = () => ({ kind, p, seed, closeUp: $("close").checked, noReturn: $("vanish").checked });
  const build = () => { $("busy").hidden = false; job++; $("books").textContent = ""; worker.postMessage({ ...ask(), id: job }); };
  worker.onmessage = ({ data: r }) => {
    if (r.id !== job) return;
    if (r.books) {
      $("books").textContent = r.problems.length ? `The books do not balance: ${r.problems[0]}` : `${num(r.postings)} postings read. No stone, worker or ramp is missing${r.done ? "" : ", up to year 100"}.`;
      return;
    }
    const at = run ? day / run.n : 0.25, turns = r.turns, levels = r.levels;
    r.turns = (z) => { let i = levels.findIndex((q) => q > z); return turns[Math.max(0, (i < 0 ? levels.length : i) - 1)]; };
    r.top = 146.6;
    r.quarryNear = 330;
    r.fields.low = r.fields.front.map((f) => (f >= r.main && f < r.count ? r.seqZ[f] : 0));
    for (let i = 0; i < r.n; i++) if (r.fields.front[i] >= r.main) r.fields.z[i] = 146.6;
    r.average = (d) => {
      const a = Math.max(0, Math.min(r.n - 10, d - (d % 10))), b = Math.min(r.n, a + 10), o = {};
      for (const k of [...TASKS.map((t) => `use ${t}`), "idle", "rest", "support", "absent"]) { let s = 0; for (let i = a; i < b; i++) s += r.fields[k][i]; o[k.replace("use ", "")] = s / (b - a); }
      return o;
    };
    run = r;
    $("time").max = r.n - 1;
    day = Math.min(r.n - 1, Math.round(at * r.n));
    $("busy").hidden = true;
    $("answer").textContent = Number.isFinite(r.years) ? `Done in ${num(r.years, 1)} years. ${r.years <= 20 ? "Within 20." : r.years <= 27 ? "Within 27, not 20." : "Longer than 27."}` : "Not finished after 100 years.";
    const s = data.spread[r.kind], part = (k) => (k > 0 && k < s.draws / 100 ? "under 1%" : `${num((100 * k) / s.draws)}%`);
    $("typical").textContent = `Across all ${s.draws} sets of inputs, the middle for this way up is ${num(s.middle)} years. ${s.in20} (${part(s.in20)}) finish in 20 years and ${s.in27} (${part(s.in27)}) in 27.`;
    $("block").max = r.blocks[0];
    strip(); show(); trace();
  };
  function strip() {
    const v = $("strip"), k = devicePixelRatio || 1, W = v.clientWidth, H = v.clientHeight;
    v.width = W * k; v.height = H * k;
    const g = v.getContext("2d"); g.scale(k, k); g.clearRect(0, 0, W, H);
    const F = run.fields, band = 16, top = 4, foot = H - 18;
    for (let x = 0; x < W; x++) {
      const a = Math.floor((x / W) * run.n), b = Math.max(a + 1, Math.floor(((x + 1) / W) * run.n)), n = {};
      for (let i = a; i < b; i++) if (F.bind[i] >= 0) n[F.bind[i]] = (n[F.bind[i]] ?? 0) + 1;
      const best = Object.entries(n).sort((q, w) => w[1] - q[1])[0];
      if (best) { g.fillStyle = colors[OF[BIND[best[0]]]]; g.fillRect(x, foot - band, 1.5, band); }
    }
    g.beginPath();
    for (let x = 0; x <= W; x += 2) { const i = Math.min(run.n - 1, Math.floor((x / W) * run.n)), y = foot - band - 3 - (F.z[i] / 146.6) * (foot - band - 3 - top); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = colors.ink; g.lineWidth = 2; g.stroke();
    g.font = "13px Inter, system-ui"; g.fillStyle = colors.muted; g.fillText("Height", 4, 16);
    const years = run.n / 365, step = [1, 2, 5, 10, 20].find((s) => (W * s) / years > 48) ?? 20;
    for (let y = step; y < years - step * 0.25; y += step) { const x = (y / years) * W; g.fillRect(x, foot, 1, 4); g.fillText(y === step ? `${y} ${y > 1 ? "years" : "year"}` : String(y), x - (y > 9 ? 7 : 4), H - 2); }
    for (const line of [20, 27]) {
      const x = (line / years) * W;
      if (x >= W) continue; g.setLineDash([4, 3]); g.strokeStyle = colors.people; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, foot); g.stroke(); g.setLineDash([]); g.fillStyle = colors.ink; if (x < W - 24) g.fillText(line, x + 5, 14);
    }
  }
  const list = (el, rows) => (el.innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(""));
  function show() {
    if (!run) return;
    const F = run.fields, i = day, f = F.front[i], done = F.set0[i] + F.set1[i] + F.set2[i] + F.set3[i], all = run.blocks.reduce((a, b) => a + b);
    $("time").value = i;
    $("time").setAttribute("aria-valuetext", `Year ${Math.floor(i / 365) + 1}`);
    const fill = f >= run.main && f < run.count;
    $("date").innerHTML = `Year ${Math.floor(i / 365) + 1}<small>${fill ? `Filling the recesses at ${num(run.seqZ[f])} m` : f >= run.count ? "All stone set" : `Course ${f + 1} at ${num(F.z[i])} m`}${i % 365 < run.p.season ? ". Boats sail" : ""}</small>`;
    let b = F.bind[i]; for (let j = i; b < 0 && j > Math.max(0, i - 6); j--) b = F.bind[j];
    $("stop").textContent = i === run.n - 1 && Number.isFinite(run.years) ? "Nothing. Work is over." : (SAY[BIND[b]] ?? "A rest day.");
    list($("stone"), [["Set", `${num(done)} (${num((100 * done) / all)}%)`], ["Waiting on top", num(F.top0[i] + F.top1[i] + F.top2[i] + F.top3[i])], ["In the yard", num(F.yard0[i] + F.yard1[i] + F.yard2[i] + F.yard3[i])],
      ["Cut, in the quarry", num(F.quarry[i])], ["Casing at Tura", num(F.tura[i])], ["Casing on the river", num(F.river[i])], ["Ramps standing", `${num(F.fill[i])} m³`]]);
    const u = run.average(i), total = Object.values(u).reduce((a, x) => a + x, 0);
    const bars = [...TASKS.map((t) => [LABEL[t], u[t], ""]), ["No work", u.idle, "off"], ["Resting", u.rest, "off"], ["Food and care", u.support, "off"], ["Ill or hurt", u.absent, "off"]].filter((x) => x[1] >= 1);
    $("crews").innerHTML = bars.map(([n, v, c]) => `<div class="bar ${c}"><span>${n}</span><span><b style="width:${(100 * v) / total}%"></b></span><span>${num(v)}</span></div>`).join("");
    draw($("scene"), run, i, tick, colors, whole);
  }
  // First day a counter reaches n.
  const reach = (a, n) => { let lo = 0, hi = a.length - 1; if (a[hi] < n) return null; while (lo < hi) { const m = (lo + hi) >> 1; a[m] >= n ? (hi = m) : (lo = m + 1); } return lo; };
  function trace() {
    const n = Math.max(1, Math.min(run.blocks[0], Math.round(+$("block").value || 1))), F = run.fields;
    $("block").value = n;
    let sum = 0, j = 0; while (j < run.ends.length && sum + run.ends[j] < n) sum += run.ends[j++];
    const say = (d) => (d === null ? "not within 100 years" : `year ${Math.floor(d / 365) + 1}, day ${(d % 365) + 1}`);
    $("trail").innerHTML = [["Cut in the quarry", F.cut0], ["Dragged to the yard", F.inYard0], ["Raised to the top", F.inTop0], ["Set", F.set0]].map(([t, a]) => `<li>${t}: ${say(reach(a, n))}</li>`).join("") +
      `<li>Its place: course ${run.course[j] + 1}, ${num(run.seqZ[j], 1)} m above the base${j >= run.main ? ", in a recess that was filled last" : ""}</li>`;
  }
  const shown = (i, v) => (["int", "logint"].includes(i.scale) || Math.abs(v) >= 100 ? num(Math.round(v)) : num(v, Math.abs(v) < 1 ? 3 : 2));
  function fields(el, ids, about) {
    el.innerHTML = "";
    for (const i of data.inputs.filter((q) => ids.includes(q.id))) {
      const l = document.createElement("label"), log = i.scale.startsWith("log"), whole = i.scale.endsWith("int");
      const to = (v) => (log ? Math.log(v / i.low) / Math.log(i.high / i.low) : (v - i.low) / (i.high - i.low));
      const from = (u) => { const v = log ? i.low * (i.high / i.low) ** u : i.low + u * (i.high - i.low); return whole ? Math.round(v) : v; };
      l.innerHTML = `<output>${shown(i, p[i.id])} ${i.unit}</output>${i.name}<input type="range" min="0" max="1" step="0.01">${about ? `<small>${shown(i, i.low)} to ${shown(i, i.high)}. ${i.label[0].toUpperCase() + i.label.slice(1)}. ${/^No measured/.test(i.source) ? i.source : i.source.replace(/https?:\/\/([^/;\s]+)[^;\s]*/g, "$1")}.</small>` : ""}`;
      const input = l.querySelector("input"); input.value = to(p[i.id]);
      if (!mirrors.has(i.id)) mirrors.set(i.id, []);
      mirrors.get(i.id).push({ input, output: l.querySelector("output") });
      input.oninput = () => {
        p = { ...p, [i.id]: from(+input.value) };
        for (const other of mirrors.get(i.id)) {
          other.input.value = input.value;
          other.output.textContent = `${shown(i, p[i.id])} ${i.unit}`;
        }
        preset.value = "own";
        clearTimeout(timer);
        timer = setTimeout(build, 250);
      };
      el.append(l);
    }
  }
  const controls = () => { mirrors.clear(); fields($("short"), data.short, false); fields($("full"), data.inputs.map((i) => i.id), true); };
  function choose(name) {
    const s = data.presets[name]; if (!s) return;
    p = { ...middle(data.inputs), ...s.p }; seed = s.seed ?? 1; if (s.kind) kind = s.kind;
    pressed(); controls(); build();
  }
  const pressed = () => { for (const b of $("picks").children) b.setAttribute("aria-pressed", b.dataset.kind === kind); };
  fetch("build.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => {
    data = d;
    $("picks").innerHTML = PROPOSALS.map((k) => `<button data-kind="${k}">${NAMES[k]}</button>`).join("");
    $("picks").onclick = (e) => { const k = e.target.dataset.kind; if (k) { kind = k; pressed(); build(); } };
    const choices = Object.fromEntries(Object.entries(d.presets).map(([k, v]) => [k, v.name]));
    preset = Select($("preset"), "Inputs", { ...choices, own: "Your own" }, Object.keys(choices)[0], choose);
    $("key").innerHTML = GROUPS.map(([c, t]) => `<li><i style="background:var(--${c})"></i>${t}</li>`).join("");
    choose(Object.keys(d.presets)[0]);
  }).catch((e) => { $("answer").textContent = `The data did not load (${e.message}).`; });
  $("close").onchange = $("vanish").onchange = () => data && build();
  $("time").oninput = (e) => { day = +e.target.value; show(); };
  $("strip").onclick = (e) => { if (!run) return; day = Math.min(run.n - 1, Math.max(0, Math.floor((e.offsetX / e.target.clientWidth) * run.n))); show(); };
  $("play").onclick = () => { if (!run) return; playing = !playing; if (playing && day >= run.n - 1) day = 0; $("play").textContent = playing ? "Pause" : "Play"; last = performance.now(); if (playing) requestAnimationFrame(frame); };
  let exact = 0;
  function frame(now) {
    if (!playing) return;
    if (Math.abs(exact - day) > 2) exact = day;
    tick = advance(tick, last, now, 1, Infinity); exact = advance(exact, last, now, +speed.value, run.n - 1); last = now; day = Math.floor(exact); show();
    if (day >= run.n - 1) { playing = false; $("play").textContent = "Play"; } else requestAnimationFrame(frame);
  }
  $("whole").onclick = () => { whole = !whole; $("whole").setAttribute("aria-pressed", whole); show(); };
  $("trace").onclick = () => run && trace();
  $("block").onkeydown = (e) => { if (e.key === "Enter" && run) trace(); };
  $("audit").onclick = () => { $("books").textContent = "Reading every posting…"; worker.postMessage({ ...ask(), books: true, id: job }); };
  $("save").onclick = () => {
    if (!run) return;
    const keys = Object.keys(run.fields).filter((k) => k !== "low"), F = run.fields, out = [["day", ...keys.map((k) => k.replace("use ", "people "))].join(",")];
    for (let i = 0; i < run.n; i++) out.push([i, ...keys.map((k) => (k === "bind" ? (BIND[F[k][i]] ?? "") : +F[k][i].toFixed(3)))].join(","));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([out.join("\n")], { type: "text/csv" })); a.download = `whole-build-${kind}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  addEventListener("resize", () => run && (strip(), show()));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { colors = palette(); if (run) { strip(); show(); } });
}

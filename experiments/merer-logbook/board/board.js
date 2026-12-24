const $ = s => document.querySelector(s);
const stage = $("#stage"), world = $("#world"), panel = $("#panel"), sheet = $("#sheet");
const ZONE_WIDTH = 1240, GAP = 90;
const ENTRY = Object.fromEntries(LOGBOOK.map(d => [d.id, d]));
const CERTAINTY = { clear: "Legible", restored: "Restored", lost: "Largely lost" };
const dayLabel = d => `${d.sec}, day ${d.day}`;
const pdfLink = d => `${SOURCES.tallet[3]}#page=${d.pdf}`;
const usedBy = d => Object.values(PIECES).filter(p => (PIECE_ENTRIES[p.id] || []).includes(d.id));
const KINDS = { evidence: "Evidence", idea: "Hypotheses", gap: "Open questions" };
const PIECES = Object.fromEntries(ZONES.flatMap(z => z.pieces.map(p => [p.id, { ...p, zone: z }])));

/* ---------- zones ---------- */
ZONES.forEach((z, i) => {
  const s = document.createElement("section");
  s.className = "zone"; s.id = "z-" + z.id;
  s.innerHTML = `<p class="num">${i + 1}</p><h2>${z.title}</h2><p class="lead">${z.lead}</p>
    ${z.map ? '<div class="map"><canvas></canvas><svg></svg></div>' : ""}
    ${z.estimate ? '<div class="estimate"></div>' : ""}
    <div class="columns">${Object.entries(KINDS).map(([k, t]) => `<div><h3>${t}</h3>${z.pieces.filter(p => p.kind === k).map(p => `
      <button type="button" class="piece ${p.kind} ${p.status}" id="${p.id}">
        ${p.img ? `<img src="${p.img}" alt="" loading="eager">` : ""}
        <span class="badge">${STATUS_LABELS[p.status]}</span><strong>${p.title}</strong><span class="body">${p.body}</span>
        ${p.src.length ? `<small>${p.src.map(f => SOURCES[f][0].split(",")[0]).join(" · ")}</small>` : ""}
      </button>`).join("")}</div>`).join("")}</div>`;
  world.appendChild(s);
});

const wideZone = (id, num, title, lead, body) => {
  const s = document.createElement("section");
  s.className = "zone wideZone"; s.id = "z-" + id;
  s.innerHTML = `<p class="num">${num}</p><h2>${title}</h2><p class="lead">${lead}</p>${body}`;
  world.appendChild(s);
};
const sectionList = papyrus => SECTIONS.filter(s => s[1] === papyrus).map(([sec]) => `<h4>Section ${sec}</h4>` +
  LOGBOOK.filter(d => d.sec === sec).map(d => `<div class="day ${d.certainty}" id="d-${d.id}">
    <button type="button" data-day="${d.id}"><b>${d.day}</b><span>${d.text}</span><i>${CERTAINTY[d.certainty]}</i></button>
    <a href="${pdfLink(d)}" target="_blank" rel="noopener">p. ${d.page}</a></div>`).join("")).join("");
wideZone("diary", ZONES.length + 1, "The logbook, entry by entry",
  "Paraphrases of the English translation in Tallet 2017, Annex I. The page number opens the PDF at the corresponding page. Sections BX and BY have no secure day numbers.",
  `<div class="papyri"><div><h3>Papyrus A</h3>${sectionList("A")}</div><div><h3>Papyrus B</h3>${sectionList("B")}</div></div>`);
wideZone("sources", ZONES.length + 2, "Sources consulted",
  "Each source with the extent to which it was consulted and the pieces on the board that cite it.",
  `<table><thead><tr><th>Source</th><th>Type</th><th>Consulted</th><th>Cited in</th></tr></thead><tbody>${Object.entries(SOURCES).map(([k, [name, type, consulted, url]]) => `<tr>
    <td><a href="${url}" target="_blank" rel="noopener">${name}</a></td><td>${type}</td><td>${consulted}</td>
    <td>${Object.values(PIECES).filter(p => p.src.includes(k)).map(p => `<button type="button" data-go="${p.id}">${p.title}</button>`).join("") || "—"}</td></tr>`).join("")}</tbody></table>`);

/* rows take the height of their tallest zone, so nothing overlaps */
function layout() {
  let y = 0;
  [0, 1].forEach(row => {
    const rowZones = ZONES.filter(z => z.row === row);
    rowZones.forEach(z => Object.assign($("#z-" + z.id).style, { left: z.col * (ZONE_WIDTH + GAP) + "px", top: y + "px" }));
    y += Math.max(...rowZones.map(z => $("#z-" + z.id).offsetHeight)) + GAP;
  });
  [["diary", 0], ["sources", 2]].forEach(([id, col]) => Object.assign($("#z-" + id).style,
    { left: col * (ZONE_WIDTH + GAP) + "px", top: y + "px", width: 2 * ZONE_WIDTH + GAP + "px" }));
  y += Math.max($("#z-diary").offsetHeight, $("#z-sources").offsetHeight) + GAP;
  world.style.width = 4 * (ZONE_WIDTH + GAP) - GAP + "px"; world.style.height = y - GAP + "px";
  drawLinks();
}

/* ---------- typed links, drawn above everything ---------- */
const box = el => {
  let x = 0, y = 0;
  for (let n = el; n !== world; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};
function drawLinks() {
  $("#links").innerHTML = LINKS.map(([a, b, type]) => {
    const p = box(document.getElementById(a)), q = box(document.getElementById(b));
    const sameColumn = Math.abs(p.x - q.x) < 40;   // same column: bow out to the left
    const x1 = sameColumn ? p.x : p.x < q.x ? p.x + p.w : p.x, x2 = sameColumn ? q.x : p.x < q.x ? q.x : q.x + q.w;
    const y1 = p.y + 40, y2 = q.y + 40, dx = sameColumn ? -46 : (x2 - x1) / 2;
    return `<path class="${type}" data-a="${a}" data-b="${b}" d="M${x1} ${y1}C${x1 + dx} ${y1} ${sameColumn ? x2 + dx : x2 - dx} ${y2} ${x2} ${y2}"/>`;
  }).join("");
  highlight(focused);
}
let focused = null;   // a piece id, a zone id or nothing
function highlight(id) {
  const zone = ZONES.find(z => z.id === id);
  const touched = new Set(zone ? zone.pieces.map(p => p.id) : id ? [id] : []);
  const near = new Set(touched);
  document.querySelectorAll("#links path").forEach(l => {
    const on = zone ? touched.has(l.dataset.a) && touched.has(l.dataset.b) : touched.has(l.dataset.a) || touched.has(l.dataset.b);
    l.classList.toggle("on", on);
    if (on) { near.add(l.dataset.a); near.add(l.dataset.b); }
  });
  document.querySelectorAll(".piece").forEach(p => p.classList.toggle("dimmed", !!id && !near.has(p.id)));
}

/* ---------- panel ---------- */
const openPanel = html => { panel.classList.remove("wide"); sheet.innerHTML = html; panel.classList.add("opened"); panel.scrollTop = 0; };
const closePanel = () => { panel.classList.remove("opened"); focused = null; highlight(null); };
const card = ([name, type, consulted, url]) => `<a class="source" href="${url}" target="_blank" rel="noopener"><strong>${name}</strong><span>${type} · ${consulted}</span></a>`;
const VERBS = { supports: ["supports", "is supported by"], against: ["contradicts", "is contradicted by"], maybe: ["may relate to", "may relate to"] };
function openPiece(id) {
  const p = PIECES[id]; focused = id; highlight(id);
  const links = LINKS.filter(l => l[0] === id || l[1] === id).map(([a, b, t]) => {
    const other = PIECES[a === id ? b : a];
    return `<button type="button" data-go="${other.id}"><i class="${t}">${VERBS[t][a === id ? 0 : 1]}</i>${other.title}</button>`;
  }).join("");
  openPanel(`<p class="eyebrow">${p.zone.title}</p><h2>${p.title}</h2><span class="badge ${p.status}">${STATUS_LABELS[p.status]}</span>
    ${p.img ? `<img src="${p.img}" alt="">` : ""}${p.cred ? `<p class="small">${p.cred}</p>` : ""}<p>${p.body}</p>
    ${p.kind === "gap" ? "<p class='small'>This question is open. Contributions with a source are welcome.</p>" : ""}
    ${PIECE_ENTRIES[id] ? `<h4>Logbook entries</h4><div class="chips">${PIECE_ENTRIES[id].map(d => `<button type="button" data-day="${d}">${dayLabel(ENTRY[d])}</button>`).join("")}</div>` : ""}
    ${p.src.length ? `<h4>Sources</h4>${p.src.map(f => card(SOURCES[f])).join("")}` : ""}
    ${links ? `<h4>Connections</h4><div class="connections">${links}</div>` : ""}`);
  reveal(document.getElementById(id));
}
function openEntry(id) {
  const d = ENTRY[id], pieces = usedBy(d);
  focused = null; highlight(null);
  openPanel(`<p class="eyebrow">Papyrus ${d.papyrus}, section ${d.sec}</p><h2>Day ${d.day}</h2><span class="badge">${CERTAINTY[d.certainty]}</span>
    <p>${d.text}</p>
    <p class="small">${SOURCES.tallet[0]}, page ${d.page}. The summary above is our paraphrase. <a href="${pdfLink(d)}" target="_blank" rel="noopener">PDF online</a></p>
    ${pieces.length ? `<h4>Used in</h4><div class="connections">${pieces.map(p => `<button type="button" data-go="${p.id}"><i>${p.zone.title}</i>${p.title}</button>`).join("")}</div>` : ""}`);
  panel.classList.add("wide");
  document.querySelectorAll(".day.current").forEach(e => e.classList.remove("current"));
  document.getElementById("d-" + id).classList.add("current");
  markDay(id);
}
/* slide the board so the open piece is not behind the panel or off screen */
function reveal(el) {
  if (innerWidth <= 900) return;
  const r = el.getBoundingClientRect(), right = innerWidth - 420, left = 240;
  if (r.right > right) cam.x -= r.right - right;
  else if (r.left < left) cam.x += left - r.left;
  if (r.top < 20 || r.top > innerHeight - 200) cam.y += 120 - r.top;
  applyCamera(true);
}

/* ---------- camera ---------- */
let cam = { x: 0, y: 0, z: .3 };
const applyCamera = smooth => { world.classList.toggle("smooth", !!smooth); world.classList.toggle("far", cam.z < .32); world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; };
function flyTo(x, y, w, h, smooth, max = 1.1) {
  const left = innerWidth > 900 ? 230 : 0, right = panel.classList.contains("opened") && innerWidth > 900 ? panel.offsetWidth + 20 : 0;
  const lw = innerWidth - left - right - 40, lh = innerHeight - 110;
  const z = Math.min(max, lw / w, lh / h);
  cam = { z, x: left + 20 + (lw - w * z) / 2 - x * z, y: 20 + (lh - h * z) / 2 - y * z };
  applyCamera(smooth);
}
const showAll = s => flyTo(0, 0, world.offsetWidth, world.offsetHeight, s);
function goToZone(id) {
  panel.classList.remove("opened"); focused = id; highlight(id);
  const c = box($("#z-" + id));   // fit the width; tall zones are read by scrolling
  flyTo(c.x, c.y, c.w, Math.min(c.h, 1000), true);
  cam.y = 20 - c.y * cam.z; applyCamera(true);
}
function zoom(f, px = innerWidth / 2, py = innerHeight / 2) {
  const z = Math.min(1.6, Math.max(.1, cam.z * f)), k = z / cam.z;
  cam = { z, x: px - (px - cam.x) * k, y: py - (py - cam.y) * k }; applyCamera();
}

$("#zoneIndex").innerHTML = `<p>The Diary of Merer<small>Research board</small></p>` +
  ZONES.map((z, i) => `<button type="button" data-zone="${z.id}"><b>${i + 1}</b>${z.title}<em title="open questions">${z.pieces.filter(p => p.kind === "gap").length}</em></button>`).join("") +
  [["diary", "The logbook, entry by entry"], ["sources", "Sources consulted"]].map(([id, t], i) => `<button type="button" data-zone="${id}"><b>${ZONES.length + i + 1}</b>${t}</button>`).join("");
$("#zoneIndex").onclick = e => { const b = e.target.closest("[data-zone]"); if (b) goToZone(b.dataset.zone); };
$("#showAll").onclick = () => { closePanel(); showAll(true); };
$("#sources").onclick = () => goToZone("sources");
document.querySelectorAll("[data-z]").forEach(b => b.onclick = () => zoom(+b.dataset.z));
$("#closePanel").onclick = closePanel;
addEventListener("click", e => {
  if (moved > 5) return;
  const day = e.target.closest("[data-day]"), go = e.target.closest("[data-go]");
  if (day) openEntry(day.dataset.day); else if (go) openPiece(go.dataset.go);
});
sheet.addEventListener("pointerdown", () => moved = 0);
world.addEventListener("pointerover", e => { const p = e.target.closest(".piece"); if (p) highlight(p.id); });
world.addEventListener("pointerout", e => { if (e.target.closest(".piece")) highlight(focused); });
addEventListener("keydown", e => {
  if (e.key === "Escape") closePanel();
  const g = (e.key === "Enter" || e.key === " ") && e.target.closest(".step");
  if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
});

let start = null, last = null, moved = 0;
stage.addEventListener("pointerdown", e => { start = last = [e.clientX, e.clientY]; moved = 0; });
addEventListener("pointermove", e => {
  if (!start) return;
  moved = Math.max(moved, Math.hypot(e.clientX - start[0], e.clientY - start[1]));
  if (moved > 5) { cam.x += e.clientX - last[0]; cam.y += e.clientY - last[1]; applyCamera(); }
  last = [e.clientX, e.clientY];
});
["pointerup", "pointercancel"].forEach(t => addEventListener(t, () => start = null));
world.addEventListener("click", e => {
  if (moved > 5 || e.target.closest("input")) return;
  const p = e.target.closest(".piece"); if (p) return openPiece(p.id);
  const h = e.target.closest(".zone h2"); if (h) goToZone(h.parentElement.id.slice(2));
});
stage.addEventListener("wheel", e => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * .01), e.clientX, e.clientY);
  else { cam.x -= e.deltaX; cam.y -= e.deltaY; applyCamera(); }
}, { passive: false });

/* ---------- journeys inside zone 3: one row per day, one column per place ---------- */
/* [entry, from, to, what happens, record, loaded]   from === to: a day spent there.
   record: clear | restored | none (leg the logbook does not mention) */
const COLUMNS = { turaSouth: "Tura South", turaNorth: "Tura North", tura: "Tura", she: "She-Khufu", roshe: "Ro-She Khufu", akhet: "Akhet-Khufu" };
const JOURNEYS = [
  { name: "1 · Days 3–10", ref: "Papyrus A · Tura", cols: ["tura", "akhet"], steps: [
    ["AI-3", "tura", "tura", "Arrives at Tura", "restored"],
    ["AI-4", "tura", "akhet", "Sails downriver", "clear"],
    [null, "akhet", "tura", "Return not recorded", "none"],
    ["AI-5", "tura", "akhet", "Sails in the afternoon", "clear"],
    ["AI-6", "akhet", "tura", "Sails upriver", "clear"],
    ["AI-8", "tura", "akhet", "Sails downriver", "clear"],
    ["AI-9", "akhet", "tura", "Sails upriver", "clear"],
    ["AI-10", "tura", "akhet", "Sails and moors", "restored"]] },
  { name: "2 · Days 11–17", ref: "Papyrus A · dyke at Ro-She", cols: ["roshe"], steps: [
    ["AII-11", "roshe", "roshe", "Works on the dyke", "restored"],
    ["AII-12", "roshe", "roshe", "Works on the dyke", "restored"],
    ["AII-13", "roshe", "roshe", "Dyke, with 15(?) phyles", "restored"],
    ["AII-14", "roshe", "roshe", "Works on the dyke", "restored"],
    ["AII-17", "roshe", "roshe", "Lifts the piles of the dyke", "restored"]] },
  { name: "3 · Days 25–30", ref: "Papyrus B · Tura South", cols: ["turaSouth", "she", "akhet"], steps: [
    ["BI-25", "turaSouth", "turaSouth", "Hauls stone", "restored"],
    ["BI-26", "turaSouth", "she", "Sails with stone", "restored", true],
    ["BI-27", "she", "akhet", "Arrives with stone", "clear", true],
    ["BI-28", "akhet", "turaSouth", "Returns upriver", "clear"],
    ["BI-29", "turaSouth", "turaSouth", "Hauls stone", "clear"],
    ["BI-30", "turaSouth", "turaSouth", "Hauls stone", "clear"]] },
  { name: "4 · Days 2–8", ref: "Next month · Tura North", cols: ["turaNorth", "roshe", "akhet"], steps: [
    ["BII-2", "turaNorth", "turaNorth", "Hauls stone", "clear"],
    ["BII-3", "turaNorth", "akhet", "Sails with stone", "clear", true],
    [null, "akhet", "turaNorth", "Return not recorded", "none"],
    ["BII-4", "turaNorth", "turaNorth", "Bread arrives; the Elite hauls", "restored"],
    ["BII-5", "turaNorth", "turaNorth", "Loads stone on the boats", "clear"],
    ["BII-6", "turaNorth", "roshe", "Sails downriver", "clear"],
    ["BII-7", "roshe", "akhet", "Sails to Akhet-Khufu", "clear"],
    ["BII-7", "akhet", "roshe", "Heads back (place of night lost)", "none"],
    ["BII-8", "roshe", "turaNorth", "Sails to Tura North", "restored"]] },
  { name: "5 · Days 15–20", ref: "Same month · Tura South", cols: ["turaSouth", "she", "akhet"], steps: [
    ["BIII-15", "turaSouth", "turaSouth", "Hauls stone", "restored"],
    ["BIII-16", "turaSouth", "she", "Loads stone, sails", "restored", true],
    ["BIII-17", "she", "akhet", "Sails to Akhet-Khufu", "restored"],
    ["BIII-17", "akhet", "she", "Back to She-Khufu", "restored"],
    ["BIII-18", "she", "turaSouth", "Sails; night at Tura", "restored"],
    ["BIII-19", "turaSouth", "turaSouth", "Hauls stone", "restored"],
    ["BIII-20", "turaSouth", "turaSouth", "Hauls stone, loads 5 boats", "restored"]] },
  { name: "6 · Days 21–25", ref: "Same month · Tura North", cols: ["turaNorth", "roshe", "akhet"], steps: [
    ["BIV-21", "turaNorth", "roshe", "Loads a boat and sails", "clear", true],
    ["BIV-22", "roshe", "akhet", "Sails to the Chapels", "clear"],
    [null, "akhet", "turaNorth", "Return not recorded", "none"],
    ["BIV-25", "turaNorth", "turaNorth", "Hauls stone", "clear"]] },
];
let markDay = () => {};   // set below; also called when an entry is opened from elsewhere
(() => {
  const m = $(".zone .map");
  const P = Object.fromEntries(Object.entries(PLACES).map(([k, l]) => [k, GEO.xy(l.lat, l.lon)]));
  P.tura = [0, 1].map(i => (P.turaSouth[i] + P.turaNorth[i]) / 2);   // the entry does not say which Tura
  const used = ["akhet", "she", "roshe", "turaSouth", "turaNorth"];
  const x0 = Math.min(...used.map(k => P[k][0])) - 190, y0 = Math.min(...used.map(k => P[k][1])) - 190;
  const w = Math.max(...used.map(k => P[k][0])) + 280 - x0, h = Math.max(...used.map(k => P[k][1])) + 190 - y0;
  m.style.aspectRatio = `${w} / ${h}`;
  m.innerHTML = `<div class="crop" style="width:${GEO.W / w * 100}%;height:${GEO.H / h * 100}%;left:${-x0 / w * 100}%;top:${-y0 / h * 100}%"><canvas></canvas><svg viewBox="0 0 ${GEO.W} ${GEO.H}"></svg></div>`;
  const svg = m.querySelector("svg"), px = w / 500;
  const LABEL_POSITIONS = { akhet: [-12, -12, "end"], she: [0, 30, "middle"], roshe: [10, -14, "start"], turaSouth: [14, 6, "start"], turaNorth: [14, 6, "start"] };
  svg.innerHTML = `<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="${16 * px}" markerHeight="${16 * px}" orient="auto"><path class="arrowhead" d="M0 0L10 5L0 10z"/></marker></defs>
    <g class="waters"></g><g class="routeLine"></g>` + Object.entries(LABEL_POSITIONS).map(([k, [dx, dy, a]]) =>
    `<g class="${PLACES[k].schematic ? "schematic" : ""}"><circle cx="${P[k][0]}" cy="${P[k][1]}" r="${6 * px}"/>
     <text x="${P[k][0] + dx * px}" y="${P[k][1] + dy * px}" text-anchor="${a}" style="font-size:${15 * px}px;stroke-width:${4 * px}px">${PLACES[k].name}</text></g>`).join("");
  GEO.relief(m.querySelector("canvas")).catch(() => {});
  GEO.rivers().then(ways => svg.querySelector(".waters").innerHTML = ways.filter(v => v.nile || v.libeini)
    .map(v => `<path class="${v.nile ? "nile" : "old"}" d="M${v.pts.map(p => GEO.xy(...p).join(" ")).join("L")}"/>`).join("")).catch(() => {});

  const zone = m.closest(".zone");
  const routeStage = document.createElement("div"); routeStage.className = "routes";
  m.replaceWith(routeStage);
  routeStage.innerHTML = `<div class="diagram"></div><div class="side"><p class="legend-map"></p></div>`;
  routeStage.querySelector(".side").prepend(m);
  routeStage.querySelector(".side").insertAdjacentHTML("beforeend", `<p class="small note-map">The map shows the selected day. The arrow joins two places and does not trace a channel. She-Khufu and Ro-She Khufu are placed schematically.</p>`);
  routeStage.insertAdjacentHTML("beforebegin", `<div class="journeys">${JOURNEYS.map((v, i) => `<button type="button" data-journey="${i}"><strong>${v.name}</strong><span>${v.ref}</span></button>`).join("")}</div>
    <p class="small order">The periods are in the order proposed by Tallet, who considers papyrus A probably the older and places the record between July and November of the year after the 13th cattle count. Papyrus A carries a month date, the first month of Akhet, which Tallet equates with about July. For papyrus B he proposes September to November.</p>
    <div class="key"><span class="loaded">with stone</span><span class="unstated">load not stated</span><span class="restored">restored</span><span class="none">not recorded</span></div>`);

  let current = 0;
  const WIDTH = 640, LABEL_WIDTH = 70, TOP = 52, ROW_HEIGHT = 66;
  function drawJourney(i) {
    current = i;
    const v = JOURNEYS[i], colWidth = (WIDTH - LABEL_WIDTH) / v.cols.length, X = k => LABEL_WIDTH + colWidth * (v.cols.indexOf(k) + .5);
    const height = TOP + v.steps.length * ROW_HEIGHT;
    routeStage.querySelector(".diagram").innerHTML = `<svg viewBox="0 0 ${WIDTH} ${height}">
      ${v.cols.map(k => `<line class="col" x1="${X(k)}" x2="${X(k)}" y1="${TOP - 12}" y2="${height}"/><text class="heading" x="${X(k)}" y="22">${COLUMNS[k]}</text>`).join("")}
      ${v.steps.map(([d, from, to, text, reg, hasStone], n) => {
        const y = TOP + n * ROW_HEIGHT + 40, a = X(from), b = X(to), s = Math.sign(b - a);
        const cls = `${reg} ${hasStone ? "loaded" : "unstated"}`, mid = Math.max(LABEL_WIDTH + 100, Math.min(WIDTH - 100, (a + b) / 2));
        return `<g class="step" ${d ? `data-day="${d}"` : ""} data-n="${n}" tabindex="0" role="button">
          <rect x="0" y="${y - 38}" width="${WIDTH}" height="${ROW_HEIGHT}"/>
          <text class="num-day" x="10" y="${y + 5}">${d ? "Day " + ENTRY[d].day : "—"}</text>
          <text class="what" x="${mid}" y="${y - 14}">${text}</text>
          ${from === to ? `<circle class="stay ${cls}" cx="${a}" cy="${y + 4}" r="7"/>`
            : `<line class="segment ${cls}" x1="${a + s * 6}" y1="${y + 4}" x2="${b - s * 14}" y2="${y + 4}"/><path class="tip ${cls}" d="M${b - s * 16} ${y - 3}L${b - s * 3} ${y + 4}L${b - s * 16} ${y + 11}z"/>`}
        </g>`;
      }).join("")}</svg>`;
    zone.querySelectorAll("[data-journey]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.journey === i));
    chooseStep(Math.max(0, v.steps.findIndex(p => p[1] !== p[2])));
  }
  function chooseStep(n) {
    const [d, from, to, , reg] = JOURNEYS[current].steps[n], a = P[from], b = P[to];
    zone.querySelectorAll(".step").forEach(g => g.classList.toggle("current", +g.dataset.n === n));
    let drawing = `<circle class="here" cx="${a[0]}" cy="${a[1]}" r="${14 * px}" style="stroke-width:${3 * px}px"/>`;
    if (from !== to) {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const c = [(a[0] + b[0]) / 2 + uy * 60 * px, (a[1] + b[1]) / 2 - ux * 60 * px];
      drawing = `<path class="leg ${reg}" style="stroke-width:${3.5 * px}px" marker-end="url(#arrow)" d="M${a}Q${c} ${[b[0] - ux * 8 * px, b[1] - uy * 8 * px]}"/>`;
    }
    if (from === "tura" || to === "tura") drawing += `<text x="${P.tura[0] + 12 * px}" y="${P.tura[1] + 5 * px}" style="font-size:${15 * px}px;stroke-width:${4 * px}px">Tura, not specified</text>`;
    svg.querySelector(".routeLine").innerHTML = drawing;
    zone.querySelector(".legend-map").textContent = `${d ? dayLabel(ENTRY[d]) : "No entry"}: ${from === to ? "at " + COLUMNS[from] : COLUMNS[from] + " to " + COLUMNS[to]}`;
  }
  markDay = id => {
    const findStep = v => v.steps.findIndex(p => p[0] === id);
    const i = findStep(JOURNEYS[current]) >= 0 ? current : JOURNEYS.findIndex(v => findStep(v) >= 0);
    if (i < 0) return;
    if (i !== current) drawJourney(i);
    chooseStep(findStep(JOURNEYS[i]));
  };
  zone.addEventListener("click", e => {
    const b = e.target.closest("[data-journey]"); if (b) { drawJourney(+b.dataset.journey); layout(); return; }
    const g = e.target.closest(".step"); if (g && moved <= 5) chooseStep(+g.dataset.n);
  });
  drawJourney(0);
})();

/* ---------- transport test inside zone 5 ---------- */
(() => {
  const FIELDS = [["cycle", "Days per delivery", 3, 6, .2, 4, "days"], ["load", "Load per trip", 25, 80, 5, 55, "t"],
    ["block", "Casing block", 2, 3, .1, 2.5, "t"], ["season", "Sailing season", 99, 150, 1, 120, "days"], ["years", "Build duration", 20, 30, .5, 27.5, "years"]];
  const v = Object.fromEntries(FIELDS.map(c => [c[0], c[5]])), t = $(".zone .estimate");
  t.innerHTML = `<div class="output" aria-live="polite"></div><div class="controls">${FIELDS.map(([id, n, a, b, p, initial, u]) =>
    `<label>${n}<output>${initial} ${u}</output><input type="range" data-c="${id}" data-u="${u}" min="${a}" max="${b}" step="${p}" value="${initial}"></label>`).join("")}</div>
    <p class="small">The 27.5-year build and the 64,070 casing blocks are the assumptions of Dubray and Choi (2026, preprint). The authors state that the duration is their own assumption. The Turin Canon gives Khufu 23 years, and the logbook, dated to regnal year 26 or 27 by the usual reading, suggests a longer reign. Neither figure gives the duration of the works. Tallet places the transport of stone during the flood, from late July to early November.</p>`;
  const calc = () => {
    const blocks = Math.floor(v.load / v.block);
    t.querySelector(".output").innerHTML = `<p><b>${Math.round(30 / v.cycle * blocks)}</b>casing blocks a month</p>
      <p><b>${(64070 / (v.season / v.cycle * blocks * v.years)).toFixed(1)}</b>teams to deliver 64,070 casing blocks in ${v.years} years</p>`;
  };
  t.addEventListener("input", e => { const c = e.target.dataset.c; v[c] = +e.target.value; e.target.previousElementSibling.textContent = `${v[c]} ${e.target.dataset.u}`; calc(); });
  t.addEventListener("pointerdown", e => e.stopPropagation());
  calc();
})();

/* lay out again whenever a picture changes a height */
document.querySelectorAll(".piece img").forEach(i => i.addEventListener("load", layout));
document.fonts.ready.then(() => { layout(); showAll(); });
layout(); showAll();
document.fonts.addEventListener("loadingdone", layout);   // a late font changes the heights

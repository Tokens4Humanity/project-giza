const $ = s => document.querySelector(s);
const palco = $("#palco"), mundo = $("#mundo"), painel = $("#painel"), ficha = $("#ficha");
const LARG = 1240, VAO = 90;
const DIA = Object.fromEntries(DIARIO.map(d => [d.id, d]));
const CERTEZA = { clear: "Legible", restored: "Restored", lost: "Largely lost" };
const rotuloDia = d => `${d.sec}, day ${d.dia}`;
const linkPdf = d => `${FONTES.tallet[3]}#page=${d.pdf}`;
const usadaEm = d => Object.values(PECAS).filter(p => (DIAS_DA_PECA[p.id] || []).includes(d.id));
const TIPOS = { evidence: "Evidence", idea: "Hypotheses", gap: "Open questions" };
const PECAS = Object.fromEntries(ZONAS.flatMap(z => z.pecas.map(p => [p.id, { ...p, zona: z }])));

/* ---------- zones ---------- */
ZONAS.forEach((z, i) => {
  const s = document.createElement("section");
  s.className = "zona"; s.id = "z-" + z.id;
  s.innerHTML = `<p class="num">${i + 1}</p><h2>${z.title}</h2><p class="lead">${z.lead}</p>
    ${z.mapa ? '<div class="mapa"><canvas></canvas><svg></svg></div>' : ""}
    ${z.teste ? '<div class="teste"></div>' : ""}
    <div class="colunas">${Object.entries(TIPOS).map(([k, t]) => `<div><h3>${t}</h3>${z.pecas.filter(p => p.kind === k).map(p => `
      <button type="button" class="peca ${p.kind} ${p.status}" id="${p.id}">
        ${p.img ? `<img src="${p.img}" alt="" loading="eager">` : ""}
        <span class="selo">${SELOS[p.status]}</span><strong>${p.title}</strong><span class="corpo">${p.body}</span>
        ${p.src.length ? `<small>${p.src.map(f => FONTES[f][0].split(",")[0]).join(" · ")}</small>` : ""}
      </button>`).join("")}</div>`).join("")}</div>`;
  mundo.appendChild(s);
});

const larga = (id, num, titulo, lead, corpo) => {
  const s = document.createElement("section");
  s.className = "zona larga"; s.id = "z-" + id;
  s.innerHTML = `<p class="num">${num}</p><h2>${titulo}</h2><p class="lead">${lead}</p>${corpo}`;
  mundo.appendChild(s);
};
const secoes = papiro => SECOES.filter(s => s[1] === papiro).map(([sec]) => `<h4>Section ${sec}</h4>` +
  DIARIO.filter(d => d.sec === sec).map(d => `<div class="dia ${d.certeza}" id="d-${d.id}">
    <button type="button" data-dia="${d.id}"><b>${d.dia}</b><span>${d.texto}</span><i>${CERTEZA[d.certeza]}</i></button>
    <a href="${linkPdf(d)}" target="_blank" rel="noopener">p. ${d.pagina}</a></div>`).join("")).join("");
larga("diary", ZONAS.length + 1, "The logbook, entry by entry",
  "Paraphrases of the English translation in Tallet 2017, Annex I. The page number opens the PDF at the corresponding page. Sections BX and BY have no secure day numbers.",
  `<div class="papiros"><div><h3>Papyrus A</h3>${secoes("A")}</div><div><h3>Papyrus B</h3>${secoes("B")}</div></div>`);
larga("sources", ZONAS.length + 2, "Sources consulted",
  "Each source with the extent to which it was consulted and the pieces on the board that cite it.",
  `<table><thead><tr><th>Source</th><th>Type</th><th>Consulted</th><th>Cited in</th></tr></thead><tbody>${Object.entries(FONTES).map(([k, [nome, tipo, lido, url]]) => `<tr>
    <td><a href="${url}" target="_blank" rel="noopener">${nome}</a></td><td>${tipo}</td><td>${lido}</td>
    <td>${Object.values(PECAS).filter(p => p.src.includes(k)).map(p => `<button type="button" data-ir="${p.id}">${p.title}</button>`).join("") || "—"}</td></tr>`).join("")}</tbody></table>`);

/* rows take the height of their tallest zone, so nothing overlaps */
function arrumar() {
  let y = 0;
  [0, 1].forEach(row => {
    const linha = ZONAS.filter(z => z.row === row);
    linha.forEach(z => Object.assign($("#z-" + z.id).style, { left: z.col * (LARG + VAO) + "px", top: y + "px" }));
    y += Math.max(...linha.map(z => $("#z-" + z.id).offsetHeight)) + VAO;
  });
  [["diary", 0], ["sources", 2]].forEach(([id, col]) => Object.assign($("#z-" + id).style,
    { left: col * (LARG + VAO) + "px", top: y + "px", width: 2 * LARG + VAO + "px" }));
  y += Math.max($("#z-diary").offsetHeight, $("#z-sources").offsetHeight) + VAO;
  mundo.style.width = 4 * (LARG + VAO) - VAO + "px"; mundo.style.height = y - VAO + "px";
  desenhar();
}

/* ---------- typed links, drawn above everything ---------- */
const caixa = el => {
  let x = 0, y = 0;
  for (let n = el; n !== mundo; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};
function desenhar() {
  $("#ligas").innerHTML = LIGAS.map(([a, b, tipo]) => {
    const p = caixa(document.getElementById(a)), q = caixa(document.getElementById(b));
    const mesma = Math.abs(p.x - q.x) < 40;   // same column: bow out to the left
    const x1 = mesma ? p.x : p.x < q.x ? p.x + p.w : p.x, x2 = mesma ? q.x : p.x < q.x ? q.x : q.x + q.w;
    const y1 = p.y + 40, y2 = q.y + 40, dx = mesma ? -46 : (x2 - x1) / 2;
    return `<path class="${tipo}" data-a="${a}" data-b="${b}" d="M${x1} ${y1}C${x1 + dx} ${y1} ${mesma ? x2 + dx : x2 - dx} ${y2} ${x2} ${y2}"/>`;
  }).join("");
  realcar(foco);
}
let foco = null;   // a piece id, a zone id or nothing
function realcar(id) {
  const zona = ZONAS.find(z => z.id === id);
  const toca = new Set(zona ? zona.pecas.map(p => p.id) : id ? [id] : []);
  const perto = new Set(toca);
  document.querySelectorAll("#ligas path").forEach(l => {
    const on = zona ? toca.has(l.dataset.a) && toca.has(l.dataset.b) : toca.has(l.dataset.a) || toca.has(l.dataset.b);
    l.classList.toggle("on", on);
    if (on) { perto.add(l.dataset.a); perto.add(l.dataset.b); }
  });
  document.querySelectorAll(".peca").forEach(p => p.classList.toggle("fora", !!id && !perto.has(p.id)));
}

/* ---------- panel ---------- */
const abrir = html => { painel.classList.remove("largo"); ficha.innerHTML = html; painel.classList.add("aberto"); painel.scrollTop = 0; };
const fechar = () => { painel.classList.remove("aberto"); foco = null; realcar(null); };
const cartao = ([nome, tipo, lido, url]) => `<a class="fonte" href="${url}" target="_blank" rel="noopener"><strong>${nome}</strong><span>${tipo} · ${lido}</span></a>`;
const VERBO = { supports: ["supports", "is supported by"], against: ["contradicts", "is contradicted by"], maybe: ["may relate to", "may relate to"] };
function abrirPeca(id) {
  const p = PECAS[id]; foco = id; realcar(id);
  const ligas = LIGAS.filter(l => l[0] === id || l[1] === id).map(([a, b, t]) => {
    const outro = PECAS[a === id ? b : a];
    return `<button type="button" data-ir="${outro.id}"><i class="${t}">${VERBO[t][a === id ? 0 : 1]}</i>${outro.title}</button>`;
  }).join("");
  abrir(`<p class="rotulo">${p.zona.title}</p><h2>${p.title}</h2><span class="selo ${p.status}">${SELOS[p.status]}</span>
    ${p.img ? `<img src="${p.img}" alt="">` : ""}${p.cred ? `<p class="menor">${p.cred}</p>` : ""}<p>${p.body}</p>
    ${p.kind === "gap" ? "<p class='menor'>This question is open. Contributions with a source are welcome.</p>" : ""}
    ${DIAS_DA_PECA[id] ? `<h4>Logbook entries</h4><div class="chips">${DIAS_DA_PECA[id].map(d => `<button type="button" data-dia="${d}">${rotuloDia(DIA[d])}</button>`).join("")}</div>` : ""}
    ${p.src.length ? `<h4>Sources</h4>${p.src.map(f => cartao(FONTES[f])).join("")}` : ""}
    ${ligas ? `<h4>Connections</h4><div class="ligacoes">${ligas}</div>` : ""}`);
  mostrar(document.getElementById(id));
}
/* the piece of the page that holds the entry, with the entry marked */
function recorte(d, inteira) {
  const caixas = CAIXAS[d.id];
  return [...new Set(caixas.map(c => c[0]))].map(p => {
    const [w, h] = TAMANHO[p], suas = caixas.filter(c => c[0] === p);
    const x0 = inteira ? 0 : 56, x1 = inteira ? w : w - 48;
    const y0 = inteira ? 0 : Math.max(0, Math.min(...suas.map(c => c[2])) - 34), y1 = inteira ? h : Math.min(h, Math.max(...suas.map(c => c[4])) + 34);
    const cw = x1 - x0, ch = y1 - y0;
    return `<div class="folha" style="aspect-ratio:${cw}/${ch}"><div style="width:${w / cw * 100}%;height:${h / ch * 100}%;left:${-x0 / cw * 100}%;top:${-y0 / ch * 100}%">
      <img src="fontes/pagina-0${p}.png" alt="Page of the translation">${suas.map(([, a, b, c, e]) =>
      `<mark style="left:${(a - 2) / w * 100}%;top:${(b - 1) / h * 100}%;width:${(c - a + 4) / w * 100}%;height:${(e - b + 2) / h * 100}%"></mark>`).join("")}</div></div>`;
  }).join("");
}
function abrirDia(id) {
  const d = DIA[id], pecas = usadaEm(d);
  foco = null; realcar(null);
  abrir(`<p class="rotulo">Papyrus ${d.papiro}, section ${d.sec}</p><h2>Day ${d.dia}</h2><span class="selo">${CERTEZA[d.certeza]}</span>
    <p>${d.texto}</p>
    ${window.PUBLICO ? "" : `<button type="button" class="pagina" data-ampliar="${id}" title="Show the whole page">${recorte(d)}</button>`}
    <p class="menor">${FONTES.tallet[0]}, page ${d.pagina}. The summary above is our paraphrase. ${window.PUBLICO ? "" : `<button type="button" class="link" data-ampliar="${id}">Whole page</button> · `}<a href="${linkPdf(d)}" target="_blank" rel="noopener">PDF online</a></p>
    ${pecas.length ? `<h4>Used in</h4><div class="ligacoes">${pecas.map(p => `<button type="button" data-ir="${p.id}"><i>${p.zona.title}</i>${p.title}</button>`).join("")}</div>` : ""}`);
  painel.classList.add("largo");
  document.querySelectorAll(".dia.atual").forEach(e => e.classList.remove("atual"));
  document.getElementById("d-" + id).classList.add("atual");
  marcarDia(id);
}
const lupa = $("#lupa");
function ampliar(id) { lupa.querySelector(".folhas").innerHTML = recorte(DIA[id], true); lupa.showModal(); }
lupa.addEventListener("click", () => lupa.close());
/* slide the board so the open piece is not behind the panel or off screen */
function mostrar(el) {
  if (innerWidth <= 900) return;
  const r = el.getBoundingClientRect(), dir = innerWidth - 420, esq = 240;
  if (r.right > dir) cam.x -= r.right - dir;
  else if (r.left < esq) cam.x += esq - r.left;
  if (r.top < 20 || r.top > innerHeight - 200) cam.y += 120 - r.top;
  aplicar(true);
}

/* ---------- camera ---------- */
let cam = { x: 0, y: 0, z: .3 };
const aplicar = suave => { mundo.classList.toggle("suave", !!suave); mundo.classList.toggle("longe", cam.z < .32); mundo.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; };
function voar(x, y, w, h, suave, max = 1.1) {
  const esq = innerWidth > 900 ? 230 : 0, dir = painel.classList.contains("aberto") && innerWidth > 900 ? painel.offsetWidth + 20 : 0;
  const lw = innerWidth - esq - dir - 40, lh = innerHeight - 110;
  const z = Math.min(max, lw / w, lh / h);
  cam = { z, x: esq + 20 + (lw - w * z) / 2 - x * z, y: 20 + (lh - h * z) / 2 - y * z };
  aplicar(suave);
}
const tudo = s => voar(0, 0, mundo.offsetWidth, mundo.offsetHeight, s);
function irZona(id) {
  painel.classList.remove("aberto"); foco = id; realcar(id);
  const c = caixa($("#z-" + id));   // fit the width; tall zones are read by scrolling
  voar(c.x, c.y, c.w, Math.min(c.h, 1000), true);
  cam.y = 20 - c.y * cam.z; aplicar(true);
}
function zoom(f, px = innerWidth / 2, py = innerHeight / 2) {
  const z = Math.min(1.6, Math.max(.1, cam.z * f)), k = z / cam.z;
  cam = { z, x: px - (px - cam.x) * k, y: py - (py - cam.y) * k }; aplicar();
}

$("#indice").innerHTML = `<p>The Diary of Merer<small>Research board</small></p>` +
  ZONAS.map((z, i) => `<button type="button" data-zona="${z.id}"><b>${i + 1}</b>${z.title}<em title="open questions">${z.pecas.filter(p => p.kind === "gap").length}</em></button>`).join("") +
  [["diary", "The logbook, entry by entry"], ["sources", "Sources consulted"]].map(([id, t], i) => `<button type="button" data-zona="${id}"><b>${ZONAS.length + i + 1}</b>${t}</button>`).join("") +
  `${window.PUBLICO ? "" : `<a href="index.html">Previous canvas</a>`}`;
$("#indice").onclick = e => { const b = e.target.closest("[data-zona]"); if (b) irZona(b.dataset.zona); };
$("#tudo").onclick = () => { fechar(); tudo(true); };
$("#fontes").onclick = () => irZona("sources");
document.querySelectorAll("[data-z]").forEach(b => b.onclick = () => zoom(+b.dataset.z));
$("#fechar").onclick = fechar;
addEventListener("click", e => {
  if (moveu > 5) return;
  const lente = e.target.closest("[data-ampliar]"); if (lente) return ampliar(lente.dataset.ampliar);
  const dia = e.target.closest("[data-dia]"), ir = e.target.closest("[data-ir]");
  if (dia) abrirDia(dia.dataset.dia); else if (ir) abrirPeca(ir.dataset.ir);
});
ficha.addEventListener("pointerdown", () => moveu = 0);
mundo.addEventListener("pointerover", e => { const p = e.target.closest(".peca"); if (p) realcar(p.id); });
mundo.addEventListener("pointerout", e => { if (e.target.closest(".peca")) realcar(foco); });
addEventListener("keydown", e => {
  if (e.key === "Escape") fechar();
  const g = (e.key === "Enter" || e.key === " ") && e.target.closest(".passo");
  if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); }
});

let inicio = null, ultimo = null, moveu = 0;
palco.addEventListener("pointerdown", e => { inicio = ultimo = [e.clientX, e.clientY]; moveu = 0; });
addEventListener("pointermove", e => {
  if (!inicio) return;
  moveu = Math.max(moveu, Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]));
  if (moveu > 5) { cam.x += e.clientX - ultimo[0]; cam.y += e.clientY - ultimo[1]; aplicar(); }
  ultimo = [e.clientX, e.clientY];
});
["pointerup", "pointercancel"].forEach(t => addEventListener(t, () => inicio = null));
mundo.addEventListener("click", e => {
  if (moveu > 5 || e.target.closest("input")) return;
  const p = e.target.closest(".peca"); if (p) return abrirPeca(p.id);
  const h = e.target.closest(".zona h2"); if (h) irZona(h.parentElement.id.slice(2));
});
palco.addEventListener("wheel", e => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY * .01), e.clientX, e.clientY);
  else { cam.x -= e.deltaX; cam.y -= e.deltaY; aplicar(); }
}, { passive: false });

/* ---------- journeys inside zone 3: one row per day, one column per place ---------- */
/* [entry, from, to, what happens, record, loaded]   from === to: a day spent there.
   record: clear | restored | none (leg the logbook does not mention) */
const COLUNAS = { turasul: "Tura South", turanorte: "Tura North", tura: "Tura", she: "She-Khufu", roshe: "Ro-She Khufu", akhet: "Akhet-Khufu" };
const VIAGENS = [
  { nome: "1 · Days 3–10", ref: "Papyrus A · Tura", cols: ["tura", "akhet"], passos: [
    ["AI-3", "tura", "tura", "Arrives at Tura", "restored"],
    ["AI-4", "tura", "akhet", "Sails downriver", "clear"],
    [null, "akhet", "tura", "Return not recorded", "none"],
    ["AI-5", "tura", "akhet", "Sails in the afternoon", "clear"],
    ["AI-6", "akhet", "tura", "Sails upriver", "clear"],
    ["AI-8", "tura", "akhet", "Sails downriver", "clear"],
    ["AI-9", "akhet", "tura", "Sails upriver", "clear"],
    ["AI-10", "tura", "akhet", "Sails and moors", "restored"]] },
  { nome: "2 · Days 11–17", ref: "Papyrus A · dyke at Ro-She", cols: ["roshe"], passos: [
    ["AII-11", "roshe", "roshe", "Works on the dyke", "restored"],
    ["AII-12", "roshe", "roshe", "Works on the dyke", "restored"],
    ["AII-13", "roshe", "roshe", "Dyke, with 15(?) phyles", "restored"],
    ["AII-14", "roshe", "roshe", "Works on the dyke", "restored"],
    ["AII-17", "roshe", "roshe", "Lifts the piles of the dyke", "restored"]] },
  { nome: "3 · Days 25–30", ref: "Papyrus B · Tura South", cols: ["turasul", "she", "akhet"], passos: [
    ["BI-25", "turasul", "turasul", "Hauls stone", "restored"],
    ["BI-26", "turasul", "she", "Sails with stone", "restored", true],
    ["BI-27", "she", "akhet", "Arrives with stone", "clear", true],
    ["BI-28", "akhet", "turasul", "Returns upriver", "clear"],
    ["BI-29", "turasul", "turasul", "Hauls stone", "clear"],
    ["BI-30", "turasul", "turasul", "Hauls stone", "clear"]] },
  { nome: "4 · Days 2–8", ref: "Next month · Tura North", cols: ["turanorte", "roshe", "akhet"], passos: [
    ["BII-2", "turanorte", "turanorte", "Hauls stone", "clear"],
    ["BII-3", "turanorte", "akhet", "Sails with stone", "clear", true],
    [null, "akhet", "turanorte", "Return not recorded", "none"],
    ["BII-4", "turanorte", "turanorte", "Bread arrives; the Elite hauls", "restored"],
    ["BII-5", "turanorte", "turanorte", "Loads stone on the boats", "clear"],
    ["BII-6", "turanorte", "roshe", "Sails downriver", "clear"],
    ["BII-7", "roshe", "akhet", "Sails to Akhet-Khufu", "clear"],
    ["BII-7", "akhet", "roshe", "Heads back (place of night lost)", "none"],
    ["BII-8", "roshe", "turanorte", "Sails to Tura North", "restored"]] },
  { nome: "5 · Days 15–20", ref: "Same month · Tura South", cols: ["turasul", "she", "akhet"], passos: [
    ["BIII-15", "turasul", "turasul", "Hauls stone", "restored"],
    ["BIII-16", "turasul", "she", "Loads stone, sails", "restored", true],
    ["BIII-17", "she", "akhet", "Sails to Akhet-Khufu", "restored"],
    ["BIII-17", "akhet", "she", "Back to She-Khufu", "restored"],
    ["BIII-18", "she", "turasul", "Sails; night at Tura", "restored"],
    ["BIII-19", "turasul", "turasul", "Hauls stone", "restored"],
    ["BIII-20", "turasul", "turasul", "Hauls stone, loads 5 boats", "restored"]] },
  { nome: "6 · Days 21–25", ref: "Same month · Tura North", cols: ["turanorte", "roshe", "akhet"], passos: [
    ["BIV-21", "turanorte", "roshe", "Loads a boat and sails", "clear", true],
    ["BIV-22", "roshe", "akhet", "Sails to the Chapels", "clear"],
    [null, "akhet", "turanorte", "Return not recorded", "none"],
    ["BIV-25", "turanorte", "turanorte", "Hauls stone", "clear"]] },
];
let marcarDia = () => {};   // set below; also called when an entry is opened from elsewhere
(() => {
  const m = $(".zona .mapa");
  const P = Object.fromEntries(Object.entries(LUGARES).map(([k, l]) => [k, GEO.xy(l.lat, l.lon)]));
  P.tura = [0, 1].map(i => (P.turasul[i] + P.turanorte[i]) / 2);   // the entry does not say which Tura
  const usados = ["akhet", "she", "roshe", "turasul", "turanorte"];
  const x0 = Math.min(...usados.map(k => P[k][0])) - 190, y0 = Math.min(...usados.map(k => P[k][1])) - 190;
  const w = Math.max(...usados.map(k => P[k][0])) + 280 - x0, h = Math.max(...usados.map(k => P[k][1])) + 190 - y0;
  m.style.aspectRatio = `${w} / ${h}`;
  m.innerHTML = `<div class="corte" style="width:${GEO.W / w * 100}%;height:${GEO.H / h * 100}%;left:${-x0 / w * 100}%;top:${-y0 / h * 100}%"><canvas></canvas><svg viewBox="0 0 ${GEO.W} ${GEO.H}"></svg></div>`;
  const svg = m.querySelector("svg"), px = w / 500;
  const NOMES = { akhet: [-12, -12, "end"], she: [0, 30, "middle"], roshe: [10, -14, "start"], turasul: [14, 6, "start"], turanorte: [14, 6, "start"] };
  svg.innerHTML = `<defs><marker id="seta" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth="${16 * px}" markerHeight="${16 * px}" orient="auto"><path class="ponta" d="M0 0L10 5L0 10z"/></marker></defs>
    <g class="aguas"></g><g class="rota"></g>` + Object.entries(NOMES).map(([k, [dx, dy, a]]) =>
    `<g class="${LUGARES[k].hip ? "hip" : ""}"><circle cx="${P[k][0]}" cy="${P[k][1]}" r="${6 * px}"/>
     <text x="${P[k][0] + dx * px}" y="${P[k][1] + dy * px}" text-anchor="${a}" style="font-size:${15 * px}px;stroke-width:${4 * px}px">${LUGARES[k].nome}</text></g>`).join("");
  GEO.relief(m.querySelector("canvas")).catch(() => {});
  GEO.rivers().then(ways => svg.querySelector(".aguas").innerHTML = ways.filter(v => v.nile || v.libeini)
    .map(v => `<path class="${v.nile ? "nilo" : "antigo"}" d="M${v.pts.map(p => GEO.xy(...p).join(" ")).join("L")}"/>`).join("")).catch(() => {});

  const zona = m.closest(".zona");
  const palcoRota = document.createElement("div"); palcoRota.className = "rotas";
  m.replaceWith(palcoRota);
  palcoRota.innerHTML = `<div class="diagrama"></div><div class="lado"><p class="legenda-mapa"></p></div>`;
  palcoRota.querySelector(".lado").prepend(m);
  palcoRota.querySelector(".lado").insertAdjacentHTML("beforeend", `<p class="menor nota-mapa">The map shows the selected day. The arrow joins two places and does not trace a channel. She-Khufu and Ro-She Khufu are placed schematically.</p>`);
  palcoRota.insertAdjacentHTML("beforebegin", `<div class="viagens">${VIAGENS.map((v, i) => `<button type="button" data-viagem="${i}"><strong>${v.nome}</strong><span>${v.ref}</span></button>`).join("")}</div>
    <p class="menor ordem">The periods are in the order proposed by Tallet, who considers papyrus A probably the older and places the record between July and November of the year after the 13th cattle count. Papyrus A carries a month date, the first month of Akhet, which Tallet equates with about July. For papyrus B he proposes September to November.</p>
    <div class="chave"><span class="cheio">with stone</span><span class="vazio">load not stated</span><span class="restored">restored</span><span class="none">not recorded</span></div>`);

  let atual = 0;
  const LARGURA = 640, ROTULO = 70, TOPO = 52, LINHA = 66;
  function desenharViagem(i) {
    atual = i;
    const v = VIAGENS[i], passo = (LARGURA - ROTULO) / v.cols.length, X = k => ROTULO + passo * (v.cols.indexOf(k) + .5);
    const alt = TOPO + v.passos.length * LINHA;
    palcoRota.querySelector(".diagrama").innerHTML = `<svg viewBox="0 0 ${LARGURA} ${alt}">
      ${v.cols.map(k => `<line class="col" x1="${X(k)}" x2="${X(k)}" y1="${TOPO - 12}" y2="${alt}"/><text class="cab" x="${X(k)}" y="22">${COLUNAS[k]}</text>`).join("")}
      ${v.passos.map(([d, de, para, texto, reg, carga], n) => {
        const y = TOPO + n * LINHA + 40, a = X(de), b = X(para), s = Math.sign(b - a);
        const cls = `${reg} ${carga ? "cheio" : "vazio"}`, mid = Math.max(ROTULO + 100, Math.min(LARGURA - 100, (a + b) / 2));
        return `<g class="passo" ${d ? `data-dia="${d}"` : ""} data-n="${n}" tabindex="0" role="button">
          <rect x="0" y="${y - 38}" width="${LARGURA}" height="${LINHA}"/>
          <text class="num-dia" x="10" y="${y + 5}">${d ? "Day " + DIA[d].dia : "—"}</text>
          <text class="oque" x="${mid}" y="${y - 14}">${texto}</text>
          ${de === para ? `<circle class="fica ${cls}" cx="${a}" cy="${y + 4}" r="7"/>`
            : `<line class="trecho ${cls}" x1="${a + s * 6}" y1="${y + 4}" x2="${b - s * 14}" y2="${y + 4}"/><path class="bico ${cls}" d="M${b - s * 16} ${y - 3}L${b - s * 3} ${y + 4}L${b - s * 16} ${y + 11}z"/>`}
        </g>`;
      }).join("")}</svg>`;
    zona.querySelectorAll("[data-viagem]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.viagem === i));
    escolher(Math.max(0, v.passos.findIndex(p => p[1] !== p[2])));
  }
  function escolher(n) {
    const [d, de, para, , reg] = VIAGENS[atual].passos[n], a = P[de], b = P[para];
    zona.querySelectorAll(".passo").forEach(g => g.classList.toggle("atual", +g.dataset.n === n));
    let desenho = `<circle class="aqui" cx="${a[0]}" cy="${a[1]}" r="${14 * px}" style="stroke-width:${3 * px}px"/>`;
    if (de !== para) {
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const c = [(a[0] + b[0]) / 2 + uy * 60 * px, (a[1] + b[1]) / 2 - ux * 60 * px];
      desenho = `<path class="perna ${reg}" style="stroke-width:${3.5 * px}px" marker-end="url(#seta)" d="M${a}Q${c} ${[b[0] - ux * 8 * px, b[1] - uy * 8 * px]}"/>`;
    }
    if (de === "tura" || para === "tura") desenho += `<text x="${P.tura[0] + 12 * px}" y="${P.tura[1] + 5 * px}" style="font-size:${15 * px}px;stroke-width:${4 * px}px">Tura, not specified</text>`;
    svg.querySelector(".rota").innerHTML = desenho;
    zona.querySelector(".legenda-mapa").textContent = `${d ? rotuloDia(DIA[d]) : "No entry"}: ${de === para ? "at " + COLUNAS[de] : COLUNAS[de] + " to " + COLUNAS[para]}`;
  }
  marcarDia = id => {
    const tem = v => v.passos.findIndex(p => p[0] === id);
    const i = tem(VIAGENS[atual]) >= 0 ? atual : VIAGENS.findIndex(v => tem(v) >= 0);
    if (i < 0) return;
    if (i !== atual) desenharViagem(i);
    escolher(tem(VIAGENS[i]));
  };
  zona.addEventListener("click", e => {
    const b = e.target.closest("[data-viagem]"); if (b) { desenharViagem(+b.dataset.viagem); arrumar(); return; }
    const g = e.target.closest(".passo"); if (g && moveu <= 5) escolher(+g.dataset.n);
  });
  desenharViagem(0);
})();

/* ---------- transport test inside zone 5 ---------- */
(() => {
  const CAMPOS = [["ciclo", "Days per delivery", 3, 6, .2, 4, "days"], ["carga", "Load per trip", 25, 80, 5, 55, "t"],
    ["bloco", "Casing block", 2, 3, .1, 2.5, "t"], ["safra", "Sailing season", 99, 150, 1, 120, "days"], ["anos", "Build duration", 20, 30, .5, 27.5, "years"]];
  const v = Object.fromEntries(CAMPOS.map(c => [c[0], c[5]])), t = $(".zona .teste");
  t.innerHTML = `<div class="saida" aria-live="polite"></div><div class="ajustes">${CAMPOS.map(([id, n, a, b, p, ini, u]) =>
    `<label>${n}<output>${ini} ${u}</output><input type="range" data-c="${id}" data-u="${u}" min="${a}" max="${b}" step="${p}" value="${ini}"></label>`).join("")}</div>
    <p class="menor">The 27.5-year build and the 64,070 casing blocks are the assumptions of Dubray and Choi (2026, preprint). The authors state that the duration is their own assumption. The Turin Canon gives Khufu 23 years, and the logbook, dated to regnal year 26 or 27 by the usual reading, suggests a longer reign. Neither figure gives the duration of the works. Tallet places the transport of stone during the flood, from late July to early November.</p>`;
  const calc = () => {
    const blocos = Math.floor(v.carga / v.bloco);
    t.querySelector(".saida").innerHTML = `<p><b>${Math.round(30 / v.ciclo * blocos)}</b>casing blocks a month</p>
      <p><b>${(64070 / (v.safra / v.ciclo * blocos * v.anos)).toFixed(1)}</b>teams to deliver 64,070 casing blocks in ${v.anos} years</p>`;
  };
  t.addEventListener("input", e => { const c = e.target.dataset.c; v[c] = +e.target.value; e.target.previousElementSibling.textContent = `${v[c]} ${e.target.dataset.u}`; calc(); });
  t.addEventListener("pointerdown", e => e.stopPropagation());
  calc();
})();

/* lay out again whenever a picture changes a height */
document.querySelectorAll(".peca img").forEach(i => i.addEventListener("load", arrumar));
document.fonts.ready.then(() => { arrumar(); tudo(); });
arrumar(); tudo();

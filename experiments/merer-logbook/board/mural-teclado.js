/* Keyboard path: Tab / Shift+Tab goes from one zone to the next, arrows or W A S D move inside the zone
   and carry on into the neighbouring zone at either end,
   Enter opens, Escape closes, Home shows the whole board. */
(() => {
  const zonas = [...document.querySelectorAll(".zona")].sort((a, b) =>
    +a.querySelector(".num").textContent - +b.querySelector(".num").textContent);
  const ITENS = ".peca, [data-viagem], .passo, input[type=range], .dia button, .dia a, td a, td button";
  let atual = -1;

  const barra = document.querySelector(".barra");
  barra.insertAdjacentHTML("afterbegin", `<button type="button" data-caminho="-1" aria-label="Previous zone">‹</button>
    <output id="onde">–/${zonas.length}</output><button type="button" data-caminho="1" aria-label="Next zone">›</button>`);
  document.querySelector("#indice").insertAdjacentHTML("beforeend",
    `<small class="teclas"><kbd>Tab</kbd> next zone<br><kbd>↑ ↓ ← →</kbd> or <kbd>W A S D</kbd> move<br><kbd>Enter</kbd> open · <kbd>Esc</kbd> close<br><kbd>Home</kbd> whole board</small>`);

  function marcar(i) {
    atual = i;
    zonas.forEach((z, n) => z.classList.toggle("aqui", n === i));
    document.querySelectorAll("#indice [data-zona]").forEach(b => b.setAttribute("aria-current", "z-" + b.dataset.zona === zonas[i]?.id));
    document.querySelector("#onde").textContent = `${i < 0 ? "–" : i + 1}/${zonas.length}`;
  }
  const focar = el => el.focus({ preventScroll: true });
  function entrar(i, noFim) {
    const n = (i + zonas.length) % zonas.length;
    marcar(n);
    irZona(zonas[n].id.slice(2));
    const itens = zonas[n].querySelectorAll(ITENS), el = itens[noFim ? itens.length - 1 : 0];
    if (el) { focar(el); if (noFim) enxergar(el); }
  }
  /* pan until the focused item is on screen and clear of the menu, the bar and the panel */
  function enxergar(el) {
    const r = el.getBoundingClientRect();
    const esq = innerWidth > 900 ? 240 : 10, dir = innerWidth - (painel.classList.contains("aberto") && innerWidth > 900 ? painel.offsetWidth + 30 : 10);
    if (r.right > dir) cam.x -= r.right - dir;
    else if (r.left < esq) cam.x += esq - r.left;
    if (r.bottom > innerHeight - 90) cam.y -= r.bottom - (innerHeight - 90);
    else if (r.top < 20) cam.y += 20 - r.top;
    aplicar();
  }
  const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function vizinho(de, tecla, zona) {
    const eixo = /Left|Right/.test(tecla) ? 0 : 1, sinal = /Right|Down/.test(tecla) ? 1 : -1;
    const o = centro(de);
    let melhor = null, nota = Infinity;
    zona.querySelectorAll(ITENS).forEach(el => {
      if (el === de) return;
      const c = centro(el), frente = (c[eixo] - o[eixo]) * sinal, lado = Math.abs(c[1 - eixo] - o[1 - eixo]);
      /* only what is in line counts: same column for up and down, same row for left and right */
      const r = el.getBoundingClientRect(), q = de.getBoundingClientRect();
      const emLinha = eixo ? r.left < q.right - 2 && r.right > q.left + 2 : r.top < q.bottom - 2 && r.bottom > q.top + 2;
      if (frente <= 4 || !emLinha) return;
      const n = frente + lado * 3;
      if (n < nota) { nota = n; melhor = el; }
    });
    return melhor;
  }
  addEventListener("keydown", e => {
    if (lupa.open || e.metaKey || e.ctrlKey || e.altKey) return;
    moveu = 0;   // a previous drag must not swallow the click that Enter produces
    if (e.key === "Tab") { e.preventDefault(); return entrar(atual < 0 ? 0 : atual + (e.shiftKey ? -1 : 1)); }
    if (e.key === "Home") { e.preventDefault(); marcar(-1); document.activeElement.blur(); fechar(); return tudo(true); }
    const tecla = { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight" }[e.key.toLowerCase()] || e.key;
    if (!tecla.startsWith("Arrow")) return;
    const el = document.activeElement, avanca = /Right|Down/.test(tecla);
    if (el.matches("input[type=range]") && /Left|Right/.test(tecla)) {   // these move the slider
      if (e.key === tecla) return;
      e.preventDefault(); avanca ? el.stepUp() : el.stepDown();
      return el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    e.preventDefault();
    const zona = el.closest(".zona") || zonas[atual];
    if (!zona) return entrar(0);
    const itens = [...zona.querySelectorAll(ITENS)];
    /* nearest item in that direction; failing that, the next one in reading order; past the end, the next zone */
    const alvo = el.closest(".zona") ? vizinho(el, tecla, zona) || itens[itens.indexOf(el) + (avanca ? 1 : -1)] : itens[0];
    if (!alvo) return entrar(zonas.indexOf(zona) + (avanca ? 1 : -1), !avanca);
    focar(alvo); enxergar(alvo);
    const aberto = painel.classList.contains("aberto");
    if (alvo.matches(".peca")) { if (aberto) abrirPeca(alvo.id); else realcar(alvo.id); }
    if (alvo.dataset.dia) { if (aberto) abrirDia(alvo.dataset.dia); else if (alvo.matches(".passo")) marcarDia(alvo.dataset.dia); }
  });
  barra.addEventListener("click", e => {
    const b = e.target.closest("[data-caminho]");
    if (b) entrar(atual < 0 ? 0 : atual + +b.dataset.caminho);
    if (e.target.closest("#tudo")) marcar(-1);
  });
  document.querySelector("#indice").addEventListener("click", e => {
    const b = e.target.closest("[data-zona]");
    if (b) marcar(zonas.findIndex(z => z.id === "z-" + b.dataset.zona));
  });
  mundo.addEventListener("focusin", e => {
    const z = e.target.closest(".zona"); if (z) marcar(zonas.indexOf(z));
  });
})();

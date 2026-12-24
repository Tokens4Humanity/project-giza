/* Keyboard path: Tab / Shift+Tab goes from one zone to the next, arrows or W A S D move inside the zone
   and carry on into the neighbouring zone at either end,
   Enter opens, Escape closes, Home shows the whole board. */
(() => {
  const zones = [...document.querySelectorAll(".zone")].sort((a, b) =>
    +a.querySelector(".num").textContent - +b.querySelector(".num").textContent);
  const ITEMS = ".piece, [data-journey], .step, input[type=range], .day button, .day a, td a, td button";
  let current = -1;

  const toolbar = document.querySelector(".toolbar");
  toolbar.insertAdjacentHTML("afterbegin", `<button type="button" data-direction="-1" aria-label="Previous zone">‹</button>
    <output id="position">–/${zones.length}</output><button type="button" data-direction="1" aria-label="Next zone">›</button>`);
  document.querySelector("#zoneIndex").insertAdjacentHTML("beforeend",
    `<small class="shortcuts"><kbd>Tab</kbd> next zone<br><kbd>↑ ↓ ← →</kbd> or <kbd>W A S D</kbd> move<br><kbd>Enter</kbd> open · <kbd>Esc</kbd> close<br><kbd>Home</kbd> whole board</small>`);

  function markZone(i) {
    current = i;
    zones.forEach((z, n) => z.classList.toggle("here", n === i));
    document.querySelectorAll("#zoneIndex [data-zone]").forEach(b => b.setAttribute("aria-current", "z-" + b.dataset.zone === zones[i]?.id));
    document.querySelector("#position").textContent = `${i < 0 ? "–" : i + 1}/${zones.length}`;
  }
  const focusItem = el => el.focus({ preventScroll: true });
  function enterZone(i, atEnd) {
    const n = (i + zones.length) % zones.length;
    markZone(n);
    goToZone(zones[n].id.slice(2));
    const items = zones[n].querySelectorAll(ITEMS), el = items[atEnd ? items.length - 1 : 0];
    if (el) { focusItem(el); if (atEnd) bringIntoView(el); }
  }
  /* pan until the focused item is on screen and clear of the menu, the bar and the panel */
  function bringIntoView(el) {
    const r = el.getBoundingClientRect();
    const left = innerWidth > 900 ? 240 : 10, right = innerWidth - (panel.classList.contains("opened") && innerWidth > 900 ? panel.offsetWidth + 30 : 10);
    if (r.right > right) cam.x -= r.right - right;
    else if (r.left < left) cam.x += left - r.left;
    if (r.bottom > innerHeight - 90) cam.y -= r.bottom - (innerHeight - 90);
    else if (r.top < 20) cam.y += 20 - r.top;
    applyCamera();
  }
  const centre = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function neighbour(from, pressed, zone) {
    const axis = /Left|Right/.test(pressed) ? 0 : 1, sign = /Right|Down/.test(pressed) ? 1 : -1;
    const o = centre(from);
    let best = null, score = Infinity;
    zone.querySelectorAll(ITEMS).forEach(el => {
      if (el === from) return;
      const c = centre(el), ahead = (c[axis] - o[axis]) * sign, side = Math.abs(c[1 - axis] - o[1 - axis]);
      /* only what is in line counts: same column for up and down, same row for left and right */
      const r = el.getBoundingClientRect(), q = from.getBoundingClientRect();
      const inLine = axis ? r.left < q.right - 2 && r.right > q.left + 2 : r.top < q.bottom - 2 && r.bottom > q.top + 2;
      if (ahead <= 4 || !inLine) return;
      const n = ahead + side * 3;
      if (n < score) { score = n; best = el; }
    });
    return best;
  }
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    moved = 0;   // a previous drag must not swallow the click that Enter produces
    if (e.key === "Tab") { e.preventDefault(); return enterZone(current < 0 ? 0 : current + (e.shiftKey ? -1 : 1)); }
    if (e.key === "Home") { e.preventDefault(); markZone(-1); document.activeElement.blur(); closePanel(); return showAll(true); }
    const pressed = { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight" }[e.key.toLowerCase()] || e.key;
    if (!pressed.startsWith("Arrow")) return;
    const el = document.activeElement, forward = /Right|Down/.test(pressed);
    if (el.matches("input[type=range]") && /Left|Right/.test(pressed)) {   // these move the slider
      if (e.key === pressed) return;
      e.preventDefault(); forward ? el.stepUp() : el.stepDown();
      return el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    e.preventDefault();
    const zone = el.closest(".zone") || zones[current];
    if (!zone) return enterZone(0);
    const items = [...zone.querySelectorAll(ITEMS)];
    /* nearest item in that direction; failing that, the next one in reading order; past the end, the next zone */
    const target = el.closest(".zone") ? neighbour(el, pressed, zone) || items[items.indexOf(el) + (forward ? 1 : -1)] : items[0];
    if (!target) return enterZone(zones.indexOf(zone) + (forward ? 1 : -1), !forward);
    focusItem(target); bringIntoView(target);
    const opened = panel.classList.contains("opened");
    if (target.matches(".piece")) { if (opened) openPiece(target.id); else highlight(target.id); }
    if (target.dataset.day) { if (opened) openEntry(target.dataset.day); else if (target.matches(".step")) markDay(target.dataset.day); }
  });
  toolbar.addEventListener("click", e => {
    const b = e.target.closest("[data-direction]");
    if (b) enterZone(current < 0 ? 0 : current + +b.dataset.direction);
    if (e.target.closest("#showAll")) markZone(-1);
  });
  document.querySelector("#zoneIndex").addEventListener("click", e => {
    const b = e.target.closest("[data-zone]");
    if (b) markZone(zones.findIndex(z => z.id === "z-" + b.dataset.zone));
  });
  world.addEventListener("focusin", e => {
    const z = e.target.closest(".zone"); if (z) markZone(zones.indexOf(z));
  });
})();

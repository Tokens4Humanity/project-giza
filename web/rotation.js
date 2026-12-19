// Drag the near surface with the pointer. Old camera/invert preferences are deliberately ignored.
(() => {
  const key = "giza.drag.speed.v3";
  const bar = document.createElement("div");
  bar.className="rotationControls";
  bar.style.cssText =
    "display:flex;gap:10px;align-items:center;margin:8px 0 14px";
  bar.innerHTML = `<small>DRAG TO ROTATE</small><select aria-label="Rotation speed" style="width:auto;margin:0;padding:6px 10px"><option value="0.55">Slow</option><option value="1" selected>Normal</option><option value="1.6">Fast</option></select>`;
  document.querySelector("main, .tabs").before(bar);
  const speed = bar.querySelector("select");
  function read() {
    try {
      const value = localStorage.getItem(key);
      speed.value = ["0.55", "1", "1.6"].includes(value) ? value : "1";
    } catch {
      speed.value = "1";
    }
  }
  speed.onchange = () => {
    try {
      localStorage.setItem(key, speed.value);
    } catch {}
  };
  window.addEventListener("storage", (e) => {
    if (e.key === key) read();
  });
  read();
  window.gizaDrag = {
    rate(el) {
      return (
        (Math.PI * Number(speed.value)) /
        Math.max(330, Math.min(el.clientHeight, el.clientWidth))
      );
    },
    connect(el, rotate) {
      let point;
      el.onpointerdown = (e) => {
        if (e.isPrimary === false || e.button !== 0) return;
        el.setPointerCapture(e.pointerId);
        point = [e.clientX, e.clientY, e.pointerId];
      };
      el.onpointermove = (e) => {
        if (
          !point ||
          e.pointerId !== point[2] ||
          !el.hasPointerCapture(e.pointerId)
        )
          return;
        const rate = this.rate(el);
        rotate((e.clientX - point[0]) * rate, (e.clientY - point[1]) * rate);
        point = [e.clientX, e.clientY, e.pointerId];
      };
      el.onlostpointercapture = el.onpointercancel = (e) => {
        if (point?.[2] === e.pointerId) point = null;
      };
    },
  };
})();

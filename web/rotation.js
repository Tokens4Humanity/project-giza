// Shared by the 3D workspace and both legacy canvas projections.
(() => {
  const key = "giza.drag.v2";
  const bar = document.createElement("div");
  bar.style.cssText =
    "display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:8px 0 14px";
  bar.innerHTML = `<small>DRAG</small><button type="button" data-orbit="camera">Orbit camera</button><button type="button" data-orbit="model">Grab model</button><details style="padding:0;margin:0;border:none"><summary>Fine-tune</summary><div style="display:flex;flex-wrap:wrap;gap:14px;padding:8px 0"><label style="display:flex;gap:5px"><input type="checkbox" style="width:auto;margin:0" data-x> Flip horizontal</label><label style="display:flex;gap:5px"><input type="checkbox" style="width:auto;margin:0" data-y> Flip vertical</label><label style="display:flex;gap:6px">Speed <select data-speed style="width:auto;margin:0"><option value="0.55">Slow</option><option value="1">Normal</option><option value="1.6">Fast</option></select></label></div></details>`;
  document.querySelector("main, .tabs").before(bar);
  const x = bar.querySelector("[data-x]"),
    y = bar.querySelector("[data-y]"),
    speed = bar.querySelector("[data-speed]");
  let mode = "camera";
  function sync() {
    for (const b of bar.querySelectorAll("[data-orbit]")) {
      b.setAttribute("aria-pressed", b.dataset.orbit === mode);
      b.style.background = b.dataset.orbit === mode ? "#91d9c3" : "#203437";
      b.style.color = b.dataset.orbit === mode ? "#11242a" : "#f5efe2";
    }
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          mode,
          x: x.checked,
          y: y.checked,
          speed: speed.value,
        }),
      );
    } catch {}
  }
  function read() {
    try {
      const p = JSON.parse(localStorage.getItem(key) || "{}");
      mode = p.mode === "model" ? "model" : "camera";
      x.checked = !!p.x;
      y.checked = !!p.y;
      speed.value = ["0.55", "1", "1.6"].includes(p.speed) ? p.speed : "1";
    } catch {
      speed.value = "1";
    }
    sync();
  }
  for (const b of bar.querySelectorAll("[data-orbit]"))
    b.onclick = () => {
      mode = b.dataset.orbit;
      x.checked = y.checked = false;
      sync();
    };
  bar.onchange = sync;
  window.addEventListener("storage", (e) => {
    if (e.key === key) read();
  });
  read();
  window.gizaDrag = {
    get horizontal() {
      return (mode === "camera" ? -1 : 1) * (x.checked ? -1 : 1);
    },
    get vertical() {
      return (mode === "camera" ? -1 : 1) * (y.checked ? -1 : 1);
    },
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
        rotate(
          (e.clientX - point[0]) * rate * this.horizontal,
          (e.clientY - point[1]) * rate * this.vertical,
        );
        point = [e.clientX, e.clientY, e.pointerId];
      };
      el.onlostpointercapture = el.onpointercancel = (e) => {
        if (point?.[2] === e.pointerId) point = null;
      };
    },
  };
})();

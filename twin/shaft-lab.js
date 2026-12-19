import { levels } from "./model.js";
import { study, count, outlet } from "./shaft-study.js";
export function shaftLab() {
  const el = (id) => document.getElementById(id);
  const target = el("shaftStudy");
  target.innerHTML = `<small>EXP–005 · KING’S NORTH CHANNEL / BLOCKS 6–23</small><h2>How many courses does one stone cross?</h2><p>Compare 18 roof-and-wall blocks from Gantenbrink’s CAD profile with Petrie’s northeast course elevations. This is a side projection, not an installation sequence.</p>
 <div class=buttons id=blockKeys></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(315px,100%),1fr));gap:20px;margin:16px 0"><div style="background:#19292c;border-radius:12px;padding:10px"><canvas width=850 height=530 style="width:100%;cursor:default" id=blockChart aria-label="Selected inclined shaft segment and course boundaries"></canvas><p class=legend><i style="--key:#ffcf87">Selected block span</i><i style="--key:#88d6bf">NE course level</i></p></div><div><strong id=blockSummary></strong><p id=blockResult></p><label for=datum>Vertical shift <output id=shift></output></label><input type=range min=-100 max=100 step=1 value=0 id=datum><div class=buttons><button id=baseZero>Drawing baseline</button><button id=mouthZero>Match outlet height</button></div><p id=nearby></p><p class=concise>Why shift? The scaled drawing’s upper endpoint is near 79.00 m; the field account gives 78.43 m. A constant shift is a sensitivity test, not a survey correction. The pink joint tick marks each end; line thickness is illustrative.</p></div></div>
 <details><summary>What is measured? What did we exclude?</summary><p>We traced the low ends of joint marks between grooved cover blocks, not the estimated joints between floor blocks. Approximate scale: 230.3 m across the drawing’s 28,414-unit footprint. Distances are projected, not corrected for lateral bends. The corner levels are proxies for interior masonry. Counts use a ±5 cm test window, not a claim of survey precision.</p><a href="https://web.archive.org/web/20100221010849/http://www.cheops.org/startpage/thefindings/thefindings.htm" target=_blank rel=noreferrer>Upuaut findings ↗</a> · <a href="https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate8.html" target=_blank rel=noreferrer>Petrie Plate VIII ↗</a></details><hr>`;
  let block = 23;
  function paint() {
    const d = el("datum").valueAsNumber / 100,
      r = study(d)[block - 6];
    for (const b of el("blockKeys").children)
      b.setAttribute("aria-pressed", Number(b.textContent) === block);
    el("shift").textContent = `${Math.round(d * 100)} cm`;
    el("blockSummary").textContent =
      `No. ${block} · ${r.length.toFixed(2)} m projected`;
    el("blockResult").textContent =
      `Rise ${r.rise.toFixed(2)} m. From ${r.lo.toFixed(2)} to ${r.hi.toFixed(2)} m this segment crosses ${r.crossing.length} modeled boundaries and occupies ${r.bands} course bands.`;
    el("nearby").textContent =
      `At this shift ${count(d)} of 19 cover joints lie within 5 cm of a course level. All 18 segments still span multiple bands.`;
    const ctx = el("blockChart").getContext("2d"),
      Y = (z) => 265 - 133 * (z - (r.lo + r.hi) / 2),
      dx = 133 * Math.sqrt(r.length ** 2 - r.rise ** 2),
      x = 465 - dx / 2,
      y = Y(r.lo),
      to = Y(r.hi);
    ctx.clearRect(0, 0, 850, 530);
    ctx.font = "22px system-ui";
    ctx.fillStyle = "#9edaca";
    ctx.lineWidth = 1.5;
    levels.forEach((z, i) => {
      const a = Y(z);
      if (a > 22 && a < 510) {
        ctx.fillText(`${i} · ${z.toFixed(2)} m`, 10, a - 7);
        ctx.strokeStyle = "#79bcaa99";
        ctx.beginPath();
        ctx.moveTo(16, a);
        ctx.lineTo(830, a);
        ctx.stroke();
      }
    });
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.atan2(y - to, dx));
    const L = r.length * 133;
    ctx.fillStyle = "#ffcf87";
    ctx.fillRect(0, -25, L, 25);
    ctx.fillStyle = "#ff9784";
    for (const k of [0, L]) ctx.fillRect(k - 2, -40, 4, 58);
    ctx.restore();
  }
  for (let i = 6; i <= 23; i++) {
    const b = document.createElement("button");
    b.textContent = i;
    b.onclick = () => {
      block = i;
      paint();
    };
    el("blockKeys").append(b);
  }
  el("datum").oninput = paint;
  el("baseZero").onclick = () => {
    el("datum").value = 0;
    paint();
  };
  el("mouthZero").onclick = () => {
    el("datum").value = Math.round(100 * (78.43 - outlet));
    paint();
  };
  paint();
}

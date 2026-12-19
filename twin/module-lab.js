import { seat } from "./seat.js";
import "../web/rotation.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import results from "./module-results.json" with { type: "json" };
import { levels } from "./model.js";
const $ = (id) => document.getElementById(id),
  set = (id, x) => ($(id).textContent = x);
const names = {
  kn: "King · North",
  ks: "King · South",
  qn: "Queen · North",
  qs: "Queen · South",
};
const {
  outer_width: W,
  cover_depth: C,
  floor_depth: F,
  opening: [w, h],
} = results.section;
let chosen,
  theta,
  ex = false,
  frame = 0,
  mode = "fit",
  base = 1,
  start = 0;
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 120),
  host = $("scene");
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
host.prepend(renderer.domElement);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = false;
orbit.addEventListener(
  "start",
  () =>
    (orbit.rotateSpeed =
      (window.gizaDrag.rate(renderer.domElement) * host.clientHeight) /
      (2 * Math.PI)),
);
const light = new T.DirectionalLight(0xffefda, 2.25);
light.position.set(-3, 6, 5);
scene.add(light, new T.HemisphereLight(0xfff7e7, 0x87acbc, 1.65));
const parts = [],
  up = new T.Vector3(0, 1, 0);
let stop, design;
function component(pts, depth, color, ghost = false, shear = 0) {
  const shape = new T.Shape(pts.map((v) => new T.Vector2(...v)));
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  if (shear) {
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      if (pos.getZ(i) > depth / 2) pos.setZ(i, depth + pos.getY(i) * shear);
    geometry.computeVertexNormals();
  }
  const obj = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color,
      transparent: ghost,
      opacity: ghost ? 0.24 : 1,
      depthWrite: !ghost,
      side: T.DoubleSide,
    }),
  );
  obj.add(
    new T.LineSegments(
      new T.EdgesGeometry(geometry),
      new T.LineBasicMaterial({
        color: ghost ? 0xffd4be : 0x171f1c,
        opacity: ghost ? 0.8 : 0.38,
        transparent: true,
      }),
    ),
  );
  scene.add(obj);
  return obj;
}
function build() {
  for (const obj of [...parts, stop])
    if (obj) {
      scene.remove(obj);
      obj.traverse((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
    }
  parts.length = 0;
  const { run: x, rise: y, length: L } = chosen;
  theta = Math.atan2(y, x);
  design = seat(chosen, results.section, $("joint").value === "plumb");
  const axis = new T.Vector3(Math.cos(theta), Math.sin(theta), 0),
    normal = new T.Vector3(-axis.y, axis.x, 0);
  const lower = component(
    [
      [0, 0],
      [x, 0],
      [x, y],
    ],
    W,
    0x98745a,
  );
  lower.position.z = -W / 2;
  const floor = component(
    [
      [0, 0],
      [L, 0],
      [L, F],
      [0, F],
    ],
    W,
    0x56ac9a,
  );
  floor.rotation.z = theta;
  floor.position.z = -W / 2;
  const cover = component(
    [
      [-W / 2, 0],
      [-w / 2, 0],
      [-w / 2, h],
      [w / 2, h],
      [w / 2, 0],
      [W / 2, 0],
      [W / 2, C],
      [-W / 2, C],
    ],
    L,
    0xefbd76,
    false,
    design.shear,
  );
  cover.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), normal, axis),
  );
  cover.position.copy(normal).multiplyScalar(F);
  const upper = component(
    [
      [0, 0],
      [x * design.stretch, y * design.stretch],
      [0, y * design.stretch],
    ],
    W,
    0xb59068,
  );
  upper.position.copy(normal).multiplyScalar(F + C);
  upper.position.z = -W / 2;
  parts.push(lower, floor, cover, upper);
  for (const p of parts) p.userData.origin = p.position.clone();
  stop = component(
    [
      [0, 0],
      [0.48, 0],
      [0.48 + design.extension, C],
      [design.extension, C],
    ],
    W,
    0xe38f78,
    true,
  );
  stop.rotation.z = theta;
  stop.userData.normal = normal;
  stop.userData.axis = axis;
}
function render() {
  renderer.render(scene, camera);
  const units = camera.zoom > 135 ? 0.5 : 1;
  $("scale").style.width = camera.zoom * units + "px";
  set("scale", units + " m");
}
orbit.addEventListener("change", render);
function fit(m) {
  mode = m;
  const { run: x, rise: y, length: L } = chosen;
  const dir =
    m === "end"
      ? new T.Vector3(-x, -y, 0)
      : m === "side"
        ? new T.Vector3(0, 0, 1)
        : new T.Vector3(-0.88, 0.32, 1);
  orbit.target.set(
    x / 2 - ((F + C) * Math.sin(theta)) / 2,
    y / 2 + ((F + C) * Math.cos(theta)) / 2,
    0,
  );
  camera.position.copy(orbit.target).addScaledVector(dir.normalize(), 16);
  base =
    m === "end"
      ? Math.min(host.clientWidth, host.clientHeight) / 1.42
      : Math.min(
          host.clientWidth / (x + 2.3),
          host.clientHeight / (y + 2.3 + (ex ? 1.6 : 0)),
        );
  camera.zoom = base;
  orbit.minZoom = base / 3;
  orbit.maxZoom = base * 10;
  camera.updateProjectionMatrix();
  orbit.update();
  render();
}
function resize() {
  if (!host.clientWidth || !host.clientHeight) return;
  const w = host.clientWidth,
    h = host.clientHeight;
  renderer.setSize(w, h);
  camera.left = -w / 2;
  camera.right = w / 2;
  camera.top = h / 2;
  camera.bottom = -h / 2;
  camera.updateProjectionMatrix();
  if (chosen) fit(mode);
}
new ResizeObserver(resize).observe(host);
resize();
function obstruction() {
  return (
    $("neighbor").checked &&
    $("method").value === "vertical" &&
    +$("gap").value / 100 < design.clearance - 1e-8
  );
}
function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  set("play", "▶ Replay");
}
function stage() {
  const t = +$("time").value,
    vec = stop.userData.normal,
    d = +$("gap").value / 100,
    vertical = $("method").value === "vertical",
    blocked = obstruction();
  stop.position
    .copy(vec)
    .multiplyScalar(F)
    .addScaledVector(stop.userData.axis, chosen.length + d);
  stop.position.z = -W / 2;
  stop.visible = $("neighbor").checked && !ex && t >= 4;
  const limit = 1.2,
    halt = 4 + 2 * (1 - C / limit);
  let clipped = false;
  for (const [i, o] of parts.entries()) {
    o.position.copy(o.userData.origin);
    o.visible = ex || t >= i * 2;
    if (ex) {
      o.position.addScaledVector(vec, (i - 1.5) * 0.6);
      continue;
    }
    const offset = limit * (1 - Math.max(0, Math.min(1, (t - 2 * i) / 2)));
    if (i === 2 && vertical) {
      const collision =
        blocked && offset > 0 && offset < C && offset * Math.tan(theta) > d;
      o.position.addScaledVector(
        up,
        (collision ? C : offset) / Math.cos(theta),
      );
      if (collision) clipped = true;
    } else o.position.addScaledVector(i === 2 ? vec : up, offset);
  }
  if (mode === "end") {
    parts[0].visible = parts[3].visible = stop.visible = false;
  }
  const outcome = $("moduleResult");
  outcome.textContent = ex
    ? "Look for the gap beneath the gold stone. The green floor closes it."
    : clipped
      ? "This placement is obstructed. Compare the two end shapes without changing the load."
      : t >= 8
        ? "The opening is now enclosed. A finished fit does not show that a crew could reach it. Try the exceptional joint below."
        : "Assembly preview: the crew works from the exposed side, not inside the channel.";
  const ev = chosen.events[Math.min(3, Math.floor(t / 2))];
  set(
    "clock",
    ex ? "PARTS SEPARATED" : clipped ? "BLOCKED" : `${t.toFixed(2)} / 8.00 s`,
  );
  set(
    "action",
    ex
      ? "Brown wedges · green floor · gold one-piece grooved cover."
      : clipped
        ? "No clearance. Ghost neighbor obstructs lowering."
        : t >= 8
          ? "Final arrangement. Replay to test whether the selected path can reach it."
          : `Step ${Math.floor(t / 2) + 1} · ${ev.component} · ${design.volumes[Math.min(3, Math.floor(t / 2))].toFixed(3)} m³`,
  );
  [...$("steps").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", !ex && t >= i * 2 && t < (i + 1) * 2),
  );
  $("separate").setAttribute("aria-pressed", ex);
  $("assembled").setAttribute("aria-pressed", !ex && t === 8);
  render();
  return halt;
}
function play() {
  if (frame) {
    pause();
    return;
  }
  ex = false;
  fit("fit");
  start = performance.now();
  set("play", "Ⅱ Pause");
  const tick = (now) => {
    const t = (now - start) / 1000,
      halt = 4 + 2 * (1 - C / 1.2);
    $("time").value = Math.min(8, t, obstruction() ? halt : 8);
    stage();
    if (t >= 8 || (obstruction() && t >= halt)) {
      pause();
      if (obstruction()) {
        set("clock", "BLOCKED");
        set(
          "moduleResult",
          "Only this approach failed. Switch the uphill joint plane to Vertical (plumb) and replay with the same gap.",
        );
        set(
          "action",
          "Stopped at the uphill neighbor. Change approach, remove the neighbor, or increase clearance.",
        );
      }
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}
function chart() {
  const row = chosen,
    d = +$("shift").value / 100,
    lo = row.z + d,
    hi = lo + row.rise;
  const bands = 1 + levels.filter((v) => v > lo && v < hi).length;
  set("shiftV", `${Math.round(d * 100)} cm`);
  set(
    "bands",
    `This span intersects ${bands} NE course bands at this shift. With ±1 m of vertical registration variation: ${row.bands[0]}–${row.bands[2]} bands.`,
  );
  const ctx = $("plot").getContext("2d"),
    scale = Math.min(140, 365 / row.rise, 510 / row.run),
    Y = (z) => 220 - scale * (z - (lo + hi) / 2);
  ctx.clearRect(0, 0, 820, 440);
  ctx.font = "21px system-ui";
  for (const [i, z] of levels.entries()) {
    const y = Y(z);
    if (y < 24 || y > 425) continue;
    ctx.fillStyle = "#8aadad";
    ctx.fillText(`NE ${i} · ${z.toFixed(2)} m`, 15, y - 6);
    ctx.fillStyle = "#588483";
    ctx.fillRect(18, y, 780, 1);
  }
  const x = 470 - (row.run * scale) / 2;
  ctx.beginPath();
  ctx.moveTo(x, Y(lo));
  ctx.lineTo(x + scale * row.run, Y(hi));
  ctx.strokeStyle = "#ffcb81";
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.strokeStyle = "#ff896a";
  ctx.lineWidth = 4;
  const end = chosen.id === "ks15" ? 0 : theta;
  ctx.beginPath();
  ctx.moveTo(x + scale * row.run, Y(hi));
  ctx.lineTo(
    x + scale * row.run + 42 * Math.sin(end),
    Y(hi) + 42 * Math.cos(end),
  );
  ctx.stroke();
  set(
    "stability",
    `Uphill joint mark: ${row.deviation.toFixed(1)}° from perpendicular in the profile. ${row.id === "ks15" ? "The drawing here shows a vertical joint. The joint selector tests the effect of that shape." : "Red tick shows its approximate orientation."}`,
  );
}
function update() {
  const m = design.volumes[2] * 2.3,
    mu = +$("mu").value,
    q = m * 9.81 * Math.max(0, Math.sin(theta) - mu * Math.cos(theta));
  set("len", chosen.length.toFixed(2) + " m");
  set("rise", chosen.rise.toFixed(2) + " m");
  set("mass", m.toFixed(2) + " t");
  set("restraint", q.toFixed(2) + " kN");
  set("muV", mu.toFixed(2));
  set("gapV", $("gap").value + " cm");
  set(
    "force",
    `Without other support, static equilibrium requires μ ≥ ${Math.tan(theta).toFixed(3)}. No ancient coefficient is assumed known.`,
  );
  set(
    "label",
    `${chosen.id.toUpperCase()} · ${chosen.angle.toFixed(1)}° in profile`,
  );
  set(
    "span",
    chosen.id === "ks15"
      ? "Exceptional vertical joint. Compare the two uphill joint planes."
      : "Plate-derived span. Outside dimensions and wedges are examples.",
  );
  $("gap").disabled = !$("neighbor").checked;
  const msg = obstruction()
    ? "Blocked in this test."
    : "No uphill clash in this test.";
  $("status").className = obstruction() ? "bad" : "";
  set(
    "status",
    `${msg} Vertical lift needs ${(100 * design.clearance).toFixed(1)} cm of along-bed clearance with the assumed neighbor. Normal approach needs free space above.`,
  );
  stage();
  chart();
}
function select(id) {
  pause();
  chosen = results.samples.find((r) => r.id === id);
  $("block").value = id;
  build();
  $("time").value = 8;
  fit("fit");
  update();
}
function shaft(key, id) {
  $("shaft").value = key;
  $("block").replaceChildren();
  for (const row of results.samples.filter((r) => r.key === key))
    $("block").add(
      new Option(`No. ${row.n} · ${row.length.toFixed(2)} m`, row.id),
    );
  select(id || $("block").value);
}
for (const [key, name] of Object.entries(names))
  $("shaft").add(new Option(name, key));
$("shaft").onchange = (e) => shaft(e.target.value);
$("block").onchange = (e) => select(e.target.value);
$("joint").onchange = () => {
  pause();
  build();
  update();
};
$("play").onclick = play;
for (const [i, s] of ["1 Wedge", "2 Floor", "3 Cover", "4 Cap"].entries()) {
  const b = document.createElement("button");
  b.textContent = s;
  b.onclick = () => {
    pause();
    ex = false;
    $("time").value = i * 2 + 1.99;
    stage();
  };
  $("steps").append(b);
}
$("time").oninput = () => {
  pause();
  ex = false;
  stage();
};
$("shift").oninput = chart;
for (const k of ["gap", "method", "neighbor", "mu"])
  $(k).oninput = () => {
    pause();
    update();
  };
for (const k of ["fit", "side", "end"])
  $(k).onclick = () => {
    pause();
    if (k === "end") {
      ex = false;
      $("time").value = 8;
    }
    fit(k);
    stage();
    if (k === "end")
      set(
        "action",
        "Looking through the dark opening. The wedges are hidden to show the groove and floor.",
      );
  };
$("assembled").onclick = () => {
  pause();
  ex = false;
  $("time").value = 8;
  fit("fit");
  stage();
};
$("separate").onclick = () => {
  pause();
  ex = true;
  fit("fit");
  stage();
};
$("rare").onclick = () => {
  $("joint").value = "square";
  $("method").value = "vertical";
  $("neighbor").checked = true;
  $("gap").value = 5;
  ex = false;
  shaft("ks", "ks15");
  fit("side");
  host.scrollIntoView({ block: "center" });
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.download = chosen.id + "-trial.json";
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            schema: results.schema,
            geometry: results.section,
            selected: {
              ...chosen,
              m3: design.volumes,
              events: chosen.events.map((v, i) => ({
                ...v,
                volume: design.volumes[i],
              })),
            },
            joint: $("joint").value,
            design,
            mode: $("method").value,
            gap_m: +$("gap").value / 100,
            neighbor: $("neighbor").checked,
            mu: +$("mu").value,
            shift_m: +$("shift").value / 100,
            blocked: obstruction(),
            scope:
              "Hypothetical joint-plane comparison; timing is illustrative.",
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
function guide(page) {
  pause();
  const lab = page === 3;
  $("cutArt").toggleAttribute("hidden", page !== 1);
  $("slopeArt").toggleAttribute("hidden", page !== 2);
  $("guide").hidden = lab;
  $("engineering").hidden = !lab;
  $("introText").hidden = page !== 1;
  $("slopeText").hidden = page !== 2;
  for (const [i, k] of ["explain", "wedges", "tryIt"].entries())
    $(k).setAttribute("aria-pressed", page === i + 1);
  if (lab) {
    resize();
    fit("fit");
    update();
  }
}
$("liftCap").onclick = () => {
  const lifted = $("cutArt").classList.toggle("up");
  $("liftCap").setAttribute("aria-pressed", lifted);
  set("liftCap", lifted ? "Put the cover back ↓" : "Lift the gold stone ↑");
  set(
    "lesson",
    lifted
      ? "The mason can cut this groove before placing the stone. No one needs to crawl through the shaft."
      : "The floor closes the open side. The remaining dark square is the channel.",
  );
};
$("explain").onclick = () => guide(1);
$("wedges").onclick = $("nextGuide").onclick = () => guide(2);
$("tryIt").onclick = () => guide(3);
$("enterLab").onclick = () => {
  guide(3);
  host.scrollIntoView({ block: "center" });
  play();
};
$("engineering").hidden = false;
resize();
ex = true;
shaft("kn", "kn23");
guide(["#ks15", "#lab"].includes(location.hash) ? 3 : 1);
if (location.hash === "#ks15") $("rare").click();

if (document.querySelector(".top .brand")) $("nextArena").href = "/arena";

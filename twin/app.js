import { tour } from "./guide-tour.js";
let explainMode;
import { shaftLab } from "./shaft-lab.js";
import "../web/rotation.js";
import {
  roof as ceiling,
  floor as chamberFloor,
  foot,
  levels as rows13,
  audit,
} from "./plate.js";
import { routes } from "./routes.js";
import { support, project } from "./chamber.js";
import {
  H,
  R,
  radius,
  at,
  below,
  levels,
  beams,
  profile,
  hill,
  conflicts,
  sources,
} from "./model.js";
import { schedule, rig, haul, ramp } from "./analysis.js";
import { build } from "./scene.js";
import hills from "./hill.json";
import hauls from "./haul.json";
const $ = (id) => document.getElementById(id),
  txt = (id, v) => ($(id).textContent = v),
  fmt = (x) => Math.round(x).toLocaleString("en-US");
const fields = {
  shell: "Casing",
  courses: "Course lines",
  frame: "Outline & grid",
  hill: "Native rock",
  passages: "Passages",
  chambers: "Chambers",
  granite: "Granite",
  shafts: "Shafts",
  scan: "Scan signals",
  probes: "Check points",
  site: "Site context",
  ramp: "Ramp trial",
  bridge: "Deck (test)",
};
const full = Object.keys(fields).filter(
  (k) => !["site", "probes", "ramp", "bridge"].includes(k),
);
const presets = {
  Cutaway: full,
  Shafts: ["frame", "shell", "shafts", "chambers"],
  Junction: ["passages"],
  Passages: ["chambers", "passages", "shafts", "scan"],
  Exterior: ["shell", "courses", "frame"],
  Inside: ["passages", "chambers", "granite", "shafts", "scan", "frame"],
  Geology: [...full, "probes"],
  "King’s Chamber": ["granite", "chambers"],
  Ramp: ["shell", "frame", "courses", "ramp", "granite", "chambers"],
  Plateau: ["site", "frame", "shell", "courses"],
};
let st,
  scene,
  events,
  frame = 0,
  tab = "scene",
  beamIndex = 7,
  stopAt = 0,
  stamp = 0,
  study = "hill";
const storage = "giza.twin.v1";
function make(parent, tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  $(parent).append(e);
  return e;
}
function button(parent, text, fn) {
  const el = make(parent, "button", text);
  el.onclick = fn;
  return el;
}
function option(parent, text, value) {
  $(parent).add(new Option(text, value));
}
function link(parent, id) {
  const [label, url] = sources[id],
    a = make(parent, "a", label + " ↗");
  a.href = url;
  a.target = "_blank";
  a.rel = "noreferrer";
  return a;
}
function reset() {
  stop();
  events = schedule();
  st = {
    mode: "Cutaway",
    selected: "gallery",
    p: { ...profile },
    r: { ...rig },
    axis: "none",
    offset: 0,
    opacity: 0.16,
    labels: true,
    west: true,
    exploded: true,
    step: events.length - 1,
    layers: {},
  };
  beamIndex = 7;
  preset("Cutaway");
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (scene && st) scene.travel(null, 0);
  txt("play", "▶ Play");
}
function move(i) {
  st.step = Math.max(0, Math.min(events.length - 1, i));
  sync();
}
function play(first, last) {
  stop();
  move(first);
  stopAt = last;
  txt("play", "Ⅱ Pause");
  stamp = performance.now();
  frame = requestAnimationFrame(tick);
}
function tick(t) {
  const next = events[st.step + 1];
  if (!next || st.step >= stopAt) {
    stop();
    return;
  }
  const duration =
      ((next.previewEnd - next.previewStart) * 50) / Number($("speed").value),
    fraction = Math.min(1, (t - stamp) / duration);
  if (next.group === "beam")
    scene.travel(next.beam - 1, (1 - fraction) * (st.west ? 1 : -1));
  if (fraction >= 1) {
    stamp = t;
    scene.travel(null, 0);
    move(st.step + 1);
  }
  if (st.step >= stopAt) stop();
  else frame = requestAnimationFrame(tick);
}
function panel(name) {
  tab = name;
  for (const b of $("tabs").children) {
    $(b.dataset.tab).hidden = b.dataset.tab !== name;
    b.setAttribute("aria-pressed", b.dataset.tab === name);
  }
  $("right").scrollTop = 0;
}
function aimDefault() {
  if (st.mode === "Shafts") {
    scene.aim([0, 0, 70], 251, [0, 0.01, 1]);
    return;
  }
  if (st.mode === "Junction") {
    scene.aim([-38.7, 7.28, 22.6], 12, [0.52, 0.52, 1]);
    return;
  }
  if (st.mode === "Passages") scene.aim([-39, 7, 18], 194, [0, 0.015, 1]);
  else if (st.mode === "Ramp") {
    const d = ramp(st.r.grade, st.z);
    scene.aim(
      [(d.foot - R) / 2, 0, st.z * 0.6],
      (d.foot + R) * 1.24,
      [0.3, 0.42, 1],
    );
  } else if (st.mode === "Plateau")
    scene.aim([290, -72, 15], 1860, [0.2, 1, 0.7]);
  else if (st.mode === "King’s Chamber")
    scene.aim([11, 2, 55], 46, [0.86, 0.82, 1]);
  else scene.aim([0, 0, 43], 375, [0.32, 0.19, 1]);
}
function preset(mode) {
  stop();
  st.mode = mode;
  st.xray = false;
  st.layers = Object.fromEntries(
    Object.keys(fields).map((k) => [k, presets[mode].includes(k)]),
  );
  st.opacity = mode === "Exterior" || mode === "Plateau" ? 0.95 : 0.14;
  st.axis = "none";
  st.offset = 0;
  st.labels = true;
  st.step = events.length - 1;
  if (mode === "Ramp") {
    st.step = events.findIndex((e) => e.group === "bearing");
    st.opacity = 0.64;
  }
  st.selected = {
    Ramp: "ramp",
    Cutaway: "gallery",
    Shafts: "qs",
    Junction: "junction",
    Passages: "horizontal",
    Exterior: "courses",
    Inside: "king",
    Geology: "hill",
    "King’s Chamber": "beam" + (beamIndex + 1),
    Plateau: "quarry",
  }[mode];
  panel(
    ["King’s Chamber", "Ramp"].includes(mode)
      ? "rig"
      : mode === "Geology"
        ? "hill"
        : "scene",
  );
  sync();
  aimDefault();
}
function select(k, fly = false) {
  stop();
  st.selected = k;
  let f = scene.features[k];
  st.layers[f.group] = true;
  if (k.startsWith("beam")) {
    beamIndex = Number(k.slice(4)) - 1;
    panel("rig");
  }
  if (fly) {
    st.axis = "none";
    st.step = events.length - 1;
    if (st.opacity > 0.3) st.opacity = 0.13;
    scene.aim(f.point, f.span, [0.46, 0.35, 1]);
  }
  sync();
  if (!fly && tab === "scene"&&!document.body.classList.contains("guided"))
    $("evidence").scrollIntoView({ block: "nearest" });
}
function metric(title, value) {
  const el = make("metrics", "div", "");
  for (const [tag, t] of [
    ["small", title],
    ["strong", value],
  ]) {
    const v = document.createElement(tag);
    v.textContent = t;
    el.append(v);
  }
}
const sliders = [];
function slider(parent, key, label, min, max, step, unit) {
  const id = parent + key,
    lab = make(parent + "Inputs", "label", label),
    val = document.createElement("output");
  lab.htmlFor = id;
  lab.append(val);
  const input = make(parent + "Inputs", "input", "");
  Object.assign(input, { id, type: "range", min, max, step });
  input.oninput = () => {
    st[parent === "h" ? "p" : "r"][key] = input.valueAsNumber;
    sync();
  };
  sliders.push(() => {
    const v = st[parent === "h" ? "p" : "r"][key];
    input.value = v;
    val.textContent = v + unit;
  });
}
function inspector() {
  const f = scene.features[st.selected],
    el = $("evidence");
  el.replaceChildren();
  make(
    "evidence",
    "small",
    f.kind.toUpperCase() +
      " · " +
      f.point.map((x) => x.toFixed(1)).join(" / ") +
      " m",
  );
  make("evidence", "p", f.notes);
  link("evidence", f.ref);
  make(
    "evidence",
    "p",
    "S / E / height · display anchor, not positional accuracy.",
  ).className = "concise";
}
let pixels,
  prevProjection = "";
function film() {
  const show = st.mode === "King’s Chamber" && st.xray;
  $("film").hidden = !show;
  $("filmControls").hidden = !show;
  $("xray").setAttribute("aria-pressed", !!show);
  if (!show) return;
  const deg = +$("direction").value;
  txt("directionV", deg + "°");
  const key = [
    deg,
    st.z,
    st.seated,
    st.r.density,
    st.r.depth,
    st.r.length,
  ].join("|");
  if (key !== prevProjection) {
    pixels = project($("image"), st.r, st.seated, st.z, deg);
    prevProjection = key;
    txt("reading", "Move across the image for column density");
  }
}
function sync() {
  $("shaftInfo").hidden = st.mode !== "Shafts";
  $("junctionInfo").hidden = st.mode !== "Junction";
  $("tryBridge").checked = st.layers.bridge;
  $("routes").hidden = st.mode !== "Passages";
  for (const b of $("routeKeys").children)
    b.setAttribute("aria-pressed", b.dataset.key === st.selected);
  const event = events[st.step],
    g = hill(st.p),
    flags = conflicts(st.p);
  st.z = event.z;
  st.seated = events
    .slice(0, st.step + 1)
    .filter((e) => e.group === "beam")
    .map((e) => e.id);
  for (const b of $("presets").children)
    b.setAttribute("aria-pressed", b.textContent === st.mode);
  for (const k in fields) $("l" + k).checked = st.layers[k];
  $("labelsToggle").checked = st.labels;
  $("feature").value = st.selected;
  $("axis").value = st.axis;
  $("offset").disabled = st.axis === "none";
  $("offset").min = st.axis === "height" ? -32 : -115;
  $("offset").max = st.axis === "height" ? 147 : 115;
  $("offset").value = st.offset;
  txt("distance", st.axis === "none" ? "Off" : st.offset + " m");
  $("alpha").value = Math.round(st.opacity * 100);
  txt("alphaV", $("alpha").value + "%");
  $("explode").setAttribute("aria-pressed", st.exploded);
  txt(
    "clock",
    st.mode === "King’s Chamber"
      ? "Staging motion only · no delivery machinery modeled. Stack lift is a viewing aid."
      : "Illustrative event order · not elapsed years. Last step fills the unknown summit.",
  );
  $("order").value = st.west ? "west" : "east";
  $("time").value = st.step;
  txt("phase", `STEP ${st.step} / ${events.length - 1}`);
  txt("step", `${event.title} · ${event.z.toFixed(2)} m`);
  txt(
    "title",
    st.mode.toUpperCase() +
      " / " +
      (st.mode === "Plateau"
        ? "CONTEXT ONLY"
        : st.axis === "none"
          ? "3D MODEL"
          : "SECTION"),
  );
  $("jump").value = String(st.step);
  if ($("jump").selectedIndex < 0) $("jump").selectedIndex = 0;
  for (const update of sliders) update();
  $("flags").replaceChildren();
  make(
    "flags",
    "p",
    g.fits
      ? `${fmt(g.volume)} m³ · ${flags.filter((x) => x.conflict).length} proxy mismatches`
      : "Outside envelope · volume withheld",
  ).className = g.fits ? "pill" : "red";
  flags.forEach((c, i) => {
    const b = button("flags", `${c.conflict ? "×" : "✓"} ${c.name}`, () => {
      st.layers.probes = true;
      select("probe" + i, true);
    });
    b.className = c.conflict ? "red" : "good";
    b.style = "margin:2px;font-size:12px;padding:4px";
  });
  const a = haul(st.r, beamIndex);
  $("load").replaceChildren();
  const outer = beamIndex === 0 || beamIndex === 8;
  make(
    "load",
    "p",
    `Beam ${beamIndex + 1} · ${beams[beamIndex].mean.toFixed(3)} m exposed mean · ${a.bearing.toFixed(2)} m bearing per side`,
  ).className = "concise";
  make("load", "strong", `${a.mass.toFixed(1)} t${outer ? "*" : ""}`);
  make(
    "load",
    "p",
    `${outer ? "*Partial width only. " : ""}${(a.force / 1000).toFixed(1)} kN · ${a.crew} ideal pullers · ${a.run.toFixed(0)} m run · ${a.work.toFixed(1)} MJ. Straight haul to 48.84 m; no start-up or handling.`,
  );
  [...$("beamButtons").children].forEach((b, i) =>
    b.setAttribute("aria-pressed", beamIndex === i),
  );
  $("metrics").replaceChildren();
  const gross = below(event.z),
    native = g.volumeTo(event.z);
  if (st.mode === "Ramp") {
    const d = ramp(st.r.grade, st.z);
    metric("RAMP RISE", st.z.toFixed(2) + " m");
    metric("HORIZONTAL RUN", d.run.toFixed(1) + " m");
    metric(
      "RETAINED FILL",
      2 * radius(st.z) < 12 ? "No landing" : fmt(d.fill) + " m³",
    );
    metric("ROAD WIDTH", "12 m");
    make(
      "load",
      "p",
      2 * radius(st.z) < 12
        ? "No 12 m landing at this height. A different method is required."
        : `Current road: ${fmt(d.fill)} m³ at ${st.z.toFixed(2)} m. Beam numbers above are always at roof level. No retaining wall or side slopes counted.`,
    ).className = "concise";
  } else if (st.mode === "King’s Chamber") {
    metric("SEATED IN SEQUENCE", st.seated.length + " / 9");
    metric("BEAM + SLEDGE", (a.mass + st.r.sledge).toFixed(1) + " t");
    metric("PULL AT STEADY SPEED", (a.force / 1000).toFixed(1) + " kN");
    metric("IDEAL PULLERS", a.crew);
  } else {
    metric("GROSS TO STAGE", fmt(gross) + " m³");
    metric("ROCK BELOW STAGE", g.fits ? fmt(native) + " m³" : "Invalid fit");
    metric(
      "MASONRY BEFORE VOIDS",
      g.fits ? fmt(Math.max(0, gross - native)) + " m³" : "—",
    );
    metric("SIDE AT STAGE", (2 * radius(event.z)).toFixed(1) + " m");
  }
  const r = support(st.r, beamIndex);
  make(
    "load",
    "p",
    st.seated.includes(beams[beamIndex].id)
      ? `Self-weight only · N / S reactions ${r.rN.toFixed(1)} / ${r.rS.toFixed(1)} kN. Mean contact pressures ${r.kPaN.toFixed(1)} / ${r.kPaS.toFixed(1)} kPa. Two ideal support patches, no upper load.`
      : "Selected beam is not seated.",
  ).className = "pill";
  inspector();
  explainMode?.();
  scene.update(st);
  film();
}
function studyView(mode) {
  study = mode;
  $("results").replaceChildren();
  if (mode === "hill") {
    txt("resultTitle", "How restrictive are six proxy points?");
    const c = hills.counts;
    txt(
      "report",
      `${fmt(c.total)} square hill scenarios · ${fmt(c.valid)} fit the envelope · ${c.flags0} matched all six approximate probes. This is a grid artifact, not a recovered hill. Moving just the three exposure proxies inward by 0.5, 1 and 2 m changes the match count to ${c["inward0.5"]}, ${c.inward1} and ${c.inward2}. Try the fewest mismatches at each height:`,
    );
    for (const h of [6.5, 12.5, 14.5, 20, 30, 40]) {
      const v = hills.records.find((x) => x.height === h);
      button("results", `${h} m · ${v.flags.length} flags`, () => {
        st.p = Object.fromEntries(Object.keys(profile).map((k) => [k, v[k]]));
        preset("Geology");
      });
    }
  } else {
    txt("resultTitle", "How sensitive is the haul to ramp grade?");
    txt(
      "report",
      `${fmt(hauls.counts.total)} combinations of beam, length, thickness, density, friction, grade and effort. Compare beam 8 at fixed 8 × 1.5 m assumed length and depth. These are force equivalents, not historical crews. Choose a result to load it.`,
    );
    for (const v of hauls.records.filter((x) => x.beam === 8))
      button("results", `${v.grade}% · ${v.crew} pullers`, () => {
        st.r = { ...rig, grade: v.grade };
        beamIndex = 7;
        preset("King’s Chamber");
      });
  }
}
try {
  scene = build((k) => select(k));
} catch (e) {
  txt("msg", "3D unavailable. Enable WebGL 2 or open the Interior page.");
  throw e;
}
for (const name in presets) button("presets", name, () => preset(name));
for (const [k, name] of [
  ...Object.entries(fields),
  ["labelsToggle", "Labels"],
]) {
  const l = make("layerList", "label", name),
    i = document.createElement("input");
  i.type = "checkbox";
  i.id = k === "labelsToggle" ? k : "l" + k;
  l.prepend(i);
  i.onchange = () => {
    if (k === "labelsToggle") st.labels = i.checked;
    else st.layers[k] = i.checked;
    sync();
  };
}
for (const [k, v] of Object.entries(scene.features))
  option("feature", v.title, k);
for (const id in sources) {
  link("refs", id);
  $("refs").append(" · ");
}
for (const [id, label, min, max, step, unit] of [
  ["height", "Height", 0, 40, 0.5, " m"],
  ["width", "Foot / base", 10, 100, 1, "%"],
  ["ratio", "Summit / foot", 0, 100, 1, "%"],
  ["south", "Offset south", -30, 30, 1, " m"],
  ["east", "Offset east", -30, 30, 1, " m"],
])
  slider("h", id, label, min, max, step, unit);
for (const values of [
  ["length", "Full length", 6, 9, 0.1, " m"],
  ["depth", "Mean depth", 0.8, 2.4, 0.05, " m"],
  ["density", "Granite density", 2.5, 2.9, 0.01, " t/m³"],
  ["sledge", "Sledge mass", 0, 5, 0.1, " t"],
  ["grade", "Grade", 2, 25, 1, "%"],
  ["mu", "Friction μ", 0.05, 0.6, 0.01, ""],
  ["effort", "Per puller", 100, 350, 10, " N"],
])
  slider("r", ...values);
for (let i = 0; i < 9; i++)
  button("beamButtons", i + 1, () => select("beam" + (i + 1)));
for (const b of $("tabs").children)
  b.onclick = () => {
    if (b.dataset.tab === "rig") preset("King’s Chamber");
    else if (b.dataset.tab === "hill") preset("Geology");
    else panel("scene");
  };
$("focus").onclick = () => select(st.selected, true);
$("feature").onchange = (e) => select(e.target.value);
$("all").onclick = () => preset("Cutaway");
$("axis").onchange = (e) => {
  st.axis = e.target.value;
  st.offset = st.axis === "height" ? ceiling : 0;
  if (st.axis === "east") scene.aim([0, 0, 48], 315, [0, 0.05, 1]);
  if (st.axis === "south") scene.aim([0, 0, 48], 315, [1, 0.05, 0]);
  sync();
};
$("offset").oninput = (e) => {
  st.offset = e.target.valueAsNumber;
  sync();
};
$("alpha").oninput = (e) => {
  st.opacity = e.target.valueAsNumber / 100;
  sync();
};
$("clear").onclick = () => {
  st.p.height = 0;
  sync();
};
$("taller").onclick = () => {
  st.p = { ...profile, height: 20, width: 88, ratio: 48 };
  sync();
};
$("side").onclick = () => scene.aim([0, 0, 52], 310, [0, 0, 1]);
$("plan").onclick = () => scene.aim([0, 0, 0], 346, [0, 1, 0.0001]);
$("fit").onclick = aimDefault;
for (const k of ["minus", "plus"])
  $(k).onclick = () => {
    scene.cam.zoom = Math.min(
      100,
      Math.max(0.1, scene.cam.zoom * (k === "plus" ? 1.3 : 1 / 1.3)),
    );
    scene.cam.updateProjectionMatrix();
    scene.paint();
  };
$("xray").onclick = () => {
  if (st.mode !== "King’s Chamber") preset("King’s Chamber");
  st.xray = !st.xray;
  film();
};
$("direction").oninput = film;
$("image").onpointermove = (e) => {
  const el = $("image"),
    x = Math.floor((e.offsetX * el.width) / el.clientWidth),
    y = Math.floor((e.offsetY * el.height) / el.clientHeight);
  if (pixels && x >= 0 && x < el.width && y >= 0 && y < el.height)
    txt(
      "reading",
      `${pixels[y * el.width + x].toFixed(2)} t/m² · elevation ${(41.65 + (el.height - y - 0.5) / 41).toFixed(2)} m`,
    );
};
$("road").onclick = () => preset("Ramp");
$("explode").onclick = () => {
  st.exploded = !st.exploded;
  sync();
};
$("order").onchange = (e) => {
  stop();
  st.west = e.target.value === "west";
  events = schedule(st.west);
  sync();
};
$("seat").onclick = () => {
  if (st.mode !== "King’s Chamber") preset("King’s Chamber");
  scene.aim([11, 2, 47], 31, [1, 0.9, 0.55]);
  const i = events.findIndex((e) => e.group === "bearing");
  play(i, i + 9);
};
$("time").max = schedule().length - 1;
$("time").oninput = (e) => {
  stop();
  move(e.target.valueAsNumber);
};
option("jump", "Jump to…", "");
for (const [title, z] of [
  ["Foundation", 0],
  ["Entrance", 16.97],
  ["Queen’s Chamber", 21.2],
  ["King’s floor", 43],
  ["Roof seats", ceiling],
  ["Upper spaces", 62],
  ["NE 203", levels.at(-1)],
  ["Summit", H],
])
  option(
    "jump",
    title,
    schedule().findIndex((e) => e.z >= z),
  );
$("jump").onchange = (e) => {
  if (e.target.value !== "") {
    stop();
    move(+e.target.value);
  }
};
for (const id of ["back", "next"])
  $(id).onclick = () => {
    stop();
    move(st.step + (id === "back" ? -1 : 1));
  };
$("play").onclick = () => {
  if (frame) {
    stop();
    return;
  }
  if (
    (st.step === events.length - 1 ||
      events[st.step].id === (st.west ? "beam1" : "beam9")) &&
    st.mode === "King’s Chamber"
  )
    $("seat").click();
  else play(st.step === events.length - 1 ? 0 : st.step, events.length - 1);
};
$("studyHill").onclick = () => studyView("hill");
$("studyBeam").onclick = () => studyView("haul");
for (const [k, title] of Object.entries(routes)) {
  const b = button("routeKeys", title, () => {
    select(k, true);
    $("right").scrollTop = 0;
  });
  b.dataset.key = k;
}
$("network").onclick = () => preset("Passages");
$("toNetwork").onclick = () => preset("Passages");
$("reset").onclick = reset;
function data() {
  return {
    version: 1,
    coordinates: "metres [south,east,above pavement]",
    previewFps: 20,
    status: "illustrative order, no historic timing",
    st,
    beamIndex,
    pose: scene.pose(),
    tab,
    events,
    features: scene.features,
    levels,
    chamberSurvey: { audit, foot, floor: chamberFloor, rows13 },
    beams,
    sources,
    checks: conflicts(st.p),
    hillFits: hill(st.p).fits,
    road: ramp(st.r.grade, st.z),
    haul: haul(st.r, beamIndex),
  };
}
$("save").onclick = () => {
  try {
    localStorage.setItem(storage, JSON.stringify(data()));
    txt("msg", "View saved in this browser");
  } catch {
    txt("msg", "Storage unavailable · export JSON instead");
  }
};
$("restore").onclick = () => {
  try {
    const d = JSON.parse(localStorage.getItem(storage));
    if (d?.version !== 1) throw Error();
    stop();
    st = d.st;
    beamIndex = d.beamIndex;
    events = schedule(st.west);
    panel(d.tab);
    sync();
    scene.restore(d.pose);
    txt("msg", "Saved view restored");
  } catch {
    txt("msg", "No compatible view found");
  }
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data(), null, 2)], { type: "application/json" }),
  );
  a.download = "Khufu-twin-v1.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
reset();
studyView("hill");
if (["#beams", "#density"].includes(location.hash)) {
  preset("King’s Chamber");
  studyView("haul");
}
if (location.hash === "#ramp") preset("Ramp");
if (location.hash === "#site") preset("Plateau");

if (location.hash === "#density") $("xray").click();

if (location.hash === "#passages") preset("Passages");

function surveyPage() {
  const canvas = $("surveyChart"),
    c = canvas.getContext("2d");
  const gain = +$("gain").value;
  txt("gainV", gain + "×");
  c.clearRect(0, 0, 1100, 365);
  let left = 35;
  c.font = "17px system-ui";
  c.textAlign = "center";
  for (const w of audit) {
    const span = w.nominal * 0.0254 * 30;
    c.fillStyle = "#b4d6cd";
    c.fillText(
      w.side + " · " + (w.nominal * 0.0254).toFixed(3) + " m",
      left + span / 2,
      28,
    );
    const x = (e) => left + span - e * 0.0254 * 30;
    const y = (h) => 287 - (h - chamberFloor) * 30;
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? "#90674b" : "#ac7d56";
      c.fillRect(
        left,
        y(rows13[i + 1]),
        span,
        y(rows13[i]) - y(rows13[i + 1]) - 1,
      );
    }
    c.fillStyle = "#17282a";
    for (const j of w.side === "N"
      ? [62.1, 248.8]
      : w.side === "S"
        ? [189.2]
        : [])
      c.fillRect(
        w.side === "S" ? left + j * 0.0254 * 30 : x(j),
        y(ceiling),
        2,
        y(rows13[4]) - y(ceiling),
      );
    c.fillStyle = "#ffe4b6";
    c.fillRect(left, y(chamberFloor), span, 2);
    c.strokeStyle = "#95ffdf";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(left, y(ceiling + (w.deviation[0] * gain) / 1000));
    c.lineTo(left + span, y(ceiling + (w.deviation[1] * gain) / 1000));
    c.stroke();
    c.fillStyle = "#c6e8e0";
    c.fillText(`${w.start} → ${w.end}`, left + span / 2, 318);
    c.fillText(
      `${w.rise > 0 ? "+" : ""}${w.rise.toFixed(1)} mm`,
      left + span / 2,
      343,
    );
    left += span + 23;
  }
}
$("gain").oninput = surveyPage;
surveyPage();
$("plateOpen").onclick = () => {
  $("platePanel").open = true;
  $("platePanel").scrollIntoView({ block: "start" });
};
if (location.hash === "#plate") {
  preset("King’s Chamber");
  $("presets").parentElement.before($("platePanel"));
  $("platePanel").open = true;
}

$("tryBridge").onchange = (e) => {
  st.layers.bridge = e.target.checked;
  st.selected = e.target.checked ? "bridge" : "junction";
  sync();
};
if (location.hash === "#junction") preset("Junction");

if (location.hash === "#shafts") preset("Shafts");

shaftLab();
$("inspectBlocks").onclick = () =>
  $("shaftStudy").scrollIntoView({ block: "start" });
if (location.hash === "#blocks") {
  preset("Shafts");
  $("presets").parentElement.before($("shaftStudy"));
}

const makeGuide = () =>
  tour({
    preset,
    move,
    stop,
    uiState: () => st,
    stages: () => events,
    beam: (i, g) => {
      beamIndex = i - 1;
      if (!g) return;
      st.r = { ...rig, grade: g };
      sync();
      aimDefault();
      return { ...haul(st.r, beamIndex), ...ramp(g, st.z) };
    },
  });
explainMode = makeGuide();
explainMode();

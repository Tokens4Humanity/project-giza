import { channels } from "./shafts.js";
import { floor as chamberFloor, roof as ceiling } from "./plate.js";
import { horizontal, roofed, openFloor, splitS, incline } from "./routes.js";
import { walls as wallParts, stones, passage, edge, west } from "./chamber.js";
import * as T from "three";
import { ramp } from "./analysis.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { H, R, radius, levels, at, beams, hill, conflicts } from "./model.js";
const V = (s, e, h) => new T.Vector3(s, h, -e),
  toP = (v) => [v.x, -v.z, v.y];
const $ = (id) => document.getElementById(id);
const evidence = {
  survey: "#9ee9cd",
  scan: "#76c9ff",
  reconstruction: "#f4c882",
  hypothesis: "#caa4ff",
  mismatch: "#ff8872",
};
export function build(onSelect) {
  const host = $("viewport"),
    scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 6000),
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.localClippingEnabled = true;
  host.prepend(renderer.domElement);
  const controls = new OrbitControls(cam, renderer.domElement);
  // Positive native orbit deltas rotate a point on the near face with the user's drag.
  controls.addEventListener("start", () => {
    controls.rotateSpeed =
      (window.gizaDrag.rate(renderer.domElement) *
        renderer.domElement.clientHeight) /
      (2 * Math.PI);
  });
  controls.enableDamping = false;
  controls.minZoom = 0.1;
  controls.maxZoom = 100;
  controls.maxPolarAngle = Math.PI * 0.64;
  controls.zoomToCursor = true;
  controls.screenSpacePanning = true;
  scene.add(new T.HemisphereLight(0xfff6e8, 0x93a5bb, 1.62));
  const light = new T.DirectionalLight(0xffe1b0, 2.15);
  light.position.set(-120, 220, 80);
  scene.add(light);
  const features = {},
    meshes = [],
    labels = {},
    planes = [new T.Plane(), new T.Plane()];
  let state,
    active = "gallery",
    baseSpan = 320;
  function feature(
    key,
    group,
    title,
    point,
    kind,
    ref,
    notes,
    tag = false,
    span = 50,
  ) {
    features[key] = { key, group, title, point, kind, ref, notes, span };
    if (tag) {
      const el = document.createElement("span");
      el.className = "mark";
      el.style.setProperty("--color", evidence[kind]);
      el.textContent = title;
      $("labels").append(el);
      labels[key] = el;
    }
  }
  function add(key, geometry, color, opacity = 1, wire = false, basic = false) {
    const Material = wire
      ? T.LineBasicMaterial
      : basic
        ? T.MeshBasicMaterial
        : T.MeshStandardMaterial;
    const mat = new Material({
      color,
      side: T.DoubleSide,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });
    mat.forceSinglePass = true;
    const obj = wire
      ? new T.LineSegments(geometry, mat)
      : new T.Mesh(geometry, mat);
    obj.userData = { key, opacity };
    scene.add(obj);
    meshes.push(obj);
    return obj;
  }
  function box(id, p, size, color, opacity = 1, basic = false) {
    let o = add(
      id,
      new T.BoxGeometry(size[0], size[2], size[1]),
      color,
      opacity,
      false,
      basic,
    );
    o.position.copy(V(...p));
    return o;
  }
  function pipe(id, points, width, color, alpha = 1) {
    features[id].path = points;
    for (let i = 1; i < points.length; i++) {
      const p = V(...points[i - 1]),
        q = V(...points[i]),
        d = q.clone().sub(p);
      const length = d.length();
      if (!Number.isFinite(length) || length <= 0)
        throw Error(`Invalid segment ${id}`);
      let o = add(
        id,
        new T.CylinderGeometry(width / 2, width / 2, length + 0.02, 12),
        color,
        alpha,
        false,
        true,
      );
      o.position.copy(p).lerp(q, 0.5);
      o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    }
  }
  function facets(ps, faces) {
    const g = new T.BufferGeometry(),
      arr = [];
    for (const face of faces)
      for (let n = 1; n < face.length - 1; n++)
        for (const j of [face[0], face[n], face[n + 1]])
          arr.push(...V(...ps[j]).toArray());
    g.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    return g;
  }
  const walls = [
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
    [0, 3, 2, 1],
    [4, 5, 6, 7],
  ];
  function ring(s, e, h, r) {
    return [
      [s - r, e - r, h],
      [s + r, e - r, h],
      [s + r, e + r, h],
      [s - r, e + r, h],
    ];
  }
  const frustum = (s, e, z, h, l, u) =>
    facets([...ring(s, e, z, l), ...ring(s, e, h, u)], walls);
  function lines(id, pairs, color, opacity) {
    return add(
      id,
      new T.BufferGeometry().setFromPoints(pairs.map((p) => V(...p))),
      color,
      opacity,
      true,
    );
  }
  function outline(id, s, e, z, h, l, u, color, opacity) {
    const a = ring(s, e, z, l),
      b = ring(s, e, h, u);
    lines(
      id,
      a.flatMap((p, i) => [p, a[(i + 1) % 4], p, b[i], b[i], b[(i + 1) % 4]]),
      color,
      opacity,
    );
  }
  function prism(id, path, e1, e2, color, opacity = 1) {
    const n = path.length;
    return add(
      id,
      facets(
        [e1, e2].flatMap((e) => path.map(([s, h]) => [s, e, h])),
        [
          path.map((_, i) => i),
          path.map((_, i) => 2 * n - 1 - i),
          ...path.map((_, i) => [i, (i + 1) % n, n + ((i + 1) % n), i + n]),
        ],
      ),
      color,
      opacity,
    );
  }
  const ivory = 0xffdf9f,
    teal = 0x65dbc6,
    blue = 0x58c5ff;
  feature(
    "envelope",
    "shell",
    "Original envelope",
    [0, 0, 146.6],
    "reconstruction",
    "base",
    "Ideal square, 230.3 m × 146.6 m high. This is a geometric reference for the original face, not a scan of surviving stone.",
    false,
    328,
  );
  const skin = add("envelope", frustum(0, 0, 0, H, R, 0), 0xf5ce8a, 0.13);
  skin.renderOrder = 3;
  feature(
    "courses",
    "courses",
    "NE course levels",
    [-49, -49, 82],
    "survey",
    "courses",
    "203 provisionally transcribed levels in inches × 0.0254. Heights extrapolated around each face; neither individual blocks nor the lost summit are surveyed here.",
    false,
    325,
  );
  const stripes = [];
  for (const h of levels.slice(1)) {
    const arr = ring(0, 0, h, radius(h));
    arr.forEach((p, i) => stripes.push(p, arr[(i + 1) % 4]));
  }
  const bands = lines("courses", stripes, 0xe7c186, 0.18);
  bands.renderOrder = 4;
  feature(
    "frame",
    "frame",
    "Pavement datum",
    [0, 0, 0],
    "reconstruction",
    "base",
    "Center of the ideal footprint. All structural heights are measured from this plane.",
    false,
    330,
  );
  outline("frame", 0, 0, 0, H, R, 0, 0xffdea4, 0.72);
  const grid = new T.GridHelper(360, 36, 0x67948f, 0x466367);
  grid.position.y = -0.22;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  grid.material.depthWrite = false;
  scene.add(grid);
  feature(
    "hill",
    "hill",
    "Native rock model",
    [0, 0, 10],
    "hypothesis",
    "rock",
    "Movable square frustum, not measured geology. The reported exposures do not establish a hidden surface. Use Geology to change it.",
    true,
    260,
  );
  const rock = add("hill", frustum(0, 0, 0, 1, 1, 0.5), 0x49a696, 0.45);
  rock.renderOrder = 1;
  const ghost = add(
    "hill",
    new T.EdgesGeometry(rock.geometry),
    0x9cf3d9,
    0.85,
    true,
  );
  let sig = "";
  const door = [-101.85, 7.29, 16.97],
    fork = [-76.6, 7.28, 4.57],
    low = [-7.77, 7.27, -30],
    base = [horizontal[0][0], 287 * 0.0254, horizontal[0][1]];
  feature(
    "entrance",
    "passages",
    "North entrance",
    door,
    "survey",
    "survey",
    "Original floor +16.97 m. The modern visitor route is different. Position from §64.",
    true,
    46,
  );
  box("entrance", door, [1.6, 1.6, 1.6], ivory);
  feature(
    "descent",
    "passages",
    "Descending passage",
    [-52, 7.27, -8],
    "survey",
    "survey",
    "Upper masonry transitions to rock. The −30 m endpoint is not the contact. Color changes at pavement for orientation only. §§35–37.",
    true,
    145,
  );
  const mid = [-67.86, 7.28, 0];
  pipe("descent", [door, fork, mid], 1.18, ivory);
  feature(
    "lower",
    "passages",
    "Lower horizontal",
    [-3.38, 7.27, -29.45],
    "survey",
    "survey",
    "§37 and §64: from the foot of the descent to the subterranean chamber, about 8.8 m. Clearance simplified.",
    true,
    22,
  );
  pipe("descent", [mid, low], 1.18, teal);
  prism(
    "lower",
    [
      [-7.77, -30],
      [1.02, -29.92],
      [1.02, -29.02],
      [-7.77, -29.1],
    ],
    6.87,
    7.67,
    teal,
  );
  features.descent.path = [door, fork, mid, low];
  feature(
    "sub",
    "chambers",
    "Subterranean chamber",
    [5.16, 0.66, -28.8],
    "survey",
    "survey",
    "Carved below the plateau; irregular interior and floor pit simplified. Southern blind passage shown separately. §§37,64.",
    true,
    45,
  );
  box("sub", [5.16, 0.66, -28.9], [8.3, 13.95, 4.6], teal);
  feature(
    "blind",
    "passages",
    "Blind south passage",
    [17.5, 7.14, -30.8],
    "survey",
    "survey",
    "§§37 and 64. Blind extension about 16.4 m long. Approximate section.",
    true,
    27,
  );
  pipe(
    "blind",
    [
      [9.3, 7.24, -30.96],
      [25.7, 7.04, -30.81],
    ],
    0.96,
    teal,
  );
  feature(
    "ascent",
    "passages",
    "Ascending passage",
    [-59, 7.28, 13],
    "survey",
    "survey",
    "From the descending route to the gallery junction. Granite plugs are not an open transport route. §§38–39.",
    true,
    58,
  );
  pipe("ascent", [fork, base], 1.16, ivory);
  feature(
    "horizontal",
    "passages",
    "Horizontal passage",
    [-20, 7.28, 21.6],
    "survey",
    "survey",
    "§40. Run ≈38.73 m. Floor drops ≈0.50 m at station 33.20 m. Axis held at 287 inches east, assumed 1 m width. First 5.07 m open to gallery (Maragioglio & Rinaldi, pl. 6); roof interpolated after junction.",
    true,
    60,
  );
  features.horizontal.floorRoof = roofed;
  features.horizontal.openFloor = openFloor;
  feature(
    "junction",
    "passages",
    "Open junction",
    [base[0] + 2.5, base[1], 22.25],
    "reconstruction",
    "plate6",
    "First 5.07 m open into the gallery. Teal shows the open route; the sloped margins are schematic. Plate 6 and Petrie §40 use slightly different references.",
    false,
    13,
  );
  feature(
    "bridge",
    "bridge",
    "Timber deck · hypothesis",
    [base[0] + 2.5, base[1], 22.9],
    "hypothesis",
    "part4",
    "Five pairs of recesses are described. A removable deck is the authors’ interpretation, not surviving wood. Support spacing, sizes and the seating detail are illustrative. Not a tested load path.",
    false,
    14,
  );
  const both = (id, lo, hi, bottom, top, l, r, col) =>
    prism(
      id,
      [
        [lo, bottom(lo)],
        [hi, bottom(hi)],
        [hi, top(hi)],
        [lo, top(lo)],
      ],
      l,
      r,
      col,
    );
  const e = base[1],
    start = base[0];
  for (let n = 1; n < openFloor.length; n++) {
    const [a, h] = openFloor[n - 1],
      [b, j] = openFloor[n];
    const z = (s) => h + ((j - h) * (s - a)) / (b - a);
    both("junction", a, b, (s) => z(s) - 0.12, z, e - 0.5, e + 0.5, teal);
    for (const offset of [-1.01, 0.5]) {
      const flank = both(
        "junction",
        a,
        b,
        (s) => z(s) - 0.12,
        incline,
        e + offset,
        e + offset + 0.51,
        0xc99c66,
      );
      flank.material.transparent = true;
      flank.material.opacity = 0.56;
      flank.material.depthWrite = false;
    }
  }
  const ledges = [];
  ledges.push(
    both(
      "junction",
      start - 6,
      start,
      (s) => incline(s) - 0.12,
      incline,
      e - 0.5,
      e + 0.5,
      0xedd3a0,
    ),
  );
  ledges.push(
    both(
      "junction",
      splitS,
      splitS + 6,
      (s) => incline(s) - 0.2,
      incline,
      e - 1.01,
      e + 1.01,
      0xc99c66,
    ),
  );
  for (let n = 0; n < 5; n++) {
    const x = start + 0.92 + n * 0.89;
    both(
      "bridge",
      x - 0.065,
      x + 0.065,
      (s) => incline(s) - 0.22,
      (s) => incline(s) - 0.09,
      e - 0.66,
      e + 0.66,
      0x965121,
    );
  }
  for (let n = 0; n < 4; n++)
    both(
      "bridge",
      start,
      splitS,
      (s) => incline(s) - 0.09,
      incline,
      e - 0.5 + n * 0.25,
      e - 0.26 + n * 0.25,
      n % 2 ? 0xd59151 : 0xae693a,
    );
  for (let i = 1; i < roofed.length; i++) {
    const [s, z, t] = roofed[i - 1],
      [a, b, c] = roofed[i];
    if (s === a) continue;
    ledges.push(
      both(
        "junction",
        s,
        a,
        (q) => (q === s ? z : b) - 0.12,
        (q) => (q === s ? z : b),
        e - 0.5,
        e + 0.5,
        teal,
      ),
    );
    ledges.push(
      both(
        "junction",
        s,
        a,
        (q) => (q === s ? t : c),
        (q) => (q === s ? t : c) + 0.15,
        e - 0.5,
        e + 0.5,
        0x79eee5,
      ),
    );
    prism(
      "horizontal",
      [
        [s, z],
        [a, b],
        [a, c],
        [s, t],
      ],
      base[1] - 0.5,
      base[1] + 0.5,
      0x79eee5,
    );
  }
  feature(
    "queen",
    "chambers",
    "Queen’s Chamber",
    [0, 4.8, 23],
    "survey",
    "survey",
    "NE reference +21.19 m. Gabled roof and rough floor shown schematically. §§41–44,64.",
    true,
    29,
  );
  prism(
    "queen",
    [
      [horizontal.at(-1)[0], horizontal.at(-1)[1]],
      [2.59, 21.2],
      [2.59, 25.8],
      [0, 27.4],
      [horizontal.at(-1)[0], 25.8],
    ],
    1.83,
    7.82,
    ivory,
  );
  feature(
    "gallery",
    "passages",
    "Grand Gallery",
    [-20, 7.26, 36],
    "survey",
    "survey",
    "A tall corbelled route. Floor rises from about 21.66 to 43 m. Corbels and the Great Step are simplified. §§45–46,64.",
    true,
    72,
  );
  const galleryMesh = prism(
    "gallery",
    [
      [base[0], base[2]],
      [1.57, 42.9],
      [1.57, 51.45],
      [base[0], 30.2],
    ],
    6.25,
    8.27,
    ivory,
  );
  feature(
    "ante",
    "chambers",
    "Antechamber",
    [4.36, 7.23, 44.8],
    "survey",
    "survey",
    "Passage and blocking chamber between the gallery and King’s Chamber. §§47–50.",
    false,
    18,
  );
  const volumeMesh = ({ poly, z0, z1 }) =>
    facets(
      [z0, z1].flatMap((z) => poly.map(([s, e]) => [s, e, z])),
      walls,
    );
  box(
    "ante",
    [(1.57 + 2.89) / 2, 7.23, 43.52],
    [2.89 - 1.57, 1.02, 1.04],
    ivory,
  );
  box("ante", [4.365, 7.23, 44.85], [2.95, 1.68, 3.75], ivory);
  add("ante", volumeMesh(passage), ivory, 0.23);
  feature(
    "king",
    "chambers",
    "King’s Chamber",
    [11, 2.51, 45.9],
    "survey",
    "survey",
    "Clear space about 10.47 × 5.23 m. Floor +43.00 m and ceiling near +48.84 m. Inspect individual granite ceiling beams in Beam lab. §§51–55.",
    true,
    26,
  );
  box(
    "king",
    [11.015, (edge + west) / 2, (chamberFloor + ceiling) / 2],
    [5.23, edge - west, ceiling - chamberFloor],
    0xffbc72,
    0.38,
  );
  feature(
    "bearing",
    "granite",
    "Granite bearings",
    [8, 2.5, 46],
    "reconstruction",
    "survey",
    "Plate XIII mean course levels; §52 top joints. Wall thickness is illustrative. Opposing supports flank a 5.23 m clear span; the transparent chamber volume marks the space between them.",
    false,
    22,
  );
  for (const part of wallParts) {
    const end = /^(east|west)/.test(part.name);
    const o = add(
      "bearing",
      volumeMesh(part),
      Number(part.name.slice(-1)) % 2 ? 0xa6654b : 0xbf795b,
      end ? 0.24 : 1,
    );
    o.userData.part = part.name;
  }
  let en = 7.746,
    es = en;
  const pieces = beams.map(({ id, n, s, mean }, i) => {
    feature(
      id,
      "granite",
      `Roof beam ${i + 1}`,
      [11.015, en - n / 2, 49.5],
      "reconstruction",
      "survey",
      `Petrie §53: exposed north ${n.toFixed(3)} m, south ${s.toFixed(3)} m. ${i === 0 || i === 8 ? "Outer bearing hides additional width. " : ""}Mean breadth ${mean.toFixed(3)} m. Full span and thickness assumed.`,
      false,
      17,
    );
    const north = en,
      south = es;
    en -= n;
    es -= s;
    const obj = add(id, new T.BoxGeometry(), i % 2 ? 0xd88764 : 0xf1ad80);
    return { obj, n, s, north, south };
  });
  let lastBeam = "";
  feature(
    "relief",
    "chambers",
    "Five upper spaces",
    [11, 2.5, 56],
    "reconstruction",
    "survey",
    "Five stacked spaces; diagrammatic spacing. Granite floors double as ceilings below. Upper gables are limestone. Not the Big Void. §§62–63.",
    false,
    34,
  );
  const lofts = [];
  for (let i = 0; i < 5; i++) {
    lofts.push(box("relief", [11, 2.5, 0], [5.2, 11.55, 1.1], 0xffe7bb, 0.52));
    if (i < 4)
      lofts.push(box("relief", [11, 2.5, 0], [8, 11.55, 0.94], 0xc58769));
  }
  const roof = prism(
    "relief",
    [
      [6, 0],
      [11, 3],
      [16, 0],
      [16, 1],
      [11, 4],
      [6, 1],
    ],
    -3.3,
    8.3,
    0xe2c490,
  );
  for (const [k, { path, course, projection }] of Object.entries(channels)) {
    const end = path.at(-1),
      upper = k[0] === "k",
      north = k[1] === "n";
    const title =
      (upper ? "King" : "Queen") + " · " + (north ? "north" : "south");
    const notes = upper
      ? `Upuaut: ${end[2].toFixed(2)} m above paving, course ${course}. Maragioglio and Rinaldi reverse the north/south course assignments. The lost casing projection is separate and hypothetical.`
      : "Uncut wall stone at the room end, opened in 1872. The stop marks a blocking slab with copper fittings, not a confirmed end of the channel.";
    feature(
      k,
      "shafts",
      title,
      end,
      "reconstruction",
      upper ? "upuaut" : north ? "rover" : "djedi",
      notes +
        " Approximate route; bends and lateral offsets schematic. Tube enlarged.",
      true,
      75,
    );
    pipe(k, path, 0.63, upper ? 0x84eed4 : 0xffbb75);
    const dot = add(
      k,
      new T.SphereGeometry(1.25, 16, 10),
      upper ? 0x84eed4 : 0xff965d,
      1,
      false,
      true,
    );
    dot.position.copy(V(...end));
    if (upper) {
      features[k].projectedCasing = projection;
      features[k].outletCourse = course;
      lines(k, [end, projection], 0xd9afff, 1);
    }
  }
  feature(
    "davison",
    "passages",
    "Davison access",
    [4.7, 7.22, 50.65],
    "reconstruction",
    "survey",
    "§62 rough access from high in the Grand Gallery. Over 20 ft long. Approximate link to first upper space; not the later forced ascent.",
    false,
    21,
  );
  box("davison", [5, 7.22, 50.65], [7.0, 0.72, 0.81], teal);
  feature(
    "well",
    "shafts",
    "Well shaft & Grotto",
    [-40, 4, 5],
    "reconstruction",
    "survey",
    "Link between gallery and descending system. Approximate route and fissure marker only, not a rock-height constraint. §45.",
    false,
    66,
  );
  pipe(
    "well",
    [base, [-41, 5, 21.66], [-40, 4, 5], [-38, 4, -6], [-20, 7.27, -23.9]],
    0.85,
    teal,
  );
  box("well", [-40, 4, 5], [3.4, 3, 2.5], teal, 0.5);
  feature(
    "nfc",
    "scan",
    "North Face Corridor",
    [-94, 7.3, 21.09],
    "scan",
    "nfc",
    "2023 cuboid fit: length 9.06 ±0.07 m, width 2.02 ±0.06 m, height 2.18 ±0.17 m. Bottom near 20 m. Placement approximate: study uses its own chevron origin.",
    false,
    32,
  );
  box("nfc", [-94, 7.3, 21.09], [9.06, 2.02, 2.18], blue, 1, true);
  feature(
    "big",
    "scan",
    "Big Void · indicative",
    [-20, 7, 67],
    "scan",
    "void",
    "2017 muon result above Grand Gallery, minimum length 30 m. The translucent marker is not a measured boundary, corridor or statistical confidence interval. Position and slope are illustrative.",
    true,
    84,
  );
  const blob = add("big", new T.SphereGeometry(1, 22, 12), blue, 0.3, true);
  blob.position.copy(V(-20, 7, 67));
  blob.scale.set(16, 5, 4);
  blob.rotation.z = 0.25;
  const markers = conflicts({
    height: 0,
    width: 80,
    ratio: 50,
    south: 0,
    east: 0,
  }).map((c, i) => {
    const k = "probe" + i;
    feature(
      k,
      "probes",
      c.name,
      [c.s, c.e, c.z],
      "hypothesis",
      i < 3 ? "rock" : "survey",
      "Proxy coordinate for screening only. The first three assume rock; the rest test a nominal masonry point. Not surveyed in three axes.",
      false,
      38,
    );
    const o = add(k, new T.SphereGeometry(1.45, 10, 8), teal, 1, false, true);
    o.position.copy(V(c.s, c.e, c.z));
    return o;
  });
  feature(
    "plateau",
    "site",
    "Plateau · schematic",
    [170, -250, 15],
    "reconstruction",
    "site",
    "Relative plan from AERA map using ~2.95 m per pixel in a 720 px copy. Stylized relief, not an elevation survey. Other pyramids are later reference landmarks.",
    false,
    1500,
  );
  const ground = new T.PlaneGeometry(1540, 1670, 100, 110);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 310,
      z = pos.getZ(i) + 180;
    pos.setXYZ(
      i,
      x,
      Math.min(40, Math.max(-47, (z - 130) * 0.068)) +
        2.2 * Math.sin(x / 74) -
        3,
      z,
    );
  }
  ground.computeVertexNormals();
  const terrain = add("plateau", ground, 0x655a44, 0.78);
  const net = add("plateau", ground, 0xcca96c, 0.075, false, true);
  net.material.wireframe = true;
  for (const [k, title, s, e, b, h, z] of [
    ["khafre", "Khafre · later", 342, -328, 215, 143, 7],
    ["menkaure", "Menkaure · later", 717, -572, 103, 65, 25],
  ]) {
    feature(
      k,
      "site",
      title,
      [s, e, z + h],
      "reconstruction",
      "site",
      "Approximate later monument for orientation only; not contemporary construction.",
      true,
      520,
    );
    add(k, frustum(s, e, z, z + h, b / 2, 0), 0xa78b61, 0.8);
  }
  feature(
    "quarry",
    "site",
    "Southern quarry zone",
    [330, -12, -10],
    "hypothesis",
    "site",
    "AERA describes quarrying south of Khufu, reaching up to 30 m below local plateau. Marker is a search zone, not a surveyed outline or average quarry depth.",
    true,
    680,
  );
  const quarry = add(
    "quarry",
    new T.CylinderGeometry(1, 1, 1, 36),
    0xe9a451,
    0.8,
  );
  quarry.position.copy(V(330, -12, -1));
  quarry.scale.set(105, 2, 76);
  feature(
    "water",
    "site",
    "East · water access",
    [90, 475, -36],
    "hypothesis",
    "river",
    "Regional water access supported by palaeoenvironmental work. Arrow indicates direction only; no ancient shoreline, channel width or berth location is inferred.",
    true,
    1300,
  );
  pipe(
    "water",
    [
      [90, 330, -10],
      [90, 490, -10],
      [65, 445, -10],
      [90, 490, -10],
      [115, 445, -10],
    ],
    6,
    blue,
  );
  feature(
    "ramp",
    "ramp",
    "Straight ramp · trial",
    [150, 0, 20],
    "hypothesis",
    "base",
    "Hypothetical 12 m wide straight ramp against the south face. Base reference only; no claim that this route existed. Assumes vertical sides and level terrain; excludes the on-platform haul.",
    true,
    650,
  );
  const road = add("ramp", new T.BoxGeometry(), 0xc19bea, 0.94);
  let roadKey = "";
  const deck = box("envelope", [0, 0, 0], [1, 0.05, 1], 0xf7cb7d, 0.48);
  deck.renderOrder = 2;

  let transit = null;
  function travel(k, fraction) {
    if (transit !== null && transit !== k) {
      const last = pieces[transit].obj;
      last.position.z = 0;
      last.visible =
        state.layers.granite && state.seated.includes("beam" + (transit + 1));
    }
    transit = k;
    if (k !== null) {
      const o = pieces[k].obj;
      o.visible = state.layers.granite;
      o.position.z = -fraction * 13;
      o.material.emissive.setHex(0x984d1c);
      paint();
    }
  }

  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setSize(w, h);
    cam.left = -w / 2;
    cam.right = w / 2;
    cam.top = h / 2;
    cam.bottom = -h / 2;
    cam.updateProjectionMatrix();
  }
  function aim(p, span, dir = [0.45, 0.38, 1]) {
    controls.target.copy(V(...p));
    cam.position
      .copy(controls.target)
      .add(new T.Vector3(...dir).normalize().multiplyScalar(2000));
    cam.zoom = Math.min(
      host.clientWidth / span,
      host.clientHeight / (span * 0.75),
    );
    cam.updateProjectionMatrix();
    controls.update();
    paint();
  }
  const oldSize = [0, 0];
  resize();
  function paint() {
    if (!state) return;
    renderer.render(scene, cam);
    const w = host.clientWidth,
      h = host.clientHeight,
      used = [];
    for (const key of Object.keys(labels).sort(
      (a, b) => Number(b === active) - Number(a === active),
    )) {
      const f = features[key],
        el = labels[key],
        p = V(...f.point).project(cam),
        x = Math.max(1, Math.min(w - el.offsetWidth - 12, ((p.x + 1) * w) / 2)),
        y =
          ((1 - p.y) * h) / 2 +
          (state.mode === "Shafts"
            ? { king: 17, queen: 17, kn: -18, ks: -18, qs: 15, qn: 15 }[key] ||
              0
            : state.mode === "Passages"
              ? key === "horizontal"
                ? 26
                : key === "lower"
                  ? 24
                  : key === "sub"
                    ? -18
                    : key === "blind"
                      ? 16
                      : key === "queen"
                        ? -15
                        : 0
              : 0);
      const show =
        state.labels &&
        !(
          state.mode === "Shafts" &&
          ["sub", "ante", "relief", "well"].includes(key)
        ) &&
        state.mode !== "Junction" &&
        (state.mode === "Shafts" || !["kn", "ks", "qn", "qs"].includes(key)) &&
        state.layers[f.group] &&
        !(key === "ramp" && 2 * radius(state.z) < 12) &&
        !(key === "hill" && !state.p.height) &&
        !(state.mode === "King’s Chamber" && key !== "king") &&
        !(
          (state.axis === "east" && f.point[1] < state.offset) ||
          (state.axis === "south" && f.point[0] > state.offset) ||
          (state.axis === "height" && f.point[2] > state.offset)
        ) &&
        Math.abs(p.x) < 1 &&
        y > 48 &&
        y < h - 36 &&
        (f.group === "site" || f.key === "hill" || f.point[2] <= state.z) &&
        !used.some(
          ([u, v, l]) =>
            Math.abs(y - v) < 26 && x < u + l + 5 && u < x + el.offsetWidth + 5,
        );
      el.style.visibility = show ? "visible" : "hidden";
      if (show) {
        used.push([x, y, el.offsetWidth]);
        el.style.left = x + "px";
        el.style.top = y + "px";
      }
    }
    const unit =
      [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]
        .filter((x) => x * cam.zoom < 105)
        .at(-1) || 0.5;
    $("scale").style.width = unit * cam.zoom + "px";
    $("scale").textContent = unit + " m";
  }
  controls.addEventListener("change", paint);
  new ResizeObserver(() => {
    const a = host.clientWidth,
      b = host.clientHeight;
    if (oldSize[0]) cam.zoom *= Math.min(a, b) / Math.min(...oldSize);
    oldSize[0] = a;
    oldSize[1] = b;
    resize();
    paint();
  }).observe(host);
  let down;
  renderer.domElement.addEventListener(
    "pointerdown",
    (e) => (down = [e.clientX, e.clientY]),
  );
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4)
      return;
    const rect = renderer.domElement.getBoundingClientRect(),
      r = new T.Raycaster();
    r.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      cam,
    );
    const hit = r
      .intersectObjects(
        meshes.filter(
          (o) =>
            o.visible &&
            !o.isLineSegments &&
            !["frame", "courses", "shell", "hill", "probes", "site"].includes(
              features[o.userData.key].group,
            ),
        ),
        false,
      )
      .find(
        (t) =>
          !t.object.material.clippingPlanes?.some(
            (v) => v.distanceToPoint(t.point) < 0,
          ),
      );
    if (hit) onSelect(hit.object.userData.key);
  });
  function update(st) {
    state = st;
    active = st.selected;
    const h = hill(st.p),
      stamp = JSON.stringify(st.p);
    if (sig !== stamp) {
      sig = stamp;
      rock.geometry.dispose();
      ghost.geometry.dispose();
      rock.geometry = frustum(st.p.south, st.p.east, 0, h.h, h.a, h.b);
      ghost.geometry = new T.EdgesGeometry(rock.geometry);
      features.hill.point = [st.p.south, st.p.east, h.h];
      const flags = conflicts(st.p);
      markers.forEach((o, i) =>
        o.material.color.set(flags[i].conflict ? 0xff5038 : teal),
      );
    }
    const L = st.r.length,
      D = st.r.depth,
      lift = st.mode === "King’s Chamber" && st.exploded ? 5 : 0;
    if (lastBeam !== L + ":" + D + ":" + lift) {
      lastBeam = L + ":" + D + ":" + lift;
      const blocks = stones(st.r);
      pieces.forEach(({ obj }, i) => {
        obj.geometry.dispose();
        obj.geometry = volumeMesh(blocks[i]);
      });
      lofts.forEach(
        (o, i) => (o.position.y = ceiling + D + lift + 0.58 + i * 1.125),
      );
      roof.position.y = ceiling + D + lift + 10.14;
    }
    if (st.layers.ramp && roadKey !== st.z + ":" + st.r.grade) {
      roadKey = st.z + ":" + st.r.grade;
      const d = ramp(st.r.grade, st.z),
        tip = radius(st.z);
      road.geometry.dispose();
      road.geometry = facets(
        [-6, 6].flatMap((e) => [
          [R, e, 0],
          [d.foot, e, 0],
          [tip, e, st.z],
        ]),
        [
          [0, 1, 2],
          [5, 4, 3],
          [0, 3, 4, 1],
          [1, 4, 5, 2],
          [2, 5, 3, 0],
        ],
      );
      features.ramp.point = [(d.foot + tip) / 2, 0, st.z / 2];
      features.ramp.span = d.run * 1.45 + 150;
    }
    const side = 2 * radius(st.z);
    deck.scale.set(side, 1, side);
    deck.position.y = st.z - 0.03;
    const axis = st.axis;
    planes[0].set(new T.Vector3(0, -1, 0), st.z);
    if (axis !== "none")
      planes[1].set(
        axis === "east"
          ? new T.Vector3(0, 0, -1)
          : axis === "south"
            ? new T.Vector3(-1, 0, 0)
            : new T.Vector3(0, -1, 0),
        axis === "east" ? -st.offset : st.offset,
      );
    grid.visible = st.layers.frame && !st.layers.site;
    for (const o of meshes) {
      const k = o.userData.key,
        f = features[k],
        g = f.group,
        mat = o.material;
      let visible = st.layers[g];
      if (st.mode === "Passages" && !o.isLineSegments) {
        if (!o.userData.baseTint) o.userData.baseTint = mat.color.clone();
        mat.color.copy(o.userData.baseTint);
        if (k === active) mat.color.setHex(0xff804d);
      } else if (o.userData.baseTint) mat.color.copy(o.userData.baseTint);
      if (o.userData.part && /^(east|west)/.test(o.userData.part))
        mat.opacity = st.mode === "King’s Chamber" ? 0.25 : 1;

      if (ledges.includes(o)) visible = visible && st.mode === "Junction";
      if (st.mode === "Shafts" && ["well", "relief", "sub", "ante"].includes(k))
        visible = false;
      if (st.mode === "Junction") {
        visible =
          visible &&
          ["junction", "horizontal", "ascent", "bridge", "gallery"].includes(k);
        if (o === galleryMesh || k === "horizontal" || k === "ascent")
          visible = false;
      }
      if (k === "ramp") visible = visible && side >= 12;
      if (o === deck) visible = visible && st.z > 0 && st.z < H;
      if (g === "hill") visible = visible && h.h > 0;
      if (g === "granite" && k.startsWith("beam"))
        visible = visible && st.seated.includes(k);
      o.visible = !!visible;
      if (!visible) continue;
      mat.clippingPlanes =
        g === "site"
          ? []
          : [
              ...(g === "hill" || g === "probes" || k.startsWith("beam")
                ? []
                : [planes[0]]),
              ...(axis === "none" ? [] : [planes[1]]),
            ];
      if (mat.emissive) mat.emissive.set(k === active ? 0x69462c : 0x000000);
      if (k.startsWith("beam") && k === active) mat.color.set(0xffd575);
      else if (k.startsWith("beam"))
        mat.color.set(Number(k.slice(4)) % 2 === 0 ? 0xd88764 : 0xf1ad80);
      if (k === "envelope")
        mat.opacity = o === deck ? st.opacity * 0.6 : st.opacity;
      if (k === "courses") mat.opacity = st.opacity * 0.45 + 0.04;
    }
    paint();
  }
  return {
    features,
    travel,
    aim,
    update,
    paint,
    cam,
    controls,
    pose: () => ({
      camera: toP(cam.position),
      target: toP(controls.target),
      zoom: cam.zoom,
    }),
    restore(v) {
      cam.position.copy(V(...v.camera));
      controls.target.copy(V(...v.target));
      cam.zoom = v.zoom;
      cam.updateProjectionMatrix();
      controls.update();
      paint();
    },
  };
}

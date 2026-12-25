import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loads } from './loads.mjs';
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  V = (...x) => new T.Vector3(...x);
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const controls = new OrbitControls(cam, canvas);
controls.enablePan = false;
controls.minZoom = 0.65;
controls.maxZoom = 3;
controls.maxPolarAngle = 1.86;
const sun = new T.DirectionalLight(0xfff5dc, 2.4);
sun.position.set(-4, 8, 5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 25 });
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.003;
scene.add(sun, new T.HemisphereLight(0xfffffa, 0xdedbd6, 1.8));
const group = (parent = scene) => {
  const a = new T.Group();
  parent.add(a);
  return a;
};
const rotor = group(),
  rope = group(),
  ground = group(),
  post = group(rotor);
function texture(seed, sand = false) {
  let u = seed;
  const rand = () => {
    u = (1664525 * u + 1013904223) >>> 0;
    return u / 4294967296;
  };
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const im = ctx.createImageData(512, 512);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const k = 4 * (512 * y + x),
        s = x + 5 * Math.sin(0.014 * y) + 3 * Math.sin(0.09 * x + 0.03 * y);
      const v = sand
        ? 218 + 72 * (rand() - 0.5) + 3 * Math.sin(0.12 * y + 5 * Math.sin(0.009 * x))
        : 201 +
          16 * Math.sin(0.33 * s) +
          11 * Math.cos(0.91 * s) +
          13 * Math.cos(0.11 * s) +
          21 * rand();
      im.data[k] = im.data[k + 1] = im.data[k + 2] = v;
      im.data[k + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  if (sand) map.repeat.set(3, 1);
  return map;
}
const grain = texture(3),
  grit = texture(7, true);
const mat = (color, map = null) => new T.MeshStandardMaterial({ color, map, roughness: 0.94 });
const wood = mat(0xb67848, grain),
  light = mat(0xcd945d, grain),
  sand = mat(0xe4cda2, grit),
  line = mat(0x9a582b),
  twine = mat(0x654127),
  mark = mat(0x236b62);
function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent.add(o);
  return o;
}
function rod(parent, r, h, m, x, y, z) {
  return mesh(parent, new T.CylinderGeometry(r, r, h, 48), m, x, y, z);
}
const shaft = rod(post, 0.15, 1, wood, 0, 0, 0),
  bar = rod(rotor, 0.096, 8, light, 0, 1.2, 0);
bar.rotation.z = Math.PI / 2;
for (const sign of [-1, 1]) {
  for (let i = 0; i < 9; i++)
    rod(rotor, 0.102, 0.018, i % 2 ? mark : twine, sign * (3.74 + 0.02 * i), 1.2, 0).rotation.z =
      Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    const t = mesh(rotor, new T.TorusGeometry(0.181, 0.012, 8, 48), twine, 0, 1.2, 0);
    t.rotation.y = sign * 0.54;
    t.scale.x = 1.44;
    t.rotation.z = sign * (0.42 + i * 0.092);
  }
}
const soil = mesh(
  ground,
  new T.BoxGeometry(5.35, 1, 2.45),
  [sand, sand, mat(0xf0dcba, grit), sand, sand, sand],
  0,
  0,
  -1.225,
);
const path = [];
for (let i = 0; i <= 144; i++) {
  const a = ((i - 144) / 144) * 4 * Math.PI;
  path.push(V(0.16 * Math.sin(a), (0.024 * a) / (2 * Math.PI), 0.16 * Math.cos(a)));
}
mesh(rope, new T.TubeGeometry(new T.CatmullRomCurve3(path), 165, 0.01, 9, false), line);
rod(rope, 0.01, 3.54, line, 1.77, 0, 0.16).rotation.z = Math.PI / 2;
const arrow = (parent, dir, color) => {
  const a = new T.ArrowHelper(V(dir, 0, 0), V(), 1, color, 0.14, 0.1);
  a.line.visible = false;
  parent.add(a);
  const b = rod(parent, 0.018, 1, mat(color), 0, 0, 0);
  b.rotation.z = Math.PI / 2;
  return (x, y, z, len) => {
    a.position.set(x, y, z);
    a.setLength(len, 0.18, 0.135);
    b.scale.y = len - 0.14;
    b.position.set(x + (dir * (len - 0.14)) / 2, y, z);
  };
};
const tension = arrow(rope, 1, 0xa7471d),
  upper = arrow(scene, -1, 0x186c65),
  lower = arrow(scene, 1, 0x186c65);
tension(2.42, 0, 0.16, 1.2);
let angle = 0,
  mode = 'section';
function frame() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    aspect = w / h;
  renderer.setSize(w, h, false);
  const zoom = Math.max(mode === 'section' ? 2.9 : 4.06, 4.52 / aspect);
  Object.assign(cam, { left: -zoom * aspect, right: zoom * aspect, top: zoom, bottom: -zoom, zoom: 1 });
  cam.position.set(...(mode === 'section' ? [2, 3.65, 14] : [7, 9, 11]));
  controls.target.set(0, mode === 'section' ? 0.04 : 0.58, -0.3);
  cam.updateProjectionMatrix();
  controls.update();
}
function render() {
  renderer.render(scene, cam);
}
function adjust() {
  const v = loads(+$('#h').value / 100, +$('#d').value / 100);
  shaft.scale.y = 1.46 + v.depth;
  shaft.position.y = (1.46 - v.depth) / 2;
  soil.scale.y = v.depth + 0.18;
  soil.position.y = -soil.scale.y / 2;
  rope.position.y = v.h;
  upper(-0.17, 0, 0.04, 0.23 + v.upper / 9500);
  lower(0.17, -v.depth, 0.04, 0.23 + v.lower / 9500);
  for (const key of ['force', 'upper', 'lower', 'moment', 'ropeTorque'])
    $('#' + key).textContent =
      (Math.round(v[key] / 10) / 100).toFixed(2) +
      (key === 'moment' || key === 'ropeTorque' ? ' kN·m' : ' kN');
  $('#dh').textContent = $('#h').value + ' cm';
  $('#dd').textContent = v.depth.toFixed(2) + ' m';
  render();
}
for (const id of ['#h', '#d']) $(id).oninput = adjust;
$('#turn').oninput = (e) => {
  angle = (e.target.value * Math.PI) / 180;
  rotor.rotation.y = -angle;
  render();
};
for (const b of document.querySelectorAll('button'))
  b.onclick = () => {
    mode = b.id;
    for (const btn of document.querySelectorAll('button'))
      btn.setAttribute('aria-pressed', String(btn === b));
    frame();
    render();
  };
controls.addEventListener('change', render);
new ResizeObserver(() => {
  frame();
  render();
}).observe(canvas);
adjust();
frame();
render();

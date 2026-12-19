import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {overlay} from './variant-view.js';
import {wedge} from './workshop.js';
export function view(host){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.04,5000),renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));host.prepend(renderer.domElement);
 scene.background=new T.Color('#a7d4de');scene.fog=new T.FogExp2('#f9ddaf',.0014);
 const sun=new T.DirectionalLight('#fff0d2',2.15);sun.position.set(-9,14,8);scene.add(sun,new T.HemisphereLight('#fffffa','#cfa97e',1.68));
 const controls=new OrbitControls(cam,renderer.domElement);controls.maxPolarAngle=1.565;controls.maxDistance=3200;controls.minDistance=1;controls.addEventListener('change',paint);
 const V=(a)=>new T.Vector3(...a),colors={course:0xe6c38f,seat:0xd0aa73,earth:0xc79d64,plank:0xa95a28,wood:0x85462c,roller:0x704125,stone:0xf6b439,water:0x1c98bc,ramp:0xb7774b,fill:0xae7953};
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24).rotateX(Math.PI/2),edges=new T.EdgesGeometry(cube),edgeMat=new T.LineBasicMaterial({color:0x493420,transparent:true,opacity:.42}),materials={};
 const flags=[0xffa332,0x09d9ad].map(color=>{const g=new T.Group(),material=new T.MeshBasicMaterial({color,depthTest:false,transparent:true});
 const pin=new T.Mesh(new T.ConeGeometry(2,6,12),material);pin.rotation.x=Math.PI;pin.position.y=5;g.add(pin);scene.add(g);return g});
 const target=new T.Mesh(cube,new T.MeshBasicMaterial({color:0x229f8c}));target.position.set(32,.755,6);target.scale.set(2.1,.01,1.9);scene.add(target);
 const grid=new T.GridHelper(40,40,0xa1805d,0xc59b69);grid.position.set(20,.004,20);grid.material.transparent=true;grid.material.opacity=.42;scene.add(grid);
 const nodes=new Map(),cables=new Map();let mode='follow',last=null,w;
 let extra;function clear(){extra?.remove();extra=null;for(const m of [...nodes.values(),...cables.values()]){scene.remove(m);if(m.geometry!==cube&&m.geometry!==cyl)m.geometry.dispose()}nodes.clear();cables.clear()}
 function spawn(a){const {kind,d,id}=a;const col=kind==='course'&&parseInt(id.slice(1))%2?0xdcb682:colors[kind];
 const geo=kind==='ramp'?new ConvexGeometry(wedge(d).map(V)):kind==='roller'?cyl:cube;
 const mat=materials[col]??=new T.MeshStandardMaterial({color:col,roughness:.92,transparent:kind==='water',opacity:kind==='water'?.56:1});const m=new T.Mesh(geo,mat);
 if(geo===cube){m.scale.set(...d);if(!id.startsWith('@'))m.add(new T.LineSegments(edges,edgeMat))}
 if(geo===cyl){m.scale.set(d[0]/2,d[0]/2,d[2]);for(const sign of [-1,1]){const tick=new T.Mesh(cube,materials.mark??=new T.MeshBasicMaterial({color:0xffda83}));tick.position.z=.505*sign;tick.scale.set(1.8,.15,.02);m.add(tick)}}
 nodes.set(id,m);scene.add(m);return m}
 function paint(){renderer.render(scene,cam)}
 function aim(id){mode=id;last=null;if(w)draw(w)}
 function draw(world){if(w!==world){clear();last=null;w=world}
  for(const [id,b] of w.bodies){const m=nodes.get(id)||spawn(b.a);m.position.copy(b.p);m.quaternion.copy(b.q)}
  if(w.model){extra??=overlay(scene,w,nodes);extra.update()}
  for(const p of w.pools){const o=nodes.get(p.id)||spawn(p);o.scale.y=p.level;o.position.set(p.p[0],p.bottom+p.level/2,p.p[2])}
  for(const c of w.cables){let line=cables.get(c);if(!line){line=new T.Line(new T.BufferGeometry().setFromPoints(c.points),materials.line??=new T.LineBasicMaterial({color:0x362519}));scene.add(line);cables.set(c,line)}line.visible=!c.snap;w.measure(c);line.geometry.setFromPoints(c.points);line.frustumCulled=false}
  const cargo=w.bodies.get('load')?.p||w.bodies.get('lintel')?.p||V([3,.4,6]),ext=cargo.y< -30;
  target.position.set(...(w.delivery?[5,.008,57.575]:[32,.755,6]));grid.visible=!w.delivery;
  flags[0].position.copy(cargo);flags[1].position.copy(target.position);
  scene.fog.density=mode==='route'&&w.delivery?.0002:.0014;
  for(const f of flags){f.visible=w.delivery&&['site','route'].includes(mode);f.scale.setScalar(mode==='route'&&w.bodies.has('grade')?Math.max(1,w.bodies.get('grade').a.d[0]/220):1)}
  const road=w.bodies.get('grade')||w.bodies.get('upper'),span=road?road.a.d[0]:90;
  const bank=w.model&&w.route.find(l=>l.mode==='bank');
  const region=bank?[[bank.a.x/2,-35,60],[0,Math.abs(bank.a.x)*.72+30,-Math.abs(bank.a.x)*.94-45]]:null;
  const overview=region|| (w.model?[[57,-33,57],w.model==='B'?[5,322,8]:w.model==='J'?[0,149,-205]:[0,32,-192]]:w.bodies.has('upper')?[[-160,-37,-112],[0,620,-350]]:[[-span/2,-37,57],[0,span*.8,-span*1.15]]);
  const station=w.model==='D'||w.model==='G'?w.route.find(l=>l.mode==='jack'):null;
  const close=w.model==='J'?[[110,1,52],[-13,11,-16]]:station?[cargo.y<station.a.y-.01?station.a:cargo,[-5,4,-6]]:bank?[bank.a,[-7,4,-8]]:w.model==='C'?[[30,-33,69],[-10,40,-130]]:null;
  const [origin,delta]={follow:[cargo,w.delivery?[-3,2.7,-5]:[3,3,6]],route:w.delivery?overview:ext?[[-49,-71,-44],[-50,45,34]]:[[17,0,7],[2,19,28]],site:w.model==='C'?[[50,-35,67],[12,65,-195]]:w.model?[w.model==='K'?[35,-33,55]:[55,-33,55],w.model==='K'?[-15,42,-237]:w.model==='J'?[-65,73,-218]:[-245,174,-260]]:w.delivery?[[-12,-32,54],[-144,76,-127]]:[[34,-31,35],[-184,126,-213]],target:[w.delivery?[5,1,57.575]:[32,1,6],[-5,4,7]],bench:close||[cargo,w.model==='C'?[2,5,-15]:w.delivery?[-12,9,-15]:[5,6,12]]}[mode];const focus=origin.isVector3?origin.clone():V(origin);
  if(!last){controls.target.copy(focus);cam.position.copy(focus).addScaledVector(V(delta),cam.aspect<1.1?1.5:1)}else{const d=focus.clone().sub(last);cam.position.add(d);controls.target.add(d)}last=focus;controls.update();paint();
 }
 new ResizeObserver(()=>{if(!host.clientWidth)return;renderer.setSize(host.clientWidth,host.clientHeight);cam.aspect=host.clientWidth/host.clientHeight;cam.updateProjectionMatrix();aim(mode)}).observe(host);
 return {draw,aim};
}

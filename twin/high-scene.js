import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {H,D,R,TOP} from './ascent.js';
import {reeve} from './reeve.js';
export function scene(host){
 const world=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.04,1600),gl=new T.WebGLRenderer({antialias:true});host.prepend(gl.domElement);gl.setPixelRatio(Math.min(devicePixelRatio,1.65));
 const orbit=new OrbitControls(camera,gl.domElement);orbit.maxPolarAngle=1.56;orbit.minDistance=1.4;orbit.maxDistance=570;
 world.background=new T.Color('#a2c8d1');world.fog=new T.FogExp2('#f9e2bc',.0017);
 const sun=new T.DirectionalLight('#fff0cd',2.35);sun.position.set(-8,16,9);world.add(sun,new T.HemisphereLight('#fff6e4','#d0a783',1.76));
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),up=new T.Vector3(0,1,0),v=(...a)=>new T.Vector3(...a),mats=new Map();
 const wood=0x79452c,light=0xad7041,rope=0xffd16b,black=0x392c24,mint=0x1ea693;
 function group(parent=world){let g=new T.Group();parent.add(g);return g}
 function mesh(geo,c,p){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));const o=new T.Mesh(geo,mats.get(c));p.add(o);return o}
 function box(x,y,z,w,h,d,c,p=world){const o=mesh(cube,c,p);o.position.set(x,y,z);o.scale.set(w,h,d);return o}
 function link(o,a,b,r){const u=v(...a),d=v(...b).sub(u);o.scale.set(r,d.length(),r);o.position.copy(u.addScaledVector(d,.5));o.quaternion.setFromUnitVectors(up,d.normalize());return o}
 const rod=(a,b,r,c,p=world)=>link(mesh(tube,c,p),a,b,r);
 box(0,-.8,0,2000,1,2000,0xd7b17d);box(0,-.28,0,7,.08,6,light);
 for(let i=0;i<100;i++){let w=230.3-1.1515*(i+1);box(117.575,(i+.5)*H/100,0,w,H/100,w,[0xe1c08e,0xd5ae79,0xeac996,0xe0b987][i%4])}
 for(let i=0;i<35;i++){let o=mesh(new T.ConeGeometry(60,35+i%5*6,6),0xc99c68,world);o.position.set(380*Math.cos(i),0,380*Math.sin(i))}
 box(32,H-.23,0,61.8,.46,6,light);box(D,H+.012,0,1.85,.024,1.5,mint);
 for(let i=0;i<61;i++)box(1.5+i,H-.008,0,.042,.02,5.98,wood);
 const near=group();
 for(const z of [-2.55,2.55]){
  const side=z>0?near:world;
  for(const x of [-2.55,2.55])box(x,TOP/2,z,.38,TOP+.8,.38,wood,side);
  for(let i=0;i<15;i++){let h=i*5;box(0,h,z,5.3,.24,.3,light,side);rod([i%2?-2.55:2.55,h,z],[i%2?2.55:-2.55,h+5,z],.12,wood,side)}
  for(let x=8;x<61;x+=6){const low=(x-2.85)*H/57.575;box(x,(H+low)/2-.22,z,.45,H-low,.45,wood);rod([x,H-4.5,z],[x+3,H-.42,z],.18,wood)}
  box(1.45,TOP+.42,z,8.5,.4,.4,wood);box(5,TOP-2.8,z,.3,5.9,.3,wood);
 }
 for(const x of [-2.55,2.55,5])box(x,TOP+.42,0,.4,.4,5.4,wood);
 box(0,TOP+.42,0,5.2,.3,.3,light);
 const tray=group(),load=group(),transfer=group();box(0,-.12,0,2.2,.24,2,wood,tray);
 box(0,.55,0,1.54,.98,1.26,0xf2b442,load);
 for(const z of [-.53,.53]){box(0,.035,z,1.72,.07,.15,black,load);for(const x of [-.94,.94])rod([x,0,z*1.55],[x,2.08,z*1.55],.042,black,tray)}
 box(0,2.08,0,4,.14,.5,wood,tray);for(const x of [-.94,.94])box(x,2.08,0,.12,.14,1.76,wood,tray);
 const slide=rod([0,0,0],[1,0,0],.037,rope,transfer);
 const rollers=group();for(let i=0;i<130;i++)rod([i*.5,H-.015,-.8],[i*.5,H-.015,.8],.077,black,rollers);
 const crew=group(),workers=[];
 for(let i=0;i<60;i++){let p=group(crew),z=i%2?1:-1,skin=[0x81482f,0xa6613b,0x6e4028][i%3];box(0,1.12,0,.36,.61,.37,skin,p);box(0,.73,0,.4,.32,.4,i%4?0xf9e4bc:mint,p);box(0,1.59,0,.29,.31,.3,skin,p);box(0,1.76,0,.32,.1,.33,black,p);
  const legs=[];for(const side of [-1,1]){rod([side*.14,1.3,0],[side*.12,1,-z*.38],.067,skin,p);legs.push(mesh(tube,skin,p))}workers.push({p,z,legs})}
 const haul=rod([0,0,0],[1,0,0],.036,rope);
 const wheels=[],lines=[];
 for(let i=0;i<12;i++){
  const holder=group(),wheel=group(holder),rim=mesh(new T.CylinderGeometry(R*.94,R*.94,.125,32),black,wheel);rim.rotation.x=Math.PI/2;
  for(let j=0;j<3;j++)box(0,0,.073,.36,.032,.025,light,wheel).rotation.z=j*Math.PI/3;
  rod([0,0,-.14],[0,0,.12],.048,mint,holder);
  const arcs=[Math.PI,Math.PI/2].map(a=>mesh(new T.TorusGeometry(R,.032,8,32,a),rope,holder));
  const support=mesh(tube,wood,holder);wheels.push({holder,wheel,arcs,support});
 }
 for(let i=0;i<13;i++)lines.push(mesh(tube,rope,world));

 const dead=box(0,TOP+.14,0,.14,.34,.16,black);
 let view='load',prev=null,last;
 const poses={load:[-2.1,1.3,6.7],head:[-1,2,10],deck:[11,6,15],site:[-93,57,161],seat:[-10,7,13]};
 function aim(id){view=id;prev=null;if(last)draw(last)}
 function draw(s){last=s;const {a,y,x,phase}=s,changing=phase==='change',lifting=phase==='lift',n=a.n;
  near.visible=view!=='load'&&view!=='head';tray.position.y=y;load.position.set(x,y,0);rollers.visible=!lifting&&s.id===1;load.position.y+=rollers.visible?.062:0;
  dead.position.x=-n*R;const {wheels:ws,lines:ls}=reeve(n,y);
  wheels.forEach(({holder,wheel,arcs,support},i)=>{const q=ws[i];holder.visible=!!q&&(lifting||i<n);if(!holder.visible)return;
   holder.position.set(q.x,q.b,0);wheel.rotation.z=q.spin*y/R;
   arcs.forEach((arc,j)=>{arc.visible=lifting&&!s.cut&&(j===0?i<n-1:i>=n-1);arc.rotation.z=Math.min(q.start,q.end)});
   link(support,[0,0,-.12],[0,q.moving?-.37:i===n+1?-1.2:.42,-.12],.06);
  });
  lines.forEach((o,i)=>{o.visible=!!ls[i]&&lifting&&!s.cut;if(o.visible)link(o,[...ls[i][0],0],[...ls[i][1],0],.032)});
  const move=changing?1-s.wait/a.setup:0,back=s.wait>0&&!changing?Math.min(1,s.wait*1.3/a.stroke):1;
  const start=lifting?7+s.stroke*back:changing?7+61*Math.min(1,move*a.setup/60):68+s.stroke*back;
  crew.position.set(start,H,0);workers.forEach(({p,z,legs},i)=>{p.visible=i<s.r.crew;if(!p.visible)return;p.position.set(Math.floor(i/2)*.87,0,z*.38);let walk=Math.sin(start*5+i*.4)*.2;legs.forEach((l,j)=>link(l,[0,.7,j?.095:-.095],[j?walk:-walk,.05,j?.095:-.095],.08))});
  haul.visible=lifting&&!s.cut;if(haul.visible)link(haul,[7,H+1,0],[start+Math.ceil(s.r.crew/2)*.87,H+1,0],.035);
  transfer.visible=phase==='slide'&&!s.cut;if(transfer.visible)link(slide,[x+.75,H+1,0],[start+Math.ceil(s.r.crew/2)*.87,H+1,0],.035);
  const target={load:v(x,y+1.45,0),head:v(1.5,TOP-1,0),deck:v(start+3,H+1,0),site:v(45,43,0),seat:v(D,H+1,0)}[view];
  if(!prev){camera.position.copy(target).addScaledVector(v(...poses[view]),camera.aspect<1.15?1.55:1);orbit.target.copy(target)}else{const delta=target.clone().sub(prev);camera.position.add(delta);orbit.target.add(delta)}prev=target;orbit.update();paint();
 }
 function paint(){gl.render(world,camera)}orbit.addEventListener('change',paint);
 new ResizeObserver(()=>{if(!host.clientWidth)return;gl.setSize(host.clientWidth,host.clientHeight);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();aim(view)}).observe(host);
 return {draw,aim};
}

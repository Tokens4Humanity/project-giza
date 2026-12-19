import {drawCharter} from './charter-view.js';
import * as T from 'three';
import {Z} from './delivery.js';
import {H} from './ascent.js';
const V=(...p)=>new T.Vector3(...p),up=V(0,1,0);
// Cut the open edge channels from the rendered courses, not from Bullet's terrain.
function notch(m,paths){const legs=paths.flatMap(path=>path.slice(1).map((b,i)=>[path[i],b]));
 const from=legs.map(l=>l[0]),delta=legs.map(([a,b])=>b.clone().sub(a));m.side=T.DoubleSide;
 m.onBeforeCompile=s=>{s.uniforms.orig={value:from};s.uniforms.run={value:delta};s.vertexShader='varying vec3 pos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pos=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=`varying vec3 pos; uniform vec3 orig[${legs.length}],run[${legs.length}];\n`+s.fragmentShader.replace('void main() {',`void main() {
 for(int i=0;i<${legs.length};i++){vec3 r=pos-orig[i],d=run[i]; float u=clamp(dot(r.xz,d.xz)/dot(d.xz,d.xz),0.,1.);if(length(r.xz-u*d.xz)<1.95 && r.y>u*d.y-0.08)discard;}`)};
 m.customProgramCacheKey=()=>`lanes${legs.length}`;
}
export function overlay(scene,w,nodes){const root=new T.Group();scene.add(root);const cube=new T.BoxGeometry(),mats=new Map();let update=()=>{};
 function color(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.9}));return mats.get(c)}
 function box(p,d,c,parent=root){const b=new T.Mesh(cube,color(c));parent.add(b);b.position.copy(p);b.scale.set(...d);return b}
 function line(a,b,width,depth,c){const vec=b.clone().sub(a),m=box(a.clone().lerp(b,.5),[vec.length(),depth,width],c);const x=vec.normalize(),z=x.clone().cross(up).normalize();m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z));return m}
 const wood=0x613720,blue=0x1386ac;
 if('CDEFG'.includes(w.model))update=drawCharter(w,nodes,root,box,line);
 else if(w.model==='B'){
  for(const c of [0xe6c38f,0xdcb682])notch(color(c),w.lanes);
  for(const [id,m] of nodes)if(w.bodies.get(id).a.kind==='course')m.material=color(m.material.color.getHex());
  w.lanes.forEach((path,j)=>path.slice(1).forEach((b,i)=>{const a=path[i];line(a,b,3.8,.115,j?0x267769:0xc25a21);box(a,[3.8,.14,3.8],j?0x286860:0x954726)}));
 }else if(w.model==='J'){
  const left=V(-Z,-H,Z),right=V(3*Z,-H,Z),top=V(0,0,Z),far=V(2*Z,0,Z);
  for(const [a,b] of [[left,top],[right,far]])for(const dz of [-1,1])line(a.clone().add(V(0,.32,dz)),b.clone().add(V(0,.32,dz)),.27,.35,wood);
  const riders=new T.Group(),car=new T.Group();root.add(riders,car);
  box(V(0,-.17,0),[5,.26,10],wood,riders);box(V(0,-.1,0),[2,.2,2.6],wood,car);
  const relief=new T.Group(),haulers=new T.Group();root.add(relief,haulers);
  relief.position.set(2*Z-7,0,Z-8);haulers.position.set(5,0,Z+6);
  for(const [group,count,shirt] of [[riders,w.stats.riders,0x994123],[relief,w.stats.standby,0x197578],[haulers,w.stats.haulCrew,0x335392]]){
   for(let i=0;i<count;i++){
    const x=(i%6-2.5)*.7,z=(Math.floor(i/6)-4.5)*.88;
    box(V(x,.42,z),[.37,.84,.34],0xe6ca9f,group);box(V(x,1.12,z),[.46,.65,.38],shirt,group);box(V(x,1.59,z),[.31,.31,.31],0x92593e,group);
   }
  }
  for(const z of [Z-.68,Z+.68]){for(const b of [top,far])box(V(b.x,.8,z),[.4,1.6,.4],wood);line(V(0,1.4,z),V(2*Z,1.4,z),.085,.085,wood)}
  const ropes=Array.from({length:4},()=>box(V(0,0,0),[1,1,1],wood));
  update=()=>{riders.position.copy(far).lerp(right,w.fraction).add(V(0,.72,0));car.position.copy(left).lerp(top,w.fraction);ropes.forEach((o,i)=>{const a=(i<2?car:riders).position.clone(),b=(i<2?top:far).clone();a.y+=.5;b.y+=1.4;a.z=b.z=Z+(i%2?.68:-.68);o.position.copy(a).lerp(b,.5);o.scale.set(.07,a.distanceTo(b),.07);o.quaternion.setFromUnitVectors(up,b.sub(a).normalize())})};
 }else{
  // Section looking through the near half of the pyramid, exposing the inlet and lift.
  for(const [id,m] of nodes){const a=w.bodies.get(id).a;if(a.kind!=='course')continue;m.visible=false;const d=a.d[0]/2;
   box(V(Z,a.p[1],Z+(d+2)/2),[d*2,.733,d-2],0xe2bd88);
   for(const sign of [-1,1])if(sign===1||a.p[1]>-H+3)box(V(Z+sign*(d+2)/2,a.p[1],Z+1),[d-2,.733,2],0xc89b65);
  }
  nodes.get('@0').visible=false;box(V(0,-H-2,Z+131),[450,4,260],0xae804b);
  for(const dx of [-2.2,2.2])box(V(Z+dx,-H/2+1.5,Z),[.35,H-3,4],wood);
  // Sectioned vessels: leave the near wall translucent, not an unbounded volume.
  for(const [x,width,depth,h] of [[-89,24,500/24,82],[Z,4,4,H+2]]){
   box(V(x,-H-2.15,Z),[width,.3,depth],wood);
   for(const side of [-1,1]){
    box(V(x+side*(width+.35)/2,-H-2+h/2,Z),[.35,h,depth],wood);
    const panel=box(V(x,-H-2+h/2,Z+side*depth/2),[width,h,.1],0x916341);
    panel.material.transparent=true;panel.material.opacity=.16;panel.material.depthWrite=false;
   }
  }
  const reservoir=box(V(-89,-H,Z),[24,1,500/24],blue);
  for(const x of [-101.5,-76.5])box(V(x,-H+38,Z),[1,82,4],0x896146);
  const water=box(V(Z,-H,Z),[4,.1,4],blue),raft=box(V(Z,-H,Z),[3,.6,3],wood);
  box(V(-10,-H-1.5,Z),[136,1,4.4],blue);box(V(-10,-H-.45,Z),[135,.8,4],0x9d7454);
  update=()=>{const height=w.stats.supply_m-w.stats.water_m3/500;
  reservoir.scale.y=height+1.79;reservoir.position.y=-H-2+reservoir.scale.y/2;
  water.scale.y=w.level+1.79;water.position.y=-H-2+water.scale.y/2;raft.position.y=-H+w.level-.3};
 }
 return {update,remove(){scene.remove(root);cube.dispose();for(const m of mats.values())m.dispose()}};
}

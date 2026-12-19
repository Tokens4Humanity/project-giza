import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {B,H,SPAN,LEFT,RIGHT,START,BEAM,pads,footprint} from './yard-physics.js';
export function yardScene(host,choose){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(37,1,.1,340),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;host.prepend(renderer.domElement);
 const controls=new OrbitControls(cam,renderer.domElement);controls.minDistance=4;controls.maxDistance=80;controls.maxPolarAngle=1.53;controls.addEventListener('start',()=>controls.rotateSpeed=window.gizaDrag.rate(host)*host.clientHeight/(Math.PI*2));
 const sun=new T.DirectionalLight('#fff1d0',2.42);sun.position.set(-12,21,-9);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-20,right:20,top:17,bottom:-17,near:.5,far:70});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.014;scene.add(sun,new T.HemisphereLight('#fff7e4','#d5a586',1.7));scene.background=new T.Color('#a3cad0');scene.fog=new T.FogExp2('#f0d5ac',.013);
 let seed=77;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const vec=(...x)=>new T.Vector3(...x),materials=new Map();const unit=new T.BoxGeometry(1,1,1),stick=new T.CylinderGeometry(1,1,1,9),head=new T.IcosahedronGeometry(1,1),zero=vec(0,1,0);
 function mat(color){if(typeof color!=='string')return color;if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:1}));return materials.get(color)}
 function shape(g,color,x,y,z,parent=scene){let o=new T.Mesh(g,mat(color));o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);parent.add(o);return o}
 function box(x,y,z,w,h,d,color,parent){let o=shape(unit,color,x,y,z,parent);o.scale.set(w,h,d);return o}
 function group(x,y,z,parent=scene){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
 function link(o,a,b,r){const d=vec(...b).sub(vec(...a));o.scale.set(r,d.length(),r);o.quaternion.setFromUnitVectors(zero,d.normalize());o.position.set(...a).lerp(vec(...b),.5);return o}
 function rod(a,b,r,c,parent){return link(shape(stick,c,0,0,0,parent),a,b,r)}
 function canvasTexture(){const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');c.fillStyle='#ead2a0';c.fillRect(0,0,512,512);for(let i=0;i<22000;i++){c.fillStyle=rand()<.65?'#ab743618':'#fffbe435';c.fillRect(rand()*512,rand()*512,rand()*3,rand()*2)}const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(25,25);return tex}
 const ground=shape(new T.PlaneGeometry(260,260),new T.MeshStandardMaterial({map:canvasTexture()}),0,-.035,0);ground.rotation.x=-Math.PI/2;ground.castShadow=false;
 const sand=['#d7ac70','#d8b88b','#c2925f','#d8af75'];for(let i=0;i<60;i++){const angle=rand()*Math.PI*2,d=50+rand()*63;const hill=shape(new T.ConeGeometry(8+rand()*32,4+rand()*16,7),sand[i%4],d*Math.sin(angle),-.3,d*Math.cos(angle));hill.scale.z=1.8;hill.castShadow=false}
 box(2,-.018,-26,154,.02,9,'#65a6aa');for(let i=0;i<42;i++)box(-55+rand()*110,-.002,-22-rand()*7,rand()*5,.008,.09,'#acd8cd');
 function palm(x,z){const h=2+rand()*3;rod([x,0,z],[x+.28,h,z],.13,'#835534');for(let l=0;l<9;l++){const a=l*2.4,r=1+rand()*1.2;const leaf=shape(new T.ConeGeometry(.32,r,4),'#5e793f',x+.28,h,z);const v=vec(Math.sin(a),rand()-.5,Math.cos(a)).normalize();leaf.position.addScaledVector(v,r*.42);leaf.quaternion.setFromUnitVectors(zero,v)}}
 for(let i=0;i<18;i++)palm(-27+rand()*50,-19+rand()*4);
 for(let i=0;i<48;i++){const x=-28+rand()*50,z=i%2?-12-rand()*4:11+rand()*14;const o=shape(head,sand[i%4],x,.1,z);o.scale.set(rand()*1.7,.1+rand()*.55,.4+rand()*.6)}
 const wood='#834325',grain='#985732',bark='#633820',hemp='#d7ae6a',dark='#422516';
 for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)box(-8.5+i*1.4,H/2,-5+j*1.35,B,H,B,'#d8ba86');
 for(let i=0;i<6;i++)rod([-10+i*.34,.15,2],[-10+i*.34,.15,8],.15,grain);
 const tent=group(-9.5,0,-10);for(const x of [-2,2])for(const z of [-1.7,1.7])rod([x,0,z],[x,2.4,z],.072,bark,tent);
 for(let i=0;i<8;i++)box(-1.75+.5*i,2.42,0,.51,.06,3.85,i%2?'#b84a30':'#f4d797',tent);
 box(-.7,-.016,0,9,.023,5.84,'#c49a66');box(0,-.018,0,4.88,.032,4.88,'#af8959');
 const grid=new T.GridHelper(4*B,4,'#85643f','#85643f');grid.position.y=.002;scene.add(grid);
 const rig=group(0,0,0),bridge=group(0,0,0,rig),hook=group(0,0,0,bridge),lift=shape(stick,dark,0,0,0,rig),rails=[];
 const top=BEAM+.35;for(const z of [-SPAN/2,SPAN/2]){
  for(const x of [LEFT,RIGHT]){box(x,.12,z,.7,.24,.72,'#a47e52',rig);box(x,BEAM/2,z,.31,BEAM,.32,wood,rig);
   rod([x,BEAM-1.5,z],[x+(x===LEFT?1:-1)*1.65,BEAM-.1,z],.115,grain,rig);
   rod([x,BEAM-.3,z],[x+(x===LEFT?-1.6:1.6),0,z+Math.sign(z)*1.25],.034,dark,rig);
   for(let i=0;i<4;i++)box(x,BEAM-.54-i*.06,z,.34,.041,.35,hemp,rig)
  }
  rails.push(box((LEFT+RIGHT)/2,BEAM-.19,z,RIGHT-LEFT+.65,.32,.32,bark,rig));
  box(0,BEAM+.02,z,.48,.14,.5,wood,bridge)
 }
 const span=box(0,top,0,.32,.32,SPAN+.72,grain,bridge);
 const drum=rod([-.35,top,0],[.35,top,0],.27,bark,hook);const wheel=group(0,top,0,hook);
 for(let i=0;i<5;i++){const a=i*Math.PI/5;rod([.4,.38*Math.cos(a),.38*Math.sin(a)],[.4,-.38*Math.cos(a),-.38*Math.sin(a)],.033,hemp,wheel)}
 const stones=pads.map((p,i)=>{const o=box(p.x,p.y+H/2,p.z,B-.008,H-.006,B-.008,['#ddbf89','#eacb9a','#cfad7d','#e5c799'][i%4]);o.visible=false;return o});
 const gold=group(0,0,0);box(0,H/2,0,B,H,B,'#f5c35e',gold);
 for(const x of [-.34,.34]){for(const z of [-.59,.59]){rod([x,0,z],[x,H,z],.021,dark,gold);rod([x,H,z],[0,H+.42,0],.024,bark,gold)}rod([x,.008,-.59],[x,.008,.59],.024,bark,gold)}
 const target=box(0,0,0,B,.024,B,new T.MeshBasicMaterial({color:'#53eabe',transparent:true,opacity:.77}));target.castShadow=false;
 const spots=pads.map(p=>{const m=box(p.x,p.y+.013,p.z,B-.08,.02,B-.08,new T.MeshBasicMaterial({color:'#a9fff2',transparent:true,opacity:.19}));m.castShadow=false;m.userData.id=p.id;return m});
 const people=[],ropes=[];const armMat='#854628';
 for(let i=0;i<60;i++){
  const body=group(0,0,0),skin=['#874624','#a15835','#703918','#ae6841'][i%4];
  const torso=box(0,1.06,0,.24,.5,.38,skin,body);torso.rotation.z=.19;
  shape(new T.CylinderGeometry(.21,.265,.4,7),i%5?'#fff1d2':'#d96237',0,.76,0,body);
  shape(head,skin,-.07,1.49,0,body).scale.set(.147,.193,.15);
  shape(head,i%3?'#38251c':'#ffe3aa',-.06,1.62,0,body).scale.set(.165,.105,.168);
  const legs=[];for(const sign of [-1,1]){legs.push(rod([0,.62,sign*.11],[.1,.06,sign*.13],.071,skin,body));rod([-.024,1.23,sign*.19],[-.34,1,sign*.07],.058,skin,body)}people.push({body,legs});
 }
 for(let i=0;i<6;i++)ropes.push(rod([0,0,0],[0,1,0],.017,dark,rig));
 const lane=box(0,-.01,0,1,.02,1,'#cfa96e');
 const guide=rod([0,0,0],[1,1,0],.028,dark,rig);
 const line=rod([0,0,0],[1,1,0],.028,dark,rig);const splitter=rod([0,0,0],[0,0,1],.06,bark,rig);
 let last;function paint(){renderer.render(scene,cam)}controls.addEventListener('change',paint);
 function aim(action){const narrow=host.clientWidth<600;let scale=narrow?1.48:1;let [p,t]=action==='crew'?[[24,11,21],[11,1.5,0]]:action==='top'?[[2,22,.1],[2,0,0]]:action==='close'?[[7,7,10],[-1,2.4,0]]:[[15,11,18],[2.6,2,0]];controls.target.set(...t);cam.position.copy(controls.target).addScaledVector(vec(...p).sub(controls.target),scale);controls.update();paint()}
 function size(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();paint()}
 size();new ResizeObserver(size).observe(host);aim('site');let pointer;
 renderer.domElement.addEventListener('pointerdown',e=>pointer=[e.clientX,e.clientY]);renderer.domElement.addEventListener('pointerup',e=>{if(!pointer||Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>5)return;const rect=renderer.domElement.getBoundingClientRect(),caster=new T.Raycaster();caster.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),cam);const hit=caster.intersectObjects(spots.filter(o=>o.visible),false)[0];if(hit)choose(hit.object.userData.id)});
 function update({rules,pos,placed,allowed,slot,empty,stroke,working,phase,finished}){
  const p=pads[slot],th=rules.timber/100;for(const rail of rails){rail.scale.y=rail.scale.z=th;rail.position.y=BEAM-th/2}span.scale.x=span.scale.y=th;span.position.y=BEAM+.09+th/2;
  rig.visible=true;gold.visible=!empty&&!finished;gold.position.set(pos.x,pos.y+.028,pos.z);bridge.position.x=pos.x;hook.position.z=pos.z;
  wheel.rotation.x=(pos.y*5);link(lift,[pos.x,top,pos.z],[pos.x,(empty?4.55:pos.y+H+.43),pos.z],.032);
  target.visible=!finished;target.position.set(p.x,p.y+.04,p.z);for(let i=0;i<stones.length;i++){stones[i].visible=placed.includes(i);spots[i].visible=!finished&&allowed.includes(i)}
  const {lanes,width}=footprint(rules);lane.scale.set(rules.laneLength,.02,width);lane.position.x=5.525+rules.laneLength/2;
  link(guide,[pos.x,top+.15,pos.z],[4.2,top+.15,0],.025);link(line,[4.2,top+.15,0],[5.1,1.02,0],.025);link(splitter,[5.1,1,-(lanes-1)*.41],[5.1,1,(lanes-1)*.41],.06);
  for(let i=0;i<6;i++){const rope=ropes[i],z=(i-(lanes-1)/2)*.82;rope.visible=i<lanes;const rows=Math.ceil((rules.crew-i)/lanes);if(rope.visible)link(rope,[5.1,1,z],[5.5+rows*.95+stroke,1,z],.018)}
  people.forEach(({body,legs},i)=>{body.visible=i<rules.crew;if(!body.visible)return;const walk=working?Math.sin(stroke*5+i*.55):0;body.position.set(6+Math.floor(i/lanes)*.95+stroke,.045+Math.abs(walk)*.025,(i%lanes-(lanes-1)/2)*.82);for(let k=0;k<2;k++){const s=k?1:-1;link(legs[k],[0,.64,s*.12],[s*(.12+.14*walk),.05,s*.12],.074)}});paint()
 }
 return {aim,update,toggle(){rig.visible=!rig.visible;paint()}};
}

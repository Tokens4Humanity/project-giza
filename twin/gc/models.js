import {arm,postZ,pinY,eyeY,eyeZ,stations,motion} from './carrier.js';
import {masonry} from './masonry.js';
// Named, articulated parts in metres. Shared by the viewer and the glTF exporter.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {inputs,trial,lever,line,pivot,short,long,lift,post,fairlead,eye} from './mechanics.js';
const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0), tau=Math.PI*2;
const warm=0xaf6336,light=0xcd8952,dark=0x77412b,hemp=0xd69d50,teal=0x17635d,
  limestone=0xe0c9a6,red=0xc65927,stone=0xcab596,granite=0x9d7062;
const caps=x=>Math.max(0,Math.min(1,x)), smooth=x=>caps(x)**2*(3-2*caps(x));
const vec=v=>v.isVector3?v:V(...v);
const shaded=(geo,wood=false)=>{
 const pos=geo.attributes.position,arr=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const a=wood? .84+.11*Math.sin(16*Math.atan2(x,z)+3*y)+.05*Math.cos(23*x+2*y):.88+.09*Math.sin(x*34+y*23+z*28)+.03*Math.sin(x*116+z*77);
  arr.push(a,a,a);
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(arr,3));return geo;
};
export function create(id,p=inputs(id),portable=false){
 const root=new T.Group();root.name='GC_'+id;
 const stats=trial(id,p),textures=new Map(),geos=new Map(),callbacks=[];
 const geo=(key,fn)=>{if(!geos.has(key))geos.set(key,fn());return geos.get(key)};
 const group=(owner,name,at=[0,0,0])=>{const o=new T.Group();o.name=name;o.position.copy(vec(at));owner.add(o);return o};
 function item(owner,name,shape,color,at=[0,0,0]){
   const key=color+'-'+!!shape.attributes.color;
   if(!textures.has(key))textures.set(key,new T.MeshStandardMaterial({color,roughness:.88,vertexColors:!!shape.attributes.color}));
   const o=new T.Mesh(shape,textures.get(key));o.position.copy(vec(at));o.name=name;o.castShadow=o.receiveShadow=true;owner.add(o);return o;
 }
 function box(owner,name,at,dim,color,round=.025){
   return item(owner,name,geo(['b',...dim,round].join(),()=>shaded(round?new RoundedBoxGeometry(...dim,1,Math.min(round,Math.min(...dim)/3)):new T.BoxGeometry(...dim))),color,at);
 }
 function beam(o,a,b,r){
   const aa=vec(a),bb=vec(b),d=bb.clone().sub(aa);
   o.position.lerpVectors(aa,bb,.5);o.scale.set(r,Math.max(d.length(),.00001),r);
   if(d.lengthSq()>1e-10)o.quaternion.setFromUnitVectors(Y,d.normalize());
 }
 function rod(owner,name,a,b,r,color=warm,kind='wood'){
   const shape=geo(kind,()=>kind==='wood'?shaded(new T.CylinderGeometry(.965,1,1,28,5),true):new T.CylinderGeometry(1,1,1,12));
   const o=item(owner,name,shape,color);beam(o,a,b,r);return o;
 }
 const cord=(parent,a,b,r=.028,col=red)=>rod(parent,'Tension_line',a,b,r,col,'cord');
 function ring(owner,at,axis,r,thick,c=teal){
   const o=item(owner,'Lashing',geo('ring'+[r,thick],()=>new T.TorusGeometry(r,thick,6,24)),c,at);
   o.quaternion.setFromUnitVectors(V(0,0,1),vec(axis).normalize());return o;
 }
 function wrap(owner,at,axis,r,n=5,col=teal){
   const dir=vec(axis).clone().normalize();
   for(let j=0;j<n;j++)ring(owner,vec(at).clone().addScaledVector(dir,(j-(n-1)/2)*.037),dir,r,.021,col);
 }
 function timberFrame(o,h=5.1,width=2.54,depth=2.15){
   const top=h+.27;
   for(const a of [-1,1])for(const b of [-1,1]){
     const foot=V(a*width,.02,b*depth),end=V(-a*.14,top,-b*.1);
     rod(o,'Splayed_leg',foot,end,.13,(a*b>0)?warm:light);
     const dir=end.clone().sub(foot);
     wrap(o,foot.clone().lerp(end,.043),dir,.128,4);
     wrap(o,foot.clone().lerp(end,.913),dir,.132,4,hemp);
     box(o,'Foot_pad',[a*width,.045,b*depth],[.56,.09,.43],dark);
   }
   wrap(o,[0,h-.08,0],Y,.24,7);
   for(const a of [-1,1]){
     rod(o,'Fulcrum',[post*a,pivot-.19,-1.55],[post*a,pivot-.19,1.55],.15,dark);
     rod(o,'Tie_beam',[-1.62,pivot-.32,1.2*a],[1.62,pivot-.32,1.2*a],.115,light);
     for(const b of [-1,1]){
       wrap(o,[post*a,pivot-.19,b*1.21],[0,0,1],.159,6);
       cord(o,[a*1.44,pivot-.4,b*1.2],[a*1.15,pivot+.07,b*1.02],.038,hemp);
     }
   }
 }
 function spindle(owner,x,z,r,sgn=1){
   const base=group(owner,'Drum_anchor',[x,0,z]);
   for(const b of [-1,1])box(base,'Anchor_skid',[.04,.086,b*.32],[1.15,.17,.19],dark);
   for(const b of [-1,1])box(base,'Anchor_plate',[b*.23,.19,0],[.19,.12,.87],light);
   const rotor=group(base,'Windlass');
   rod(rotor,'Spindle',[0,.12,0],[0,1.5,0],Math.max(.03,r-.019),warm);
   for(const y of [.265,.73,1.01,1.35])rod(rotor,'Hub',[0,y-.045,0],[0,y+.045,0],r+.082,dark);
   for(let i=0;i<10;i++)ring(rotor,[0,.314+i*.041,0],Y,r,.019,i%2?hemp:0xebbb76);
   rod(rotor,'Crossbar',[-3.04,1.18,0],[3.04,1.18,0],.097,light);
   for(const s of [-1,1]){
     wrap(rotor,[s*2.85,1.18,0],[1,0,0],.099,8,teal);
     wrap(rotor,[s*.22,1.18,0],[1,0,0],.1,4,dark);
     rod(rotor,'Handle_strut',[s*.98,1.12,0],[s*.06,.78,0],.042,warm);
   }
   wrap(rotor,[0,1.22,0],Y,Math.max(r+.05,.16),4);
   return dist=>rotor.rotation.y=sgn*dist/r;
 }
 function block(o,x,y,z,w,h,d,color=limestone){
   const obj=box(o,'Limestone',[x,y,z],[w,h,d],color,.041);
   return obj;
 }
 function plinth(o,x,y,z,n,m){
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)block(o,x+(i-(n-1)/2)*1.18,y-.18,z+(j-(m-1)/2)*.82,1.168,.36,.81,[0xe0cfb7,0xd3bea2,0xe9d9c0][(i+j*2)%3]);
 }
 function setLift(owner,drive=true){
   timberFrame(owner);
   plinth(owner,0,.36,0,3,4);
   const payload=group(owner,'Lifted_block');
   block(payload,0,0,0,1.28,.78,1.08,limestone);
   for(const a of [-1,1]){
     box(payload,'Spreader',[a*.33,.44,0],[.132,.115,1.49],light);
     for(const b of [-1,1])box(payload,'Sling_side',[a*.33,0,b*.558],[.082,.844,.041],teal,.01);
     for(const y of [-.395,.50])box(payload,'Sling',[a*.33,y,0],[.082,.04,1.17],teal,.01);
   }
   const sides=[];
   for(const s of [-1,1]){
     const arm=group(owner,'Compound_arm',[s*post,pivot,0]);
     for(const b of [-1,1]){
       rod(arm,'Lever',[s*-short,0,b*.47],[s*long,0,b*.47],.10,b>0?light:warm);
       for(const t of [-.79,.02,5.47])wrap(arm,[s*t,0,b*.47],[1,0,0],.105,5,t===.02?teal:dark);
     }
     rod(arm,'Outer_yoke',[s*long,0,-.7],[s*long,0,.7],.082,dark);
     rod(arm,'Hook_bar',[-s*short,0,-.67],[-s*short,0,.67],.075,dark);
     const slings=[-1,1].map(b=>cord(owner,[0,1,b],[0,2,b],.043,teal));
     const drop=cord(owner,[0,0,0],[0,1,0],.036);drop.name='Drive_drop';
     box(owner,'Fixed_guide',[s*fairlead,.135,0],[.62,.27,.54],dark);
     rod(owner,'Guide_pin',[s*fairlead,.28,-.35],[s*fairlead,.28,.35],.105,teal);
     let spin;
     if(drive){
       const r=p.radius/100;
       spin=spindle(owner,s*10.55,r,r,-s);
       cord(owner,[s*fairlead,eye,0],[s*10.55,eye,0],.036);
     }
     sides.push({s,arm,slings,drop,spin});
   }
   return q=>{
     let lo=-lift/2,hi=lift/2;
     for(let k=0;k<22;k++){const m=(lo+hi)/2;if(line(m)<q*line(lift/2))lo=m;else hi=m}
     const z=(lo+hi)/2,L=lever(z);
     payload.position.y=.78+z+lift/2;
     for(const {s,arm,slings,drop,spin} of sides){
       arm.rotation.z=-s*Math.asin(z/short);
       beam(drop,[s*L.x,L.y,0],[s*fairlead,eye,0],.036);
       spin?.(line(z));
       slings.forEach((sl,i)=>beam(sl,[s*L.inner,pivot+z,(2*i-1)*.47],[s*.33,payload.position.y+.49,(2*i-1)*.47],.043));
     }
   };
 }
 if(id==='lift')callbacks.push(setLift(root));
 if(id==='haul'||id==='ramp'){
   const track=group(root,'Road');track.rotation.z=(p.grade||0)*Math.PI/180;
   if(p.grade){
     const a=track.rotation.z,low=-7*Math.sin(a)-.32*Math.cos(a);
     // A cutaway of the tapered fill below the track, on a level datum.
     for(const [x0,x1,bottom,width,center] of [[-7,7,-.32,2.65,0],[-7,7,-.278,.48,-1.55],[-7,7,-.278,.48,1.55],[.55,7.05,-.35,1.54,2.56],[.55,7.05,-.35,1.54,-2.56]]){
       const pt=x=>[x*Math.cos(a)-bottom*Math.sin(a),x*Math.sin(a)+bottom*Math.cos(a)];
       const [x,y]=pt(x0),[u,v]=pt(x1),shape=new T.Shape();
       shape.moveTo(x,low);shape.lineTo(u,low);shape.lineTo(u,v);shape.lineTo(x,y);shape.closePath();
       item(root,'Ramp_fill',geo('slope'+[x0,x1,width],()=>new T.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false})),0xd6c4a8,[0,0,center-width/2]);
     }
   }
   const r=p.radius/100, spin=spindle(track,3.8,r,r,-1);
   for(let i=0;i<14;i++){
     const x=-6.5+i;
     for(const s of [-1,1])box(track,'Edge_stone',[x,-.14,s*1.55],[.98,.275,.48],stone);
   }
   box(track,'Compacted_track',[0,-.16,0],[14,.32,2.65],0xdac6a7);
   for(const s of [-1,1])box(track,'Drum_platform',[3.8,-.25,s*2.56],[6.5,.20,1.54],stone);
   for(const s of [-1,1])box(track,'Operator_path',[3.8,-.077,s*2.33],[6.5,.15,2],0xe8d8bc);
   const sled=group(track,'Loaded_sled');
   for(const s of [-1,1]){
     box(sled,'Runner',[0,.092,s*.56],[2.5,.18,.16],dark);
     rod(sled,'Runner_nose',[1.18,.09,s*.56],[1.44,.32,s*.56],.089,warm);
     cord(sled,[1.34,.26,s*.56],[1.94,.32,0],.03,hemp);
   }
   for(let k=0;k<8;k++)box(sled,'Cross_plank',[-.98+k*.28,.23,0],[.26,.105,1.64],light);
   block(sled,0,.685,0,1.52,.8,1.14);
   for(const s of [-1,1]){
     box(sled,'Binding',[s*.45,1.09,0],[.085,.04,1.21],teal);
     for(const b of [-1,1])box(sled,'Binding',[s*.45,.67,b*.582],[.085,.88,.04],teal);
   }
   const lead=cord(track,[0,0,0],[1,0,0],.034);
   callbacks.push(q=>{const d=3*q;sled.position.x=-5.15+d;beam(lead,[sled.position.x+1.94,.32,0],[3.8,.32,0],.034);spin(d)});
 }
 if(id==='carrier'){
   const timber=0x875032,rail=0x653a28,bindings=0x344044,pin=0xc28648;
   const stone=group(root,'Granite_load'),links=[];
   box(stone,'Granite',[0,.773,0],[10.45,1.43,1.49],0x777980,.03);
   for(const s of [-1,1]){
     const z=s*postZ;
     box(root,'Runner',[0,.054,z],[10.05,.108,.41],rail,.012);
     for(const y of [.42,1.01])box(root,'Frame_rail',[0,y,z+s*.183],[9.78,.174,.146],timber,.015);
     for(const x of stations){
       box(root,'Upright',[x,(pinY-.20)/2+.05,z],[.264,pinY-.20,.254],timber,.02);
       box(root,'Fulcrum_seat',[x,pinY-.175,z],[.46,.13,.36],rail,.012);
       for(const offset of [-.146,.146]){
         box(root,'Pivot_cheek',[x+offset,pinY,z],[.077,.45,.32],timber,.017);
         rod(root,'Pin_cap',[x+offset-.05,pinY,z],[x+offset+.05,pinY,z],.086,rail,'pin');
       }
       rod(root,'Axle',[x-.216,pinY,z],[x+.216,pinY,z],.063,pin,'pin');
       const lever=group(root,'Lever',[x,pinY,z]);
       box(lever,'Timber_arm',[0,0,s*arm*(p.ratio-1)/2],[.19,.184,arm*(p.ratio+1)],timber,.014);
       rod(lever,'Sling_pin',[-.134,0,-s*arm],[.134,0,-s*arm],.05,pin,'pin');
       const rope=cord(root,[0,0,0],[0,1,0],.033,bindings);
       links.push({s,z,x,lever,rope});
     }
   }
   for(const x of stations){
     for(let k=-2;k<=2;k++){
       const xx=x+k*.044;
       for(const z of [-.765,.765])cord(stone,[xx,.035,z],[xx,eyeY,z],.020,bindings);
       for(const y of [.035,eyeY])cord(stone,[xx,y,-.765],[xx,y,.765],.020,bindings);
     }
     for(const s of [-1,1])rod(stone,'Sling_eye',[x-.145,eyeY,s*eyeZ],[x+.145,eyeY,s*eyeZ],.044,bindings,'pin');
   }
   callbacks.push(q=>{
     const state=motion(q,p);
     stone.position.y=state.rise;
     for(const {s,x,lever,rope} of links){
       lever.rotation.x=-s*state.angle;
       beam(rope,[x,state.y,s*state.z],[x,eyeY+state.rise,s*eyeZ],.033);
     }
   });
 }
 if(id==='quarry'){
   const d=p.depth/100;
   for(const s of [-1,1])for(let n=0;n<3;n++)block(root,s*(1.41+n*1.405),.54,-d/2,1.395,1.08,d,stone);
   for(let i=-3;i<=3;i++)block(root,i*1.406,.54,-d-.63,1.396,1.08,1.23,limestone);
   box(root,'Quarry_bed',[0,.14,.22*d],[9.85,.28,2.44*d],stone);
   const cut=block(root,0,.682,-d/2,1.4,.8,d,0xf0cd91);
   const wedges=group(root,'Wedge_line');
   for(let i=-2;i<=2;i++){
     const pin=item(wedges,'Wedge',geo('wedge',()=>new T.CylinderGeometry(.075,.015,.33,4)),warm,[i*.265,1.24,-d-.01]);
     pin.rotation.y=Math.PI/4;
   }
   box(root,'Proposed_split',[0,1.09,-d],[1.39,.018,.019],red);
   callbacks.push(q=>{wedges.position.y=-.19*smooth(q*2);cut.position.z=-d/2+1.32*d*smooth(2*q-1)});
 }
 if(id==='core')masonry(root,p,portable,geo,item,group,callbacks);
 const names=new Map();root.traverse(o=>{const name=o.name,n=names.get(name)||0;names.set(name,n+1);if(n)o.name+='_'.concat(n)});
 root.userData={credit:'Gabriel Correa Soares · GC / Project Giza',experiment:id,inputs:p,results:stats,meaning:'Requested motion only. Unvalidated equipment, not evidence of use.'};
 const pose=q=>{for(const fn of callbacks)fn(caps(q));root.updateMatrixWorld(true)};
 pose(0);
 return {root,pose,stats,dispose:()=>{root.traverse(o=>{if(o.isInstancedMesh)o.dispose()});geos.forEach(g=>g.dispose());textures.forEach(m=>m.dispose())}};
}

import * as T from 'three';
const V=(...p)=>new T.Vector3(...p),H=73.3;
export function drawCharter(w,nodes,root,box,line){
 const k=w.model,s=w.stats,wood=0x79402a,cream=0xc99965,sea=0x228a99,slate=0x4c544d;
 const cargo=w.bodies.get('load').p;
 const route=w.route,bank=route.find(l=>l.mode==='bank');
 if(k==='C'){
  for(const [id,m] of nodes){const a=w.bodies.get(id).a;if(a.kind==='course'){
   m.visible=false;const half=a.d[0]/2;
   box(V(57.575,a.p[1],57.575+(half+24)/2),[2*half,.733,half-24],cream);
  }}
  for(const l of route){if(l.name==='Terrace delivery')continue;
   line(l.a,l.b,2,.16,sea);if(l.mode==='turn')box(l.a,[4,.2,4],wood);
   const high=V(0,2.2,0),back=l.mode==='turn'?V(1,0,0):V(0,0,1);
   line(l.a.clone().add(high),l.b.clone().add(high),2.4,.23,cream);
   for(let t=0;t<l.len;t+=4){const p=l.a.clone().lerp(l.b,t/l.len).add(back);box(p.add(V(0,1,0)),[.32,2.2,.32],wood)}
  }
  return ()=>{};
 }
 const {a,b,width}=bank;
 line(a,b,width,.22,cream);
 for(let i=0;i<48;i++){const p=a.clone().lerp(b,(i+.5)/48),h=p.y+H;box(V(p.x,-H+h/2-.11,p.z),[(b.x-a.x)/48,h,width],0xa37653)}
 const offset=(p,z,y=.17)=>p.clone().add(V(0,y,z));
 for(const z of [-width/2,width/2])line(offset(a,z),offset(b,z).lerp(offset(a,z),2/bank.len),.17,.34,wood);
 if(k==='E'){
  const start=offset(a,1.95),end=offset(b,1.95);line(start,end,1.5,.25,slate);
  const stone=box(start,[1.55,1.12,1.32],0x6b716e);
  box(offset(b,1,1),[.44,2.2,3.8],wood);
  const ropes=[0,1].map(()=>box(a,[1,1,1],wood));
  return ()=>{stone.position.copy(start).lerp(end,s.ballast).y+=.67;
   ropes.forEach((o,i)=>{const e=offset(b,i?1.95:0,1.8),p=i?stone.position:cargo;o.position.copy(e).lerp(p,.5);o.scale.set(.06,e.distanceTo(p),.06);o.quaternion.setFromUnitVectors(V(0,1,0),e.sub(p).normalize());o.visible=i===1||w.state==='Coupled descent'})};
 }
 if(k==='F'){
  const f=w.water.s,origin=offset(a,-4,0),n=f.sections.length;
  const paint=f.sections.map((_,i)=>line(offset(a.clone().lerp(b,i/n),0,.134),offset(a.clone().lerp(b,(i+1)/n),0,.134),2.83,.018,0x654835));
  const pos=(x,y,z)=>origin.clone().add(V(x,y,z));
  box(pos(0,.06,0),[4.3,.12,1.3],slate);
  for(const side of [-1,1]){
   box(pos(0,.69,side*.565),[4.26,1.14,.13],wood);box(pos(side*2.065,.69,0),[.13,1.14,1],wood);
  }
  const fluid=box(pos(0,.62,0),[4,1,1],sea);
  const hands=f.workers.map(()=>{const actor=new T.Group();root.add(actor);
   box(V(0,.7,0),[.38,1.4,.4],0xffe2b1,actor);box(V(0,1.55,0),[.28,.3,.28],wood,actor);
   const jar=box(V(0,1,.34),[.24,.32,.24],0xbf572a,actor);return {actor,jar}});
  return ()=>{const h=f.tank/4000;fluid.visible=h>0;fluid.scale.y=h;fluid.position.y=origin.y+.12+h/2;
   paint.forEach((o,i)=>{o.visible=f.sections[i]>.001;o.scale.z=f.sections[i]>1?2.83:1.41});
   hands.forEach(({actor,jar},i)=>{const u=f.workers[i];actor.visible=u.state!=='waiting';jar.visible=u.jar>0;
    const lane=u.jar>0?-.82:.84;actor.position.copy(a).lerp(b,u.position).add(V(0,.15,-3.2+(u.path||0)*(3.2+lane)))});
  };
 }
 for(const l of route)if(l.mode==='index'){
  const mid=l.b.clone(),height=Math.max(.42,mid.y-Math.max(-H,mid.x*H/57.575)+.7);
  box(mid.clone().add(V(0,-height/2,0)),[l.len+.02,height,4.8],cream);
  box(mid.clone().add(V(0,-.04,-2.2)),[l.len,.08,.28],wood);
 }
 const platform=route.find(l=>l.mode==='transfer');if(platform){for(const a of [platform.a,platform.b])for(const dx of [-1.7,1.7])box(a.clone().add(V(dx,-3,0)),[.32,6,.32],wood);for(let i=0;i<20;i++)box(platform.a.clone().lerp(platform.b,i/19).add(V(0,-.12,0)),[4,.2,.23],wood)}
 if(!platform)box(b.clone().add(V(.02,-1,0)),[1.92,1.98,4.8],cream);
 const jack=new T.Group();root.add(jack);const arms=[],posts=[];
 box(V(0,-.08,0),[1.8,.16,1.5],wood,jack);
 for(const dx of [-.59,.59]){
  posts.push(box(V(dx,-.8,-1),[.22,.7,.36],wood,jack));
  for(let i=0;i<4;i++)box(V(dx,-.55+i*.12,-1),[.34,.108,.65],i%2?cream:wood,jack);
  const lever=new T.Group();jack.add(lever);lever.position.set(dx,-.19,-1);arms.push(lever);
  box(V(0,0,(1-s.ratio)/2),[.18,.16,s.ratio+1],wood,lever);
 }
 const first=route.find(l=>l.mode==='jack');
 return ()=>{jack.position.copy(w.segment>=route.indexOf(first)?cargo.clone().add(V(0,-.45,0)):first.a);const seg=route[w.segment];const t=seg?.mode==='jack'?Math.max(.2,jack.position.y-seg.a.y):.2;
  posts.forEach(o=>{o.scale.y=t;o.position.y=-t/2-.1});
  jack.visible=w.segment!==route.length-1;arms.forEach(o=>o.rotation.x=-Math.asin(s.stroke*s.bite))};
}

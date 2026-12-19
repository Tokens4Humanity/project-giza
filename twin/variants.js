// T-006: reduced-order guided screens. Not independent V002 submissions.
import {Vector3,Quaternion} from 'three';
import {H,dt} from './ascent.js';
import {X,Z,TX} from './delivery.js';
import {terrain} from './workshop.js';
const V=(x,y,z)=>new Vector3(x,y,z),Y=V(0,1,0),edge=Z/H;
import {charters,design,operator} from './charters.js';
export const variants={...charters,
 B:{title:'B · Spiralists',name:'Four recessed edge ramps',url:'https://www.nature.com/articles/s40494-026-02405-x',detail:'Roig’s edge-integrated ramps leave perimeter masonry out during building, then backfill it. One active load on four open routes. Not a four-crew throughput test.',assumptions:'Default 7° uphill grade, 3.8 m width, corners with 30 s assumed handling. The centerline follows the shrinking faces; no corner swept-volume, traffic or backfilling check.'},
 J:{title:'J · Human ballast',name:'Human counterweight elevator',url:'https://www.youtube.com/watch?v=iqQ8Q9_rliI',detail:'People descend on a second carriage to raise the stone. Distinct from E’s dry control. The video describes a miniature, not a validated full-size machine.',assumptions:'Our variant: opposing faces, 1:1 line over fixed guides, two 200 kg carriages, 70 kg per rider. Two rider crews are staged above. Only the boarded crew supplies ballast; separate haul crews are ready at both ends. Climbing energy is charged outside the delivery clock. Braking, safe seating, line strength and crew access remain untested.'},
 K:{title:'K · Shaft lift',name:'Water-fed float shaft',url:'https://doi.org/10.1371/journal.pone.0306690',detail:'A buried inlet feeds a shaft under the pyramid. A loaded float rises only if the water source has sufficient head. This adapts a proposal for Djoser at Saqqara, not evidence at Giza.',assumptions:'Assumed base passage, isolated lift chamber, 16 m² shaft, 500 m² supply basin, 1,000 kg sealed float. Head measured above the starting pool. No leakage, recovery, gates or replenishment modeled.'}
};
export function spiral(angle=7){
 const grade=Math.tan(angle*Math.PI/180),slope=grade/Math.sqrt(1-(edge*grade)**2),inset=1.9;
 // On the first face x advances inward with height and z grows toward the next corner.
 let y=0,half=2*Z-inset;const points=[V(Z-half,-H,Z-half)];
 for(let i=0;y<H-1e-6;i++){
  const h=Math.min(H-y,2*half*slope/(1+slope*edge));
  const next=V(-half+edge*h,y+h-H,-half+h/slope).applyAxisAngle(Y,i*Math.PI/2).add(V(Z,0,Z));
  points.push(next);half-=edge*h;y+=h;
 }
 return Array.from({length:4},(_,i)=>points.map(p=>p.clone().sub(V(Z,0,Z)).applyAxisAngle(Y,i*Math.PI/2).add(V(Z,0,Z))));
}
export function variant(k,r,{angle=7,post=.08,head=0,riders=60,...opts}={}){
 const {g,mu,crew,power,effort}=r,cap=crew*Math.min(effort,.55*70*g),watts=crew*power;
 const p=V(X,-H+.45,Z),v=V(0,0,0),load={a:{id:'load',kind:'stone',d:[1.3,.9,1.1]},p,v,q:new Quaternion()};
 const w={model:k,bodies:new Map(),pools:[],cables:[],events:[],tasks:[],time:0,work:0,state:'Ready',stats:{},done:false,log:[],remove(){},act(a){if(a.op!=='release')throw Error('Guided trial: change assumptions and restart.');end('Stopped by judge')},observe(){return {water:w.water?.s,id:k,time:w.time,work:w.work,rules:{...r},inputs:{angle,post,head,riders},stats:{...w.stats},state:w.state,bodies:[{id:'load',mass:2500,position:p.toArray(),velocity:v.toArray()}]}}};
 terrain().filter(a=>a.kind!=='seat').forEach((a,i)=>{a.id='@'+i;w.bodies.set(a.id,{a,p:new Vector3(...a.p),q:new Quaternion()})});w.bodies.set('load',load);
 const route=[];let start=p.clone().addScaledVector(Y,-.45),distance=0,index=0,wait=0;
 function leg(b,name,mode='haul'){const d=b.clone().sub(start),len=d.length();if(len>.001)route.push({a:start.clone(),b:b.clone(),len,dir:d.normalize(),name,mode});start=b.clone()}
 if(charters[k]){w.route=route;design(w,k,r,opts);w.step=operator(w,r,end);return w}
 const info=w.stats;
 if(k==='B'){
  w.lanes=spiral(angle);const [path]=w.lanes;
  leg(V(X,-H,path[0].z),'Approach corner');leg(path[0],'Enter recessed lane');
  path.slice(1).forEach((b,i)=>leg(b,`Face ${i+1} · ${angle}°`,'edge'));
  info.lane_m=route.filter(s=>s.mode==='edge').reduce((t,s)=>t+s.len,0);info.turns=path.length-2;
 }else if(k==='J'){
  if(!Number.isInteger(riders)||riders<1||riders>60)throw Error('Rider capacity is 60');
  leg(V(-Z,-H,Z),'Ground crew · stage at rails');leg(V(0,0,Z),'Team 1 descends · team 2 ready','balance');
  const beta=Math.atan2(H,Z),sn=Math.sin(beta),cs=Math.cos(beta),ratio=Math.exp(2*beta*post);
  const need=2700*g*(sn+mu*cs)*ratio,per=g*(sn-mu*cs);
  Object.assign(info,{riders,standby:riders,haulCrew:crew,minRiders:Math.floor((need/per-200)/70)+1,reset_J:riders*70*g*H,staged_J:(riders*2+crew)*70*g*H,margin_N:(riders*70+200)*per-need,ratio});
  w.fraction=0;w.log.push(`${riders} aboard · ${riders} in reserve`);
 }else{
  leg(V(Z,-H,Z),'Grade-level access tunnel');leg(V(Z,0,Z),'Fill shaft','water');
  Object.assign(info,{supply_m:head,required_m:H*(1+16/500),water_m3:0,displacement_m3:3.5});w.level=0;
 }
 leg(V(TX,0,Z),k==='J'?'Terrace crew · haul to target':'Haul onto terrace');w.route=route;
 function end(reason){w.state=reason;w.done=true;v.setScalar(0);w.log.push(reason)}
 function finish(s){p.copy(s.b).y+=.45;v.setScalar(0);distance=0;index++;if(index===route.length)return end('At target · guided');wait=k==='J'?0:s.mode==='edge'?30:10}
 w.step=()=>{
  if(w.done)return;w.time+=dt;const s=route[index];
  if(wait>0){w.state='Stop & re-rig';wait-=dt;return}
  if(w.log.at(-1)!==s.name)w.log.push(s.name);w.state=s.name
  let rate=0;
  if(s.mode==='balance'){
   if(info.margin_N<=0)return end(`Stalled · need ${info.minRiders} riders`);
   if(!distance)w.work+=info.reset_J;
   const a=info.margin_N/(2700*info.ratio+riders*70+200);
   rate=Math.min(.35,v.length()+a*dt,Math.sqrt(.6*(s.len-distance)));
   w.fraction=Math.min(1,(distance+rate*dt)/s.len);
  }else if(s.mode==='water'){
   const dh=head-distance*(1+16/500);
   if(dh<1e-7)return end('Stopped · water levels equal');
   rate=Math.min(.62*.12*Math.sqrt(2*g*dh)/16,dh/(1+16/500)/dt);
   w.level=Math.min(H,distance+rate*dt);info.water_m3=w.level*16;
  }else{
   const force=2500*g*(s.dir.y+mu*Math.hypot(s.dir.x,s.dir.z));info.pull_N=force;
   if(force>=cap)return end('Stalled · crew force');
   rate=Math.min(.65,watts/force);w.work+=force*Math.min(s.len-distance,rate*dt);
  }
  distance+=rate*dt;p.copy(s.a).addScaledVector(s.dir,distance).y+=.45;v.copy(s.dir).multiplyScalar(rate);
  if(distance>=s.len-1e-7)finish(s);
 };
 return w;
}

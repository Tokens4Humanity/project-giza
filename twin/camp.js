// Construction orders are identical for player, foreman and external controller.
// Map coordinates are meters in the existing Bullet field (ground y = -73.3).
import {World,defaults,dt} from './workshop.js';
import {delivery,progress,referee} from './delivery.js';
import {Vector3} from 'three';
const Y=-73.3, hands=8, stepTicks=12;
const check=(ok,message)=>{if(!ok)throw Error(message)};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const inside=([x,z])=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-91&&x<=-59&&z>=40&&z<=75;
const center=b=>[b.p.x,b.p.z];
export const tools={
 beam:{kind:'wood',d:[3,.25,.25],wood:1},plank:{kind:'plank',d:[2.6,.10,1.04],wood:1},
 log:{kind:'roller',d:[.30,.30,2],wood:1},chock:{kind:'wood',d:[.35,.24,1.4],wood:1},
 tank:{kind:'water',d:[1,.72,1],water:720},
 bank:{kind:'ramp',d:[3,.36,2.4],earth:1.296},pad:{kind:'fill',d:[2,.36,2.4],earth:1.728}
};
const extent=(d,yaw)=>Math.abs(Math.round(yaw/(Math.PI/2)))%2?[d[2],d[0]]:[d[0],d[2]];
const overlap=(a,b,margin=0)=>a.at.every((x,i)=>Math.abs(x-b.at[i])<(a.size[i]+b.size[i])/2+margin-1e-5);
const yards=[{at:[-83,54],size:[3.6,4]},{at:[-83,61],size:[3.6,4]}];
function bounds(b){
 const d=b.a.d,q=b.q,axes=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)].map(v=>v.applyQuaternion(q));
 const width=key=>axes.reduce((s,v,i)=>s+Math.abs(v[key])*d[i],0);
 return {at:center(b),size:[width('x'),width('z')],top:b.p.y-Y+width('y')/2,kind:b.a.kind};
}
// 1 m grid; pathfinding is for formation centers, not individual pedestrians.
export function path(from,to,obstacles){
 const start=from.map(Math.round),target=to.map(Math.round),queue=[start],prev=new Map([[String(start),null]]);
 const tile={at:start,size:[1.55,1.55]};let best=start;
 for(let i=0;i<queue.length;i++){
  const p=queue[i];if(dist(p,to)<dist(best,to))best=p;
  if(String(p)===String(target)){best=p;break}
  for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const n=[p[0]+dx,p[1]+dz];tile.at=n;
   if(!inside(n)||prev.has(String(n))||obstacles.some(b=>overlap(tile,b)))continue;
   prev.set(String(n),p);queue.push(n);
  }
 }
 if(dist(best,to)>2.6)throw Error('No accessible work position');
 const result=[];for(let p=best;prev.get(String(p));p=prev.get(String(p)))result.unshift(p);return result;
}
const clean=n=>Math.round(n*1000)/1000;
export function camp(A){
 const world=new World(A,defaults);world.act(delivery('blank')[0]);
 const stone=world.get('load'),units=Array.from({length:6},(_,i)=>({id:i+1,at:[-77+3*(i%3),51+12*Math.floor(i/3)],state:'Idle',queue:[],job:null,route:[]}));
 const supply={wood:24,earth:12,rope:24,water:2880},events=[],log=[],works=[],judge={};
 let clock=0,serial=0,haul=null,auto=false,phase='Ready · select a crew and tool',finished=false,reason='',stage=0;
 function record(text,order){events.push({at:clock,text,order});log.push(text);if(log.length>6)log.shift();phase=text}
 const obstacles=()=>[...yards,...[...world.bodies.values()].filter(b=>!b.a.id.startsWith('@')).map(bounds)];
 const idle=u=>!u.job&&!u.queue.length;
 const depot=u=>[-80+2*Math.floor((u.id-1)/3),53+4*((u.id-1)%3)];
 function stop(){
  auto=false;haul=null;
  for(const u of units){for(const a of u.queue){if(a.cost)refund(a);a.cancelled=true}
   // On-site materials left behind are not returned to stock for free.
   if(u.job){u.job.cancelled=true;if(u.state==='Collect'&&!u.job.started)refund(u.job)}
   u.queue=[];u.route=[];u.job=null;u.state='Idle';u.payload=0;
  }
  record('Halt · crews released, loose bodies still move')
 }
 function refund(a){if(!a.cost)return;for(const [k,n] of Object.entries(a.cost))supply[k]+=n;a.cost=null}
 function order(cmd,agent=false){
  check(!finished,'Trial finished');check(cmd&&typeof cmd.op==='string','Order required');
  const {op,crew=1,x,z,turn=0}=cmd;
  if(!agent&&op==='stop'){stop();events.push({at:clock,order:cmd});return}
  if(!agent&&op==='foreman'){check(units.every(idle)&&!haul,'Finish current work or halt first');auto=true;stage=0;record('Foreman · survey and stage a short haul');return}
  if(!agent&&op==='swap'){check(Number.isInteger(crew)&&units[crew-1],'Invalid crew');record(`Crew ${crew} · relief in place, orders retained`,cmd);return}
  check(!auto||agent,'Halt foreman before manual orders');check(!haul,'Halt the pull before changing tasks');
  const at=[x,z];check(inside(at),'Choose open ground in the staging area');
  check(Number.isInteger(crew)&&crew>=1&&crew<=6,'Select crew 1–6');
  const u=units[crew-1];check(u.queue.length<12,'Crew queue full');
  if(op==='haul'){
   const count=cmd.groups??6;check(Number.isInteger(count)&&count>=1&&count<=6,'Select 1–6 crews');
   check(units.every(idle),'Finish construction before hauling');
   const use=Array.from({length:count},(_,i)=>units[(crew-1+i)%units.length]),p=center(stone),len=dist(p,at);check(len>=.5&&len<=supply.rope,'Haul distance must be 0.5–24 m');
   const dir=[(x-p[0])/len,(z-p[1])/len];
   // Form two files ahead of the load. Reserve ground for the entire pull.
   const plans=use.map(({at:here},i)=>{
    const lead=3+2.6*Math.floor(i/2),side=(i%2?1:-1)*1.75;
    const offset=[dir[0]*lead-dir[1]*side,dir[1]*lead+dir[0]*side];
    const pos=p.map((n,j)=>n+offset[j]);check(inside(pos)&&inside(at.map((n,j)=>n+offset[j])),'Insufficient room for pull crews');
    return {offset,route:path(here,pos,obstacles())};
   });
   haul={use,at,dir,started:false,stall:0};use.forEach((q,i)=>{q.route=plans[i].route;q.offset=plans[i].offset;q.state='Muster'});
   record(`Muster ${hands*count} · rope haul`,cmd);return;
  }
  const task={id:++serial,op,at,crew};
  if(op==='press'){
   const b=[...world.bodies.values()].filter(b=>b.mass&&b!==stone&&overlap(bounds(b),{at,size:[.15,.15]})).sort((a,b)=>b.p.y-a.p.y)[0];
   check(b,'Click the end of a placed timber');
   const offset=new Vector3(x-b.p.x,0,z-b.p.z).applyQuaternion(b.q.clone().invert());
   for(const [i,axis] of ['x','y','z'].entries())offset[axis]=Math.max(-b.a.d[i]/2,Math.min(b.a.d[i]/2,offset[axis]));
   task.body=b;task.offset=offset;task.timer=30;u.queue.push(task);record(`Crew ${crew} · press ${b.a.id}`,cmd);return;
  }
  if(op!=='move'){
   check(Object.hasOwn(tools,op)&&Number.isInteger(turn)&&turn>=0&&turn<4,'Unknown tool or orientation');
   const t=tools[op],yaw=turn*Math.PI/2,size=t.water?[1.28,1.28]:extent(t.d,yaw);
   check(!t.water||turn===0,'Cistern needs 0°');
   Object.assign(task,{size,yaw,t,cost:t.water?{water:t.water,earth:.6384}:t.wood?{wood:t.wood}:{earth:t.earth}});
   check(x+size[0]/2<=-57.575&&!yards.some(o=>overlap(o,task,.4)),'Site intersects pyramid or depot');
   check(!works.some(a=>!a.done&&!a.cancelled&&overlap(task,a)),'Site reserved by another order');
   check(!overlap(task,bounds(stone),.04),'Cannot build through the payload');
   for(const [key,n] of Object.entries(task.cost))check(supply[key]>=n,'Insufficient '+key);
   for(const [key,n] of Object.entries(task.cost))supply[key]-=n;
   task.trips=t.water?16:t.earth?Math.ceil(t.earth*1600/(hands*20)):1;works.push(task);
  }
  u.queue.push(task);record(`Crew ${crew} · ${op} queued`,cmd)
 }
 function go(u,to,state){u.route=path(u.at,to,obstacles());u.state=state}
 function walk(u,speed){const dest=u.route[0];if(!dest)return true;
  const len=dist(u.at,dest);if(len<=speed*.1){u.at=dest;u.route.shift()}else u.at=u.at.map((n,i)=>n+(dest[i]-n)*speed*.1/len);return false}
 function place(j){
  const {t,at,yaw}=j;const under=obstacles().slice(2).filter(b=>overlap(b,j));
  check(!under.some(b=>b.kind==='ramp'||b.kind==='stone')&&(!t.earth||!under.length),'Occupied or sloping site');
  const surface=Math.max(0,...under.map(b=>b.top));check(surface+t.d[1]<=1.8,'Beyond hand placement height');
  if(t.water){check(!under.length,'Tank needs clear ground');world.act({op:'part',kind:'water',id:'built'+j.id,d:t.d,p:[at[0],Y+.36,at[1]],rim:1});world.work+=720*defaults.g*.36;record(`Crew ${j.crew} · 720 L contained`);return}
  const m=t.earth?1600*t.earth:560*t.d[0]*t.d[1]*t.d[2]*(t.kind==='roller'?Math.PI/4:1);
  world.work+=m*defaults.g*(surface+t.d[1]/2);
  world.act({op:'part',kind:t.kind,id:'built'+j.id,d:t.d,p:[at[0],Y+surface+t.d[1]/2+(t.earth?0:.015),at[1]],rot:[0,yaw,0]});
  record(`Crew ${j.crew} · ${j.op} set · ${j.id}`)
 }
 function processCrew(u){
  if(!u.job){if(!u.queue.length)return;const j=u.job=u.queue.shift();
   if(j.op==='press')go(u,j.at,'Reach');else if(j.op==='move')go(u,j.at,'Move');else go(u,depot(u),'Collect');return}
  const j=u.job;if(!walk(u,u.payload ? .85 : 1.35))return;
  if(u.state==='Reach'){u.state='Press';return}
  if(u.state==='Press'){if(--j.timer>0)return}
  if(u.state==='Collect'){
   // Work from the side, never drop the part on the delivering formation.
   const axis=j.size[0]>=j.size[1]?1:0,side=u.id%2?1:-1;
   const stand=[...j.at];stand[axis]+=side*(j.size[axis]/2+1.22);
   u.route=path(u.at,stand,[...obstacles(),j]);j.started=true;u.payload=1;u.state='Carry';return
  }
  if(u.state==='Carry'){u.state='Build';u.payload=0;u.timer=j.t.earth?24:45;return}
  if(u.state==='Build'){
   if(--u.timer>0)return;
   if(--j.trips>0){go(u,depot(u),'Collect');return}place(j);
  }
  j.done=true;u.job=null;u.state='Idle';
 }
 function commandAI(){
  if(stage===0){
   // An optional local foreman probes the face. It gets no free tools.
   const [x,z]=center(stone);for(let i=0;i<4;i++)order({op:'log',crew:i+1,x:x-1.25-.72*i,z,turn:0},true);
   stage=1;
  }else if(stage===1&&units.every(idle)&&!haul){
   const [x,z]=center(stone);order({op:'haul',x:x-5,z,groups:6},true);stage=2;
  }else if(stage===2&&!haul){auto=false;record(`Probe ended · rise ${progress(world).rise.toFixed(2)} m · no delivery credited`)}
 }
 function dispatch(){
  if(auto)try{commandAI()}catch(e){auto=false;record('Foreman blocked · '+e.message)}
  if(haul){
   if(!haul.started){let ready=true;for(const u of haul.use)if(!walk(u,1.35))ready=false;
    if(ready){haul.started=true;for(const u of haul.use)u.state='Haul';record('Pulling · '+haul.use.length*hands+' workers')}return}
   const p=center(stone),miss=dist(p,haul.at);haul.stall=stone.v.length()<.015?haul.stall+1:0;
   if(miss<.18||haul.stall>60||dist(haul.at,p)>supply.rope){
    for(const u of haul.use)u.state='Idle';record(miss<.18?'Haul released':'Stalled · release ropes');haul=null;return}
   for(const u of haul.use){const desired=p.map((n,i)=>n+u.offset[i]);const d=dist(u.at,desired);u.at=u.at.map((n,i)=>n+(desired[i]-n)*Math.min(1,.11/Math.max(.001,d)))}
  }else for(const u of units)try{processCrew(u)}catch(e){if(u.job){if(u.state==='Collect'&&!u.job.started)refund(u.job);u.job.cancelled=true}u.job=null;u.payload=0;u.state='Idle';record('Blocked · '+e.message)}
 }
 const force=new Vector3(),zero=new Vector3();
 function step(){if(clock++%stepTicks===0)dispatch();
  if(haul?.started){const p=center(stone),count=hands*haul.use.length;
   force.set(haul.at[0]-p[0],0,haul.at[1]-p[1]);const len=force.length();force.normalize();const speed=stone.v.dot(force);
   // Count only taut forward pulls, projected onto the commanded axis.
   const effective=hands*haul.use.reduce((sum,u)=>{const d=dist(u.at,p);return d<.5||d>supply.rope?sum:sum+Math.max(0,((u.at[0]-p[0])*force.x+(u.at[1]-p[1])*force.z)/d)},0);
   const mag=Math.min(effective*defaults.effort,count*defaults.power/Math.max(.05,Math.abs(speed)),Math.max(0,(Math.min(.58,len)-speed)*48000));
   world.force(stone,force.multiplyScalar(mag),zero);world.work+=Math.max(0,mag*speed)*dt;
  }
  for(const u of units)if(u.state==='Press'){
   const b=u.job.body,off=u.job.offset.clone().applyQuaternion(b.q),a=b.p.clone().add(off);
   if(dist([a.x,a.z],u.at)>2.8||a.y-Y>1.85)continue;
   const speed=-b.w.clone().cross(off).add(b.v).y;
   const push=Math.min(hands*defaults.effort,hands*defaults.power/Math.max(.05,Math.abs(speed)));
   world.force(b,force.set(0,-push,0),off);world.work+=Math.max(0,push*speed)*dt;
  }
  world.step();reason=referee(world,judge);if(reason==='At target · settled'){finished=true;record(reason)}
 }
 const squads=()=>units.map(u=>({crew:u.id,x:clean(u.at[0]),z:clean(u.at[1]),state:u.state,carrying:u.payload===1,cargo:u.payload?(u.job.t.water?(u.job.trips>9?'earth':'jars'):u.job.t.earth?'earth':'timber'):'',queued:u.queue.length+(u.job?1:0),target:u.job?.at||haul?.at||null}));
 function observe(){return {...world.observe(),structures:works.filter(a=>a.done).map(a=>({id:a.id,op:a.op,x:a.at[0],z:a.at[1],dimensions:a.t.d})),limits:{workers:48,crewSize:8,instantRelief:true},kit:tools,stores:{...supply},squads:squads(),foreman:auto,delivery:progress(world),log:[...log]}}
 function frame(){return {version:1,team:'RTS',time:world.time,trial:1,done:finished,phase,load:stone.p.toArray(),q:stone.q.toArray(),work:world.work,
  stock:[...world.bodies.values()].filter(b=>b.a.id.startsWith('built')).map(b=>({kind:b.a.kind,d:b.a.d,p:b.p.toArray(),q:b.q.toArray()})).concat(world.pools.map(p=>({kind:'water',d:p.d,p:p.p,q:[0,0,0,1]}))),
  squads:squads(),stores:{...supply},foreman:auto,events:events.splice(0),water:[],carriers:[],road:[]}}
 return {issue:order,observe,frame,advance(n){check(Number.isInteger(n)&&n>=0&&n<=3600,'Ticks out of range');for(let i=0;i<n&&!finished;i++)step();return frame()},close(){world.remove()}};
}

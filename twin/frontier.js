// T-011. A bare jobsite, incremental trestle orders and a separate local route policy.
// Engineering calculations use metres above grade. Bullet uses terrace-relative Y.
import {World,defaults,dt} from './workshop.js';
import {delivery,progress,referee,X,Z,TX} from './delivery.js';
import {H} from './ascent.js';
const W=3.6,T=.16,MAX=4,DEPOT=[X-6,0,Z-5],rho=560;
const check=(condition,reason)=>{if(!condition)throw Error(reason)};
const gap=(a,b)=>Math.hypot(...a.map((x,i)=>b[i]-x));
const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
const face=y=>X+y*Z/H;
const near=(a,b)=>Math.abs(a-b)<1e-6;
// West edge of each course, with matching setbacks on the other three faces.
export function footing(x,z){
 const offset=Math.min(x,z,2*Z-x,2*Z-z);
 return Math.max(0,Math.min(100,Math.floor((offset+Z+1e-8)/.57575)))*.733;
}
// Agent sees only an observation. It requests one flight or landing at a time.
// Select a feasible grade from crew traction; no route objects exist until built.
export function survey(obs){
 const {tip,turn,direction,grade,crew}=obs;
 if(turn)return {op:'landing'};
 if(near(tip[1],H))return {op:'haul'};
 const available=direction===1?106-tip[2]:tip[2]-9;
 const cap=crew*defaults.effort,weight=2500*defaults.g,mu=defaults.mu*.75/.65;
 // For horizontal traction on an incline, solve F/W=(grade+mu)/(1-mu*grade).
 const feasible=(cap/weight-mu)/(1+mu*cap/weight);
 check(feasible>0,'Crew cannot overcome level friction');
 const rise=Math.min(H-tip[1],available*Math.min(grade,feasible*.95));
 return {op:'span',run:available,rise};
}
export function frontier(A,{crew=48,timber=1100,grade=.12}={}){
 check(Number.isInteger(crew)&&crew>=8&&crew<=48&&crew%8===0,'Use 1–6 groups of eight');
 check(Number.isFinite(timber)&&timber>=0&&timber<=2000,'Timber must be 0–2000 cubic meters');
 check(Number.isFinite(grade)&&grade>=.08&&grade<=.16,'Grade must be 8–16%');
 const rules={...defaults,crew},w=new World(A,rules);w.act(delivery('blank')[0]);
 const stone=w.get('load'),start=[X,0,Z+3],spans=[],path=[[X,0,Z],start],events=[],judge={};
 let tip=start,direction=1,turn=false,auto=false,done=false,phase='Bare ground · no route',job=null,hauling=false,walking=false;
 let clock=0,work=0,used=0,distance=3,returning=false,along=0,massTrips=0,highest=0,checkpoint=0,log=[],paused=false;
 const access=[DEPOT,[DEPOT[0],0,start[2]],start];
 const accessLength=gap(DEPOT,access[1])+gap(access[1],start);
 let inspected=0,haulIndex=0,depart=0,spent=0,drive=[];
 const mark=(message,data)=>{phase=message;log.push(message);if(log.length>8)log.shift();events.push({tick:clock,message,data})};
 function observe(){return {time:clock*dt,tip:[...tip],direction,turn,crew,grade,timber,used,inspected,remaining:timber-used-spent,routeMeters:distance,sections:spans.length,walked:highest,loads:massTrips,work:work+w.work,delivery:progress(w),phase,done,auto,log:[...log],path:path.map(a=>[...a]),stock:spans.map(a=>({...a})),job:job?{remaining:job.parts.length,phase:job.mode,trip:job.trip}:null}}
 function section(a,b,kind){
  const flat=kind==='landing',dz=b[2]-a[2],dy=b[1]-a[1],run=Math.abs(dz),length=Math.hypot(run,dy);
  const angle=flat?0:-Math.atan(dy/dz),mid=mix(a,b,.5);
  // A landing extends past the turn so the entire stone is supported while pivoting.
  const size=flat?[b[0]-a[0]+W,T,W]:[W,T,length],top=[...mid];
  if(flat)top[2]+=direction*W/2;
  const legs=[];
  const pairs=Math.ceil((size[0]-.42)/MAX);
  for(let row=0;row<=pairs;row++)for(const end of [-1,1]){
   const side=2*row/pairs-1;
   const x=top[0]+side*(size[0]/2-.21),z=top[2]+end*((flat?W:run)/2-.16);
   const floor=footing(x,z),deck=top[1]-(z-top[2])*Math.tan(angle),height=Math.max(0,deck-T-floor);
   check(floor<=deck+.015,'Deck crosses the existing core');
   check(height<=20,'Unsupported span: post exceeds 20 m');
   // Pinned rectangular post. Assumed 8 GPa stiffness, 2x load margin.
   const limit=Math.PI**2*8e9*(.24**4/12)/Math.max(.1,height)**2;
   const demand=rules.g*(2500+8*70+rho*W*MAX*T)/2;
   check(limit>=2*demand,'Post buckling screen failed');
   legs.push([x,floor,z,height]);
  }
  const material=size[0]*size[2]*T+legs.reduce((v,l)=>v+l[3]*.24*.24,0)*1.35;
  return {a,b,kind,top,size,angle,legs,material};
 }
 function plan(cmd){
  const [x,y,z]=tip,parts=[];
  if(cmd.op==='span'){
   check(!turn&&y<H-1e-6,'Build a landing before another incline');
   const {run,rise}=cmd;check(Number.isFinite(run)&&Number.isFinite(rise)&&run>=6&&rise>0&&rise/run<=.20&&y+rise<=H+1e-6,'Invalid reach or slope');
   const end=[x,Math.min(H,y+rise),z+direction*run];
   check(end[2]>=5&&end[2]<=110,'Turn before the edge');
   check(near(end[1],H)||face(end[1])-x>=W+.2,'Insufficient separation for return lane');
   const n=Math.ceil(run/MAX);
   for(let i=0;i<n;i++)parts.push(section(mix(tip,end,i/n),mix(tip,end,(i+1)/n),'span'));
  }else{
   check(turn,'Landing needs a completed incline');
   const end=[near(y,H)?TX:face(y),y,z];
   check(end[0]-x>=W,'Insufficient landing width');
   parts.push(section(tip,end,'landing'));
  }
  check(spans.length+parts.length<=320,'Section budget exceeded');
  return parts;
 }
 function order(cmd,internal=false){
  check(cmd&&typeof cmd.op==='string'&&!done,'Start a new run');
  if(cmd.op==='manual'){auto=false;mark('Manual control after current order',cmd);return}
  if(cmd.op==='swap'){mark('Instant relief · same crew strength');return}
  if(cmd.op==='hold'){paused=true;auto=false;mark('Orders held');return}
  if(cmd.op==='resume'){paused=false;mark('Resuming');return}
  if(cmd.op==='survey'){check(!hauling,'Haul underway');auto=true;paused=false;mark('Surveyor active');return}
  check(!job&&!hauling&&!walking&&!paused,'Finish current order or resume first');
  if(!internal)auto=false;
  if(cmd.op==='haul'){
   check(spans.length&& !turn,'Provide a connected landing before releasing stone');
   check(inspected===spans.length,'Inspect every finished bay before hauling');
   drive=[...path];if(near(tip[1],H))drive.push([TX,H,Z]);
   // Leading worker files must be on a connected route, with runout beyond the mark.
   depart=0;
   for(let i=1;i<path.length;i++){
    const p=path[i],q=path[i+1],prev=path[i-1];
    if(q&&((near(q[0],p[0])&&near(prev[0],p[0]))||(near(q[2],p[2])&&near(prev[2],p[2]))))continue;
    w.act({op:'pull',id:'load',to:[p[0],0,p[2]],speed:.72});
   }
   if(near(tip[1],H))w.act({op:'pull',id:'load',to:[TX,0,Z],speed:.55});
   hauling=true;mark('Haul · contact solver engaged',cmd);return;
  }
  if(cmd.op==='walk'){check(spans.length,'No elevated access');walking=true;returning=false;along=0;mark('Route inspection',cmd);return}
  check(['span','landing'].includes(cmd.op),'Unknown construction order');
  check(!turn||cmd.op==='landing','Finish the corner');
  const parts=plan(cmd);job={parts,mode:'fetch',trip:0,clock:0};mark('Order · '+cmd.op,cmd);
 }
 function install(part){
  const {angle,size,top,kind,a,b}=part;
  // Each finished span has a distinct static Bullet collision shape. Use the
  // actual sloped top, not a duplicate full-length invisible road.
  const p=[top[0],top[1]-H-T/2*Math.cos(angle),top[2]-T/2*Math.sin(angle)];
  w.make({id:'@deck'+spans.length,kind:'deck',d:size,p,rot:[angle,0,0]},true);
  spans.push(part);used+=part.material;spent=0;
  if(kind==='landing'){
   path.push([a[0],a[1],a[2]+direction*W/2],[b[0],b[1],b[2]+direction*W/2],b);
   distance+=W+(b[0]-a[0]);direction*=-1;turn=false;
  }else{path.push(b);distance+=gap(a,b);turn=job.parts.length===0}
  access.push(...path.slice(access.length-1));tip=b;mark(`${kind} ${spans.length} · +${tip[1].toFixed(2)} m`);
 }
 function position(s){let prior=DEPOT;for(const q of access.slice(1)){const d=gap(prior,q);if(s<=d)return mix(prior,q,d?s/d:0);prior=q;s-=d}return [...tip]}
 const routeLength=()=>accessLength+distance-3;
 // Uniform-time schedule for the worker cohort. One 20 kg allotment per
 // worker per trip; debit both worker and cargo elevation, even with relief.
 function duration(mode,part){
  const route=job.returnFrom??routeLength();
  if(mode==='fetch')return 6;
  if(mode==='build')return Math.max(30+part.legs.reduce((t,l)=>t+l[3],0)*1.5,part.material*rho*rules.g*Math.max(0,part.top[1]-tip[1])/(crew*rules.power));
  return Math.max(route/(mode==='out'?.85:1.2),mode==='out'?90*rules.g*tip[1]/rules.power:0);
 }
 function build(ticks){
  const part=job.parts[0];if(part&&part.material>timber-used+1e-7){mark('Stock exhausted · no span added');auto=false;job=null;return ticks}
  const {mode}=job,n=Math.ceil(duration(mode,part)/dt),take=Math.min(ticks,n-job.clock);
  job.clock+=take;clock+=take;const f=job.clock/n;
  if(mode==='out'||mode==='back')along=(job.returnFrom??routeLength())*(mode==='out'?f:1-f);
  if(job.clock===n){job.clock=0;
   if(mode==='fetch'){job.mode='out';job.trip++;massTrips++;spent=Math.min(part.material,job.trip*crew*20/rho)}
   else if(mode==='out'){
    highest=Math.max(highest,tip[1]);const cargo=Math.min(crew*20,Math.max(0,part.material*rho-(job.trip-1)*crew*20));
    work+=(70*crew+cargo)*rules.g*tip[1];job.mode=job.trip*crew*20>=part.material*rho?'build':'back';
   }else if(mode==='build'){
    work+=part.material*rho*rules.g*Math.max(0,part.top[1]-tip[1]);job.parts.shift();install(part);job.mode='back';job.trip=0;
    // Return from the old front; the new bay does not teleport the crew.
    job.returnFrom=along;
   }else {along=0;if(!job.parts.length)job=null;else{job.mode='fetch';job.returnFrom=null}}
  }
  return take;
 }
 function walk(ticks){const d=routeLength(),speed=returning?1.2:Math.min(1.1,rules.power*d/(70*rules.g*tip[1]));
  const take=Math.min(ticks,Math.max(1,Math.ceil((returning?along:d-along)/speed/dt)));clock+=take;
  along=Math.max(0,Math.min(d,along+(returning?-1:1)*take*dt*speed));
  if(!returning&&along>=d-1e-6){highest=Math.max(highest,tip[1]);work+=70*crew*rules.g*tip[1];inspected=spans.length;returning=true;mark('Front reached · returning')}
  else if(returning&&along<=1e-6){walking=returning=false;mark('Route inspected')}
  return take;
 }
 function decide(){if(!auto||job||walking||hauling)return;
  try{if(!turn&&near(tip[1],H)&&inspected!==spans.length)order({op:'walk'},true);else order(survey({tip,turn,direction,grade,crew}),true)}catch(e){mark('Survey blocked · '+e.message);auto=false}}
 function haulStep(){
  // The crews move from the depot before engaging. Allow for workers climbing
  // alongside the load in the same power budget, even with instant relief.
  if(depart<accessLength+10){depart+=dt;clock++;along=Math.min(depart,accessLength);return}
  const p=stone.p,leg=drive[haulIndex],next=drive[haulIndex+1];
  if(next&&Math.hypot(p.x-next[0],p.z-next[2])<.6&&haulIndex<drive.length-2)haulIndex++;
  const slope=next?(next[1]-leg[1])/gap(leg,next):0;
  const effort=rules.effort;
  if(w.tasks.length)w.tasks[0].speed=Math.min(.72,defaults.power/(effort+70*rules.g*slope));
  const old=p.y;w.step();clock++;work+=Math.max(0,p.y-old)*crew*70*rules.g;
  const state=referee(w,judge);if(state){mark(state);done=true;auto=false}
 }
 function teamLocation(index=0){
  if(!hauling||depart<accessLength)return along<index*2?[DEPOT[0]-index*2+along,0,DEPOT[2]]:position(along-index*2);
  const p=stone.p;let left=(2+index*2)*Math.min(1,(depart-accessLength)/10);
  for(let i=haulIndex+1;i<drive.length;i++){
   const a=i===haulIndex+1?[p.x,p.y+H-.45,p.z]:drive[i-1],b=drive[i],d=gap(a,b);
   if(left<=d)return mix(a,b,left/d);left-=d;
  }
  const final=drive.at(-1);return [final[0]+left,final[1],final[2]];
 }
 function advance(ticks){check(Number.isInteger(ticks)&&ticks>=0&&ticks<=360000,'Step range');
  const atStart=hauling;
  while(ticks>0&&!done&&!paused){decide();
   if(!atStart&&hauling)break;
   if(hauling){haulStep();ticks--;continue}
   if(walking){ticks-=walk(ticks);continue}
   if(job){ticks-=build(ticks);continue}break
  }
  return frame();
 }
 function frame(){const crewPos=teamLocation();const delta=spans.slice(checkpoint);checkpoint=spans.length;return {version:1,team:'UP',time:clock*dt,trial:1,done,phase:job?`${job.mode} · ${spans.length} bays · ${tip[1].toFixed(1)} m`:phase,work:work+w.work,load:stone.p.toArray(),q:stone.q.toArray(),stock:[],water:[],road:[],carriers:[],events:events.splice(0),
  build:{tip,part:job?.mode==='build'?job.parts[0]:null,progress:job?.mode==='build'?job.clock*dt/duration('build',job.parts[0]):0,teams:Array.from({length:crew/8},(_,i)=>teamLocation(i)),used:used+spent,timber,crew,highest,crewPos,mode:job?.mode||(hauling?'haul':walking?'walk':'idle'),massTrips,count:spans.length,auto,inspected,waiting:!auto&&!walking&&!job&&!hauling||paused,add:delta.map(({top,size,angle,legs})=>({top,size,angle,legs}))}}}
 return {issue:order,observe,frame,advance,close(){w.remove()}};
}

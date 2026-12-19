// T-003A: a hypothetical hoist test on a finite grid. World coordinates in m, y is up.
export const RULES='yard-1.1', B=1.18, H=.78, START=-4, LEFT=-4.9, RIGHT=3.1, SPAN=6.4, BEAM=5.3, GRAVITY=9.81;
export const defaults={laneLength:15,mass:2500,crew:22,effort:200,g:GRAVITY,rope:35,timber:32,strength:12,mu:.075,efficiency:.75,power:80};
export const limits={laneLength:[5,20],mass:[500,10000],crew:[4,60],effort:[100,350],g:[1,15],rope:[5,150],timber:[16,50],strength:[3,30],mu:[.02,.25],efficiency:[.35,1],power:[40,150]};
export const gears=[1,4,8,12,16], policies={craft:'Far side first',cautious:'High clearance',adaptive:'Route planner',human:'Your crew',external:'Imported plan'};
export const pads=[];
for(let tier=0;tier<4;tier++){
 const n=4-tier;
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
  const x=(col-(n-1)/2)*B,z=(row-(n-1)/2)*B;
  const rests=pads.filter(p=>p.tier===tier-1&&Math.abs(p.x-x)<B*.51&&Math.abs(p.z-z)<B*.51).map(p=>p.id);
  pads.push({id:pads.length,tier,row,col,x,z,y:tier*H,rests});
 }
}
export function validRules(r){return Object.keys(limits).every(k=>Number.isFinite(r[k])&&r[k]>=limits[k][0]&&r[k]<=limits[k][1])&&Number.isInteger(r.crew)}
export function create(rules=defaults){if(!validRules(rules))throw RangeError('World inputs outside limits');return {rules:{...rules},placed:[],time:0,work:0,position:{x:START,y:0,z:0},events:[],failure:null,decision:null}}
export function legal(s){return pads.filter(p=>!s.placed.includes(p.id)&&p.rests.every(id=>s.placed.includes(id)))}
export function obstacle(s,target){return Math.max(0,...s.placed.map(i=>pads[i]).filter(p=>p.x<target.x&&Math.abs(p.z-target.z)<B-1e-7).map(p=>p.y+H))}
// Maximum sagging moment, simply supported span with one vertical point load plus uniform self weight.
export function moment(L,x,F,w){const R=F*(L-x)/L+w*L/2;const at=q=>R*q-w*q*q/2-F*Math.max(0,q-x);return Math.max(at(x),at(Math.min(x,R/w)),at(Math.max(x,(R-F)/w)))}
// 0.95 m longitudinal pitch; reserve the entire five-metre pull and walk-back.
export function footprint(r){
 const lanes=Math.min(6,Math.ceil(r.crew/10)+1),rows=Math.ceil(r.crew/lanes);
 return {lanes,rows,width:lanes*.82,length:rows*.95+5};
}
export function forces(r,p,gear,width=r.timber/100,depth=width){
 const w=width*depth*550*r.g, crossMass=SPAN*width*depth*550;
 const weight=r.mass*r.g,tension=weight*1.05,haulMass=r.mass+crossMass;
 const a=p.z+SPAN/2,L=RIGHT-LEFT;
 const cross=moment(SPAN,a,tension,w);
 const rail=moment(L,Math.min(L/2,p.x-LEFT),tension*Math.max(a,SPAN-a)/SPAN+w*SPAN/2,w);
 const stress=Math.max(cross,rail)*6/(width*depth**2)/1e6;
 const liftForce=tension/(gear*r.efficiency),dragForce=haulMass*(r.mu*r.g+.08);
 const crewForce=r.crew*r.effort;
 return {weight,tension,stress,member:cross>=rail?'crossbeam':'side rail',liftForce,dragForce,crewForce,capacity:r.strength,haulMass,minCrew:Math.ceil(Math.max(liftForce,dragForce)/r.effort),lineSpeed:Math.min(.8,r.power*r.crew/liftForce),haulSpeed:Math.min(.58,r.power*r.crew/dragForce)}
}
// Symmetric acceleration / cruise / braking in constrained one-axis travel.
function path(distance,cap,acc){const speed=Math.min(cap,Math.sqrt(acc*distance)),ramp=speed/acc;return {distance,speed,acc,ramp,duration:distance/speed+ramp}}
export function fraction(path,t){const {distance:d,acc:a,speed:v,ramp:b,duration:T}=path;const q=Math.max(0,Math.min(T,t));return (q<b?.5*a*q*q:q>T-b?d-.5*a*(T-q)**2:v*(q-.5*b))/d}
export function plan(s,action){
 const {rules:r}=s,p=pads[action?.target],gear=action?.gear;
 if(!p||!Number.isInteger(action.target)||!gears.includes(gear)||!Number.isFinite(action?.clearance)||action.clearance<.05||action.clearance>4)throw RangeError('Invalid action');
 const f=forces(r,p,gear),height=p.y+action.clearance,dx=p.x-START,barrier=obstacle(s,p);
 const reject=(kind,reason)=>({action,kind,reason,f,height,barrier,ok:false});
 if(!legal(s).includes(p))return reject('Support','The seat is occupied or a supporting stone is missing.');
 if(height+H+.48>BEAM-r.timber/200)return reject('Headroom','The block and sling would hit the beam. Reduce the lift height.');
 if(height<barrier+.05-1e-8)return reject('Route blocked',`The load needs ${(barrier+.05).toFixed(2)} m beneath it to cross existing work. Try more clearance or build from the far side.`);
 if(footprint(r).length>r.laneLength)return reject('Crew space','The crew and full stroke exceed the pull lane. Allow more space or reduce headcount.');
 if(f.tension>r.rope*1000)return reject('Rope limit','Load-line tension exceeds the assumed rope limit. More crew or gearing cannot fix it.');
 if(f.stress>r.strength)return reject('Timber limit',`The ${f.member} exceeds the assumed bending limit. Change timber size or load.`);
 if(f.liftForce>f.crewForce)return reject('Not enough lift','Use more leverage or pulling effort. No credit for simply redirecting a rope.');
 if(f.dragForce>f.crewForce)return reject('Carriage stalled','The crew cannot overcome track drag and acceleration. Reduce track resistance or increase crew.');
 const events=[];let pos={...s.position},time=s.time;
 function add(name,to,duration,extra={}){events.push({name,from:pos,to,start:time,end:time+duration,...extra});pos=to;time+=duration}
 add('Return empty carriage',{x:START,y:0,z:p.z},Math.abs(pos.x-START)/.7+Math.abs(p.z-pos.z)/.5+2,{empty:true});
 add('Sling stone',{...pos},6+gear*.25);
 // One controlled hoist, then traverse. A brake holds the load during every reset.
 function strokes(name,axis,distance,ratio,velocity,acc,force){let left=distance;
  while(left>1e-8){const travel=Math.min(left,5/ratio),motion=path(travel,velocity,acc);add(name,{...pos,[axis]:pos[axis]+travel},motion.duration,{motion,force,ropeTravel:travel*ratio});left-=travel;add('Brake & reset',{...pos},1.5+travel*ratio/1.2,{reset:travel*ratio})}
 }
 strokes('Hoist','y',height,gear,f.lineSpeed/gear,.05*r.g,f.liftForce);
 strokes('Traverse','x',dx,1,f.haulSpeed,.08,f.dragForce);
 const down=path(action.clearance,.24,.05*r.g);add('Lower onto seat',{x:p.x,y:p.y,z:p.z},down.duration,{motion:down});
 add('Check & release',{...pos},5);
 const work=f.weight*height/r.efficiency+f.haulMass*r.g*r.mu*dx;
 return {action,ok:true,f,events,height,barrier,work,duration:time-s.time,end:time};
}
export function decide(s,id){
 const available=legal(s);if(!available.length)return null;
 // The policies have no write access. Each must submit a target, purchase and lift clearance.
 available.sort((a,b)=>a.tier-b.tier||b.x-a.x||a.row-b.row);
 if(id==='craft')return {target:available[0].id,gear:8,clearance:.12};
 if(id==='cautious')return {target:available[0].id,gear:16,clearance:.58};
 const opts=[];
 for(const p of available)for(const gear of gears){const clearance=Math.max(.08,obstacle(s,p)-p.y+.08);const action={target:p.id,gear,clearance},result=plan(s,action);if(result.ok)opts.push({action,cost:result.duration+1.5*result.work/1e5})}
 return opts.sort((a,b)=>a.cost-b.cost)[0]?.action||{target:available[0].id,gear:16,clearance:.08};
}
export function accept(s,r){if(!r.ok){s.failure=r.reason;return}const p=pads[r.action.target];if(!legal(s).includes(p))throw Error('Invalid support');s.events.push(...r.events.map(e=>({...e,stone:p.id})));s.position={x:p.x,y:p.y,z:p.z};s.time=r.end;s.work+=r.work;s.placed.push(p.id)}
export function match(rules,id,plans=[]){const s=create(rules),moves=[];while(s.placed.length<pads.length){const action=id==='external'?plans[moves.length]:decide(s,id);if(!action)break;const r=plan(s,action);moves.push({...action,ok:r.ok,reason:r.reason});accept(s,r);if(!r.ok)break}return {version:RULES,rules,id,moves,placed:s.placed.length,seconds:s.time,input_J:s.work,worker_hours:s.time*rules.crew/3600,reason:s.failure||(s.placed.length<pads.length?'Incomplete plan':'')}}

// Paired controls: change one input at a time from the reference fixture.
export function controlsReport(){
 const trials=[['Fixed guide, ideal', {efficiency:1},1],['Reference',{},8],['One fewer puller',{crew:21},8],['28 cm square',{timber:28},8],['25 kN line',{rope:25},8],['10 m lane',{laneLength:10},8],['Higher track drag',{mu:.2},8]];
 return trials.map(([label,changes,gear])=>{
  const r={...defaults,...changes},m=plan(create(r),{target:3,gear,clearance:.12});
  return {label,changes,gear,pull_N:m.f.liftForce,available_N:m.f.crewForce,stress_MPa:m.f.stress,result:m.ok?'First move passes':m.kind};
 });
}
export function sectionReport(){
 return [[.32,.32],[.28,.28],[.4,.14],[.14,.4]].map(([width,depth])=>({width,depth,peak_MPa:Math.max(...pads.map(p=>forces(defaults,p,8,width,depth).stress))}));
}

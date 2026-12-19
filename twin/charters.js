// Charter interpretations, not sealed V002 responses. All distances in m.
import {Vector3 as Vec} from 'three';
import {X,Z,TX} from './delivery.js';
import {supply} from './water.js';
import {H,dt} from './ascent.js';
const pt=(x,h,z=Z)=>new Vec(x,h-H,z);
export const charters={
 C:{title:'C · Internalists',name:'Reserved masonry galleries',detail:'The passage is left open as courses rise, not bored through a finished pyramid. A sled climbs four internal runs and exits onto the terrace. Close the route behind the last crew.',assumptions:'Cutaway · 2 × 2.2 m clear section, 10 m rise per 53 m run. New switchbacks extend the short brief. Chamber conflicts, roof bearing and final backfill unverified.'},
 D:{title:'D · Mechanists',name:'Paired lever jacks',detail:'Paired first-class levers raise a cradle in short bites. Insert cribbing, catch the load, reset the arms and index inward on each bench.',assumptions:'Two 5 m levers, 4:1 arms, 60% assumed efficiency. Use 4 × 0.10 m per 0.40 m gain (correcting the draft’s 4 × 0.125 m). Test 52+ pullers. Catch and bearing strength unverified.'},
 E:{title:'E · Counterweights',name:'Twin-track return ballast',detail:'Raise a separate stone first. Pay for its return up the adjacent lane. Couple it over the head roller, then brake its descent as it assists the loaded sledge.',assumptions:'1,500 kg ballast · separate 1:6 return track · 15% guide loss. A return lane with less friction is an experiment, not an established material property.'},
 F:{title:'F · Hydraulists',name:'Water-conditioned haul road',detail:'A jar gang brings water from grade, conditions the track in two passes, then rejoins the haul. Compare the dry setting with a wet-friction hypothesis. No free water or buoyancy.',assumptions:'3 m lane · 1.2 L/m² per pass · 10% lost · 10 L jars. Stock starts in a supplied cistern. The earlier dry control gave no friction credit. K is the separate hydraulic shaft.'},
 G:{title:'G · Hybridists',name:'Ramp → grillage → lever',detail:'Haul to a 6 m crown, stop on the timber grillage, transfer five meters sideways, then jack and crib the remaining rise on stepped benches.',assumptions:'180 m ramp · 600 s changeover · 0.20 m bites · 30 s resets. A 4 m beam with a 1 m short arm gives 3:1, not 4:1. Test 55+ pullers. Transfer friction is assumed.'}
};
export function design(w,k,r,{returnMu=.08,water=4,policy='near',wet=.14,transfer=.06}={}){
 const s=w.stats,legs=w.route;let at=pt(X,0);
 function leg(b,name,mode='haul',args={}){const d=b.clone().sub(at),len=d.length();legs.push({a:at,b,len,dir:d.normalize(),name,mode,...args});at=b}
 const weight=2500*r.g;
 if(k==='C'){
  leg(pt(-47,0),'Enter reserved gallery');
  // Inset T002's grade in four flights with progressively receding limits.
  let h=0;for(const [i,x] of [95,1,91,28.51].entries()){
   h+=Math.abs(x-at.x)/5.3;leg(pt(x,h,at.z),'Gallery '+(i+1),'gallery');
   if(i<3)leg(pt(x,h,at.z+7),'Turn and re-rig','turn');
  }
  s.clearWidth=2;s.clearHeight=2.2;s.turns=3;
 }else{
  const h=k==='D'?2:k==='G'?6:H,run=k==='D'?40:k==='G'?180:6*H;
  const z=Z+8,end=h===H?0:-Z+h*Z/H-3,toe=end-run;
  leg(pt(toe-3,0),'Move to toe');leg(pt(toe-3,0,z),'Align with approach');leg(pt(toe,0,z),'Stage load');
  if(k==='E'){
   const beta=Math.atan(1/6),down=1500*r.g*(Math.sin(beta)-returnMu*Math.cos(beta));
   Object.assign(s,{returnMu,reset_N:1500*r.g*(Math.sin(beta)+returnMu*Math.cos(beta))/.85,assist_N:down>0?.85*down:down/.85,ballast:0,reset_J:0});
  }
  if(k==='F'){
   w.water=supply(Math.hypot(run,h),h,r,water,policy);
   Object.assign(s,{liters:0,need:w.water.s.need,jars:w.water.s.planned,wet,supply:water,prep_J:0});
  }
  leg(pt(end,h,z),'Approach ascent','bank',{width:k==='E'?6:k==='F'?3:4});
  if(k==='E'||k==='F')leg(pt(TX,H,z),'Chock and offload');
  else {
   if(k==='G'){leg(pt(end,h,z-5),'Lateral transfer','transfer');s.transfer=transfer}
   const bite=k==='D'?.1:.2,ratio=k==='D'?4:3,eff=k==='D'?.6:.75;
   Object.assign(s,{ratio,bite,eff,pullLift:weight/(ratio*eff),strokes:0,resets:0,stroke:0});
   // Group six 0.4 m gains into each physical bay so the cradle fits.
   const count=Math.ceil((H-h)/2.4);
   for(let i=0;i<count;i++){
    const next=Math.min(H,h+(i+1)*2.4);
    leg(pt(at.x,next,at.z),'Station '+(i+1),'jack');
    leg(pt(end+(1-end)*(i+1)/count,next,at.z),'Index cradle','index');
   }
  }
 }
 leg(pt(TX,H),'Terrace delivery');
}
export function operator(w,r,end){
 const k=w.model,s=w.stats,load=w.bodies.get('load'),{p,v}=load,mg=2500*r.g,cap=r.crew*Math.min(r.effort,70*r.g*.55),watts=r.crew*r.power;
 let i=0,walk=0,wait=0,reset=0,change=false,prepared=0;
 const say=msg=>{w.state=msg;if(w.log.at(-1)!==msg)w.log.push(msg)};
 const stop=msg=>{s.blocked=msg;end(msg)};
 return ()=>{
  if(w.done)return;w.time+=dt;
  if(wait>0){wait-=dt;v.setScalar(0);if(reset){s.stroke=Math.max(0,wait/reset);if(wait<=0){s.resets++;reset=0}}return}
  const l=w.route[i];w.segment=i;
  const bank=l.mode==='bank',jack=l.mode==='jack',cross=l.mode==='transfer';
  if(bank&&k==='E'&&s.ballast<1&&!walk){
   say('Return ballast uphill');if(s.reset_N>cap)return stop('Cannot reset ballast');
   const d=Math.min(l.len*(1-s.ballast),dt*Math.min(.55,watts/s.reset_N));s.ballast=Math.min(1,s.ballast+d/l.len+1e-15);w.work+=d*s.reset_N;s.reset_J+=d*s.reset_N;return
  }
  if(l.name==='Stage load'&&k==='F'&&!w.water.s.done){
   const f=w.water.s;say(`Jar dispatch · pass ${f.pass}`);
   if(++prepared===30){prepared=0;w.water.tick();s.liters=f.applied+f.lost;w.work+=f.work-s.prep_J;s.prep_J=f.work}
   return;
  }
  if((cross||jack)&&!change){change=true;wait=cross?600:45;s.handoff_s=wait;say('Secure load · change carrier');return}
  if(l.name==='Stage load'&&k==='F'&&s.supply>0&&!w.water.s.ready)return stop('Water supply exhausted');
  const mu=cross?s.transfer:bank&&k==='F'&&w.water.s.ready?s.wet:r.mu;
  const force=jack?s.pullLift:mg*(l.dir.y+mu*Math.hypot(l.dir.x,l.dir.z))-(bank&&k==='E'?s.assist_N:0);
  s.pull_N=force;
  if(force>(cross?Math.min(8,r.crew)*cap/r.crew:cap))return stop(jack?'Lever crew overloaded':cross?'Handoff stalled':'Insufficient traction');
  if(force<=0)return stop('Requires downhill brake');
  const ratio=jack?s.ratio:1,rate=Math.min(jack?.32:cross?.16:.62,(cross?Math.min(8,r.crew)*r.power:watts)/force)/ratio;
  let d=Math.min(l.len-walk,rate*dt);if(jack)d=Math.min(d,s.bite-prepared);
  walk+=d;w.work+=d*force*ratio;s.pull_N=force;
  v.copy(l.dir).multiplyScalar(rate);p.copy(l.a).addScaledVector(l.dir,walk).y+=.45;
  say(jack?l.name+' · lever bite':bank&&k==='E'?'Coupled descent':bank&&k==='F'&&w.water.s.ready?'Wet lane haul':l.name);
  if(bank&&k==='E')s.ballast=1-walk/l.len;
  const done=walk>=l.len-1e-8;
  if(jack){prepared+=d;s.stroke=prepared/s.bite;if(prepared>=s.bite-1e-8||done){s.strokes++;prepared=0;wait=reset=k==='G'?30:12;v.setScalar(0);say('Catch · crib · reset')}}
  if(done){p.copy(l.b).y+=.45;v.setScalar(0);walk=0;i++;if(i===w.route.length)return end('At target · guided');if(!jack&&l.mode!=='index'){wait=l.mode==='turn'?45:5;say('Brake · re-rig')}}
 };
}
export function report(w){const s=w.stats,f=n=>(n/1000).toFixed(2)+' kN';switch(w.model){
 case 'C':return `2 × 2.2 m · ${s.turns} turns · ${(s.pull_N||0).toFixed()} N · closure pending`;
 case 'D':case 'G':return `${s.ratio}:1 · ${f(s.pullLift)} per gang · ${s.strokes} bites · ${s.resets} resets · ${s.handoff_s||0} s changeover`;
 case 'E':return `${f(s.assist_N)} available assist · ${(s.reset_J/1e6).toFixed(2)} MJ paid reset · ${(100*s.ballast).toFixed()}% raised`;
 case 'F':{const f=w.water.s;return `${f.tank.toFixed()} L in tank · ${f.carried.toFixed()} L carried · ${f.applied.toFixed()} L applied · ${f.lost.toFixed()} L lost · ${f.jars}/${f.planned} trips`}

}}

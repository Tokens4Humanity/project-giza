import {part,source} from './experiments.js';
import {defaults as rigRules,create,step,sever,H,D} from './ascent.js';
import {Vector3} from 'three';
export const X=-60,Z=57.575,TX=X+D;
export const brief={
 blank:'The test stone is on level ground at the foot. No infrastructure. Choose a team or add a custom design.',
 A:'5% road. First drag the block out to the toe of the long ramp, then bring it back uphill. The approach counts.',
 B:'Two 10% inclines with a 90° turn. The block must cross the landing before the second haul.',
 C:'Reserved passage required. The solid pyramid has no such opening. Only the ground approach can run; no tunneling through masonry.',
 D:'First lever stroke at the foot. No automatic repeats or free cribbing. Further stages are missing.',
 E:'Dry 1:6 road. The V002 submission withheld counterweight credit; no assumed assist.',
 F:'Dry control at the recorded average grade. Water assistance has not been demonstrated on this route.',
 G:'The 1:30 road covers 60% of the rise. The remaining 29.32 m requires a lever system that has not been built.',
 H:'No assigned mechanism. Start a local search or issue your own commands. Every attempt starts with the same 2,500 kg stone at grade.',
 I:'Original full-height timber tower, fixed and moving pulleys, crew and bridge. Rotating wheels and a moving tackle are hypothetical: no secure pre-Khufu example identified in our review. Tower erection and stability remain untested.'};
export function delivery(id){return archived(id==='H'?'blank':id)}
export function archived(id){
 const ops=[part('stone','load',[X,-H+.45,Z],[1.3,.9,1.1])];
 const add=(...a)=>ops.push(part(...a)),pull=(x,z)=>ops.push({op:'pull',id:'load',to:[x,0,z],speed:.85});
 if(id==='blank'||id==='I')return ops;
 if(id==='C'){pull(-58.1,Z);return ops}
 if(id==='D'){
  // Load remains on the same ground datum. The lever approaches the side, not underneath the stone.
  add('wood','foot',[X-1.4,-H+.17,Z],[.32,.34,1.2]);add('plank','lever',[X-3.7,-H+.45,Z],[6,.2,1.1]);
  ops.push({op:'pin',a:'lever',b:'load',at:[X-.675,-H+.45,Z]});ops.push({op:'press',id:'lever',at:[-2.9,0,0],seconds:3});return ops;
 }
 const stage=source[id].stages.find(a=>a.kind==='slide'&&a.rise_m>0),grade=stage.rise_m/stage.run_m;
 const rise=id==='G'?H*.6:H,run=rise/grade,z=Z+8;
 if(id==='B'){
  const L=run/2,h=rise/2;
  add('ramp','lower',[-L-2,-H+h/2,z-2-L/2],[L,h,4],-Math.PI/2);
  add('fill','turn',[-L-2,-H+h/2,z],[4,h,4]);
  add('fill','bank',[-L/2,-H+h/2,z],[L,h,4]);add('ramp','upper',[-L/2,-h/2,z],[L,h,4]);
  pull(-L+4,Z);pull(-L+4,z-L-6);pull(-L-2,z-L-6);pull(-L-2,z);pull(TX,z);pull(TX,Z);
 }else{
  const end=id==='G'?-60:0,toe=end-run;
  add('ramp','grade',[end-run/2,-H+rise/2,z],[run,rise,3]);
  pull(toe-4,Z);pull(toe-4,z);pull(id==='G'?end-2:TX,z);if(id!=='G')pull(TX,Z);
 }
 return ops;
}
// Coordinates shared by Bullet and the original T-003B constrained crane.
export function crane(rules,variant=0){const rig=create({...rigRules,...rules},variant),p=new Vector3(),v=new Vector3(),b={p,v};
 const w={rig,time:0,tasks:[],events:[],bodies:new Map([['load',b]]),remove(){},step(){step(rig);sync()},act(a){if(a.op!=='cut')throw Error('Use the crane controls for this guided trial.');sever(rig);sync()},observe(){return {time:rig.time,work:rig.work,rig:structuredClone(rig),bodies:[{id:'load',position:p.toArray(),velocity:v.toArray(),mass:2500}]}}};
 function sync(){p.set(X+rig.x,rig.y-H+.45,Z);v.set(rig.phase==='slide'?rig.v:0,rig.phase==='lift'?rig.v:0,0);w.time=rig.time;w.work=rig.work}
 sync();return w;
}
export function progress(w){const b=w.bodies.get('load');if(!b)return null;
 const {x,y,z}=b.p,rise=y+H-.45,miss=Math.hypot(x-TX,z-Z),speed=b.v.length();
 const onMark=miss<=.3&&Math.abs(rise-H)<=.04&&speed<.06&&(!w.rig||w.rig.state==='Seated');
 return {rise,miss,speed,onMark};
}

// Observe the stone itself. Completing a waypoint queue does not establish arrival.
export function referee(w,state){
 const m=progress(w);if(!m)return '';
 if(w.model)return w.done?w.state:'';
 if(w.rig)return w.rig.done?(m.onMark?'At target · guided':w.rig.state):'';
 state.quiet=m.speed<.004?(state.quiet||0)+1:0;
 state.settled=m.onMark&&!w.tasks.length?(state.settled||0)+1:0;
 if(state.settled>=240)return 'At target · settled';
 if(state.quiet>=1200)return w.tasks.length?'Stalled · short of target':'Incomplete · plan ended';
 return '';
}

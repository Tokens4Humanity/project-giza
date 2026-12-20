import {session} from './engine.mjs';
import assert from 'node:assert/strict';
const start=opts=>session({team:'UP',...opts});
for(const options of [{timber:0},{timber:150},{crew:24},{}]){
 const w=await start(options),initial=w.frame();assert.equal(initial.build.count,0);assert(Math.abs(initial.load[1]+72.85)<1e-6);
 assert.throws(()=>w.issue({op:'haul'}));assert.throws(()=>w.issue({op:'landing'}));assert.throws(()=>w.issue({op:'span',run:45,rise:11}));
 w.issue({op:'survey'});let count=0;let f;
 for(let n=0;n<500;n++){
  f=w.advance(360000);const b=f.build;count+=b.add.length;assert.equal(count,b.count);assert(b.used<=b.timber+.001);assert(b.highest<=b.tip[1]+.001);
  for(const section of b.add)assert(section.legs.every(l=>l[1]>=0&&l[3]<=20));
  if(b.mode==='haul'){assert.equal(count,b.inspected);assert.equal(b.highest,73.3)}
  else assert(Math.abs(f.load[1]+72.85)<1e-6);
  if(f.done||b.waiting)break;
 }
 const v=w.observe();if(!Object.keys(options).length){assert(f.done&&v.delivery.onMark);assert(v.work>2500*9.81*73.3)}else assert(!v.delivery.onMark);
 console.log(options,v.phase,v.sections,v.massTrips||v.loads,v.used,v.routeMeters,v.time,v.work);w.close();
}
const manual=await start({});manual.issue({op:'span',run:45,rise:5.4});
manual.advance(120);assert.equal(manual.observe().sections,0);
manual.issue({op:'hold'});const t=manual.observe().time;manual.advance(1200);assert.equal(t,manual.observe().time);manual.issue({op:'resume'});
while(manual.observe().job)manual.advance(360000);
assert.throws(()=>manual.issue({op:'haul'}));manual.issue({op:'landing'});while(manual.observe().job)manual.advance(360000);
assert.throws(()=>manual.issue({op:'haul'}));manual.issue({op:'walk'});manual.advance(360000);assert.equal(manual.observe().inspected,manual.observe().sections);
manual.issue({op:'haul'});manual.advance(360000);assert(!manual.observe().delivery.onMark);manual.close();

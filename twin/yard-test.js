import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {RULES,defaults,create,plan,accept,pads,match,moment,controlsReport,sectionReport,fraction} from './yard-physics.js';
const a={target:3,gear:8,clearance:.12},s=create();
assert.equal(moment(8,4,1000,50),2400);
assert.equal(pads.length,30);
assert.equal(plan(s,a).f.liftForce,4291.875);
assert.equal(plan(s,{...a,target:29}).kind,'Support');
for(const clearance of [0,-1,NaN,Infinity])assert.throws(()=>plan(s,{...a,clearance}));
assert.throws(()=>create({...defaults,g:0}));
const first=plan(s,{...a,target:0});accept(s,first);
assert.equal(plan(s,a).kind,'Route blocked');
assert.equal(plan(s,{...a,clearance:4}).kind,'Headroom');
assert.equal(plan(s,{...a,clearance:.83}).ok,true);
const controls=controlsReport(),sections=sectionReport();
assert.deepEqual(controls.map(t=>t.result),['Not enough lift','First move passes','Not enough lift','Timber limit','Rope limit','Crew space','Carriage stalled']);
assert.ok(sections[2].peak_MPa>33&&sections[3].peak_MPa<12);
const races=['craft','adaptive','cautious'].map(id=>{
 const {moves,placed,seconds,input_J,worker_hours}=match(defaults,id);
 assert.equal(placed,30);assert.equal(match(defaults,'external',moves).seconds,seconds);
 const state=create();for(const a of moves){const m=plan(state,a);assert(m.ok);accept(state,m)}
 let time=0;for(const e of state.events){assert.equal(e.start,time);assert(e.end>time);time=e.end;
  if(e.motion){assert(Math.abs(fraction(e.motion,e.end-e.start)-1)<1e-8);assert(e.ropeTravel===undefined||e.ropeTravel<=5+1e-8)}
 }
 assert(input_J>=pads.reduce((sum,p)=>sum+p.y*defaults.mass*defaults.g,0));
 return {id,placed,seconds,input_J,worker_hours};
});
const report={version:RULES,defaults,controls,sections,races};
const file=new URL('../experiments/T-003A.json',import.meta.url);
if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(report,null,2)+'\n');
assert.deepEqual(report,JSON.parse(readFileSync(file)));
console.table(races);console.log('Yard checks passed');

import assert from 'node:assert/strict';
import {supply} from './water.js';
import {defaults} from './workshop.js';
for(const m of [0,2,4])for(const policy of ['near','far']){
 const {s,tick}=supply(Math.hypot(439.8,73.3),73.3,defaults,m,policy);
 let t=0;while(!s.done&&++t<100000){tick();assert(s.tank>=0);assert(Math.abs(s.carried-s.workers.reduce((a,b)=>a+b.jar,0))<1e-6);assert(s.workers.every(a=>a.jar>=0&&a.jar<=10))}
 assert(s.done);assert.equal(s.ready,m===4);assert(Math.abs(s.carried)<1e-6);assert(Math.abs(s.stock-s.tank-s.lost-s.applied)<1e-6);
 console.log(m,policy,t/4,s.jars,s.tank,s.applied,s.lost);
}
assert.throws(()=>supply(450,73.3,defaults,5));

const mixed=supply(445,73.3,defaults,4);mixed.tick();mixed.order('far');for(let i=0;i<10;i++)mixed.tick();assert.equal(mixed.s.workers[0].section,0);assert.equal(mixed.s.workers[1].section,mixed.s.sections.length-1);while(!mixed.s.done)mixed.tick();assert(mixed.s.ready);

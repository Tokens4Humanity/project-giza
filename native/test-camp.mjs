import {session} from './engine.mjs';
import {path} from '../twin/camp.js';
import assert from 'node:assert/strict';
const create=()=>session({team:'RTS'});
const run=(s,seconds)=>{let f;for(;seconds>0;seconds-=30)f=s.advance(120*Math.min(30,seconds));return f};
assert(path([-72,50],[-72,56],[{at:[-72,53],size:[2,2]}]).some(p=>p[0]!==-72));
const s=await create();assert.equal(s.frame().squads.length,6);assert.equal(s.observe().bodies.length,1);
assert.throws(()=>s.issue({op:'teleport',x:-65,z:62}));assert.throws(()=>s.issue({op:'beam',x:-60,z:57.575}));assert.throws(()=>s.issue({op:'move',x:5,z:57}));
const place={op:'beam',x:-68,z:57,crew:1};s.issue(place);assert.throws(()=>s.issue({...place,crew:2}));assert.equal(s.frame().stores.wood,23);
assert.equal(run(s,1).stock.length,0);s.issue({op:'swap',crew:1});assert.equal(s.frame().squads[0].queued,1);
assert.equal(run(s,65).stock.length,1);s.issue({op:'press',crew:2,x:-69.4,z:57});run(s,30);
s.issue({op:'pad',crew:3,x:-76,z:60});s.issue({op:'tank',x:-75,z:54,crew:4});const f=run(s,600);
assert(f.stock.some(b=>b.kind==='fill'));assert.equal(f.stock.filter(b=>b.kind==='water').length,1);assert.equal(f.stores.water,2160);
s.close();
for(const groups of [1,6]){const q=await create();q.issue({op:'haul',x:-65,z:57.575,groups});let v=run(q,75);console.log(groups,'groups',v.phase,v.load);assert.equal(v.load[0]<-64,groups===6);q.close()}
const agent=await create();agent.issue({op:'foreman'});const end=run(agent,100);assert.equal(end.stock.length,4);assert(!end.foreman);assert.equal(end.stores.wood,20);assert(!end.done);assert(end.load[0]<-64);console.log(end.phase,end.load);agent.close();

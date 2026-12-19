import assert from 'node:assert/strict';
import {variant,spiral} from './variants.js';
import {progress} from './delivery.js';
import {defaults} from './workshop.js';
for(const angle of [6,7,8]){
 const lanes=spiral(angle);assert.equal(lanes.length,4);
 for(const lane of lanes){assert.equal(lane.at(-1).y,0);assert.equal(lane[0].y,-73.3);
  lane.slice(1).forEach((b,i)=>assert(Math.abs(Math.asin((b.y-lane[i].y)/b.distanceTo(lane[i]))*180/Math.PI-angle)<1e-6))}
}
function test(id,pass,inputs={},crew=48){const w=variant(id,{...defaults,crew},inputs);
 assert.equal(progress(w).miss,65);assert(Math.abs(progress(w).rise)<1e-6);
 for(let t=0;t<600000&&!w.done;t++)w.step();assert(w.done);assert.equal(progress(w).onMark,pass);
 console.log(id,crew,inputs,w.state,progress(w).rise.toFixed(3));return w}
assert.equal(test('B',true).stats.turns,3);test('B',false,{},10);
const j=test('J',true);assert.equal(j.stats.minRiders,59);assert(j.work>j.stats.reset_J);assert.equal(j.stats.standby,60);
const early=variant('J',defaults);for(let t=0;t<1200;t++)early.step();assert(progress(early).rise>1);assert(!early.log.some(x=>x.includes('climbs to reset')));
test('J',false,{riders:48});test('J',false,{riders:58});test('J',true,{riders:59});test('J',false,{post:.15},60);
test('K',false);const equal=test('K',false,{head:73.3});assert(Math.abs(equal.level+equal.stats.water_m3/500-73.3)<1e-5);
assert.equal(test('K',true,{head:80}).stats.water_m3,1172.8);

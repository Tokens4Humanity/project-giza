import assert from 'node:assert/strict';
import {variant} from './variants.js';
import {defaults} from './workshop.js';
import {progress} from './delivery.js';
function run(k,crew,opts={}){
 const w=variant(k,{...defaults,crew},opts);assert(Math.abs(progress(w).rise)<1e-6);assert.equal(progress(w).miss,65);
 for(let i=0;i<2200000&&!w.done;i++)w.step();assert(w.done);console.log(k,crew,w.state,w.time.toFixed(),progress(w).rise.toFixed(2));
 if(w.state==='At target · guided'){assert(progress(w).onMark);assert(w.work>=2500*9.81*73.3)}
 return w;
}
const c=run('C',48);assert(progress(c).onMark);assert.equal(c.route.filter(l=>l.mode==='gallery').length,4);
assert.equal(run('D',48).state,'Lever crew overloaded');const d=run('D',52);assert.equal(d.stats.strokes,713);assert.equal(d.stats.resets,d.stats.strokes);
const e=run('E',48);assert(e.stats.reset_J>1500*9.81*73.3);assert(e.stats.assist_N>0);assert.equal(e.stats.ballast,0);assert(run('E',48,{returnMu:.2}).stats.assist_N<0);
const f=run('F',48);assert.equal(f.stats.jars,358);assert(f.stats.prep_J>0);assert.equal(run('F',48,{water:2}).state,'Water supply exhausted');
assert.equal(run('G',60,{transfer:.2}).state,'Handoff stalled');assert.equal(run('G',48).state,'Lever crew overloaded');const g=run('G',55);assert.equal(g.stats.strokes,337);assert.equal(g.stats.ratio,3);assert.equal(g.stats.handoff_s,600);

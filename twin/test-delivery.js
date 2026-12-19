import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {World} from './workshop.js';

const lib=new URL('./node_modules/three/examples/jsm/libs/ammo.wasm.',import.meta.url).pathname;
const Ammo=Function('require','__dirname',readFileSync(lib+'js','utf8')+';return Ammo;')(createRequire(import.meta.url),process.cwd());
const A=await Ammo({wasmBinary:readFileSync(lib+'wasm')});
import {archived as delivery,progress,crane,referee} from './delivery.js';
import {defaults} from './workshop.js';
for(const k of process.argv.slice(2).join('')||'ABCDEFGHI'){
 const w=k==='I'?crane(defaults):new World(A);if(k!=='I')for(const a of delivery(k))w.act(a);
 const b=w.bodies.get('load'),state={};assert.equal(w.rig?.r.mass||b.mass,2500);assert(Math.abs(progress(w).rise)<.001);assert.equal(progress(w).miss,65);
 assert.equal(!!w.rig,k==='I');let outcome='';
 for(let i=0;i<120*9500&&!outcome;i++){
  w.step();outcome=referee(w,state);
  if(i%120===0){assert(Number.isFinite(b.p.y));assert(!progress(w).onMark||progress(w).rise>73.25)}
 }
 const m=progress(w);console.log(k,outcome,w.time.toFixed(2)+' s',m.rise.toFixed(2)+' m up',m.miss.toFixed(2)+' m offset');
 assert(outcome);assert.equal(m.onMark,'ABHI'.includes(k));if(m.onMark)assert(w.work>2500*9.81*73.3);
 w.remove();
}
const dropped=crane(defaults);while(dropped.time<45)dropped.step();dropped.act({op:'cut'});while(!dropped.rig.done)dropped.step();assert(!progress(dropped).onMark);assert(Math.abs(progress(dropped).rise)<.001);

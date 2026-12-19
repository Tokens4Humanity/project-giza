import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {World} from './workshop.js';

const lib=new URL('./node_modules/three/examples/jsm/libs/ammo.wasm.',import.meta.url).pathname;
const Ammo=Function('require','__dirname',readFileSync(lib+'js','utf8')+';return Ammo;')(createRequire(import.meta.url),process.cwd());
const A=await Ammo({wasmBinary:readFileSync(lib+'wasm')});
import {search} from './discovery.js';
import {delivery,progress,referee} from './delivery.js';
const bare=delivery('H');assert.deepEqual(bare,delivery('blank'));assert.equal(bare.length,1);
const e=search(73);
for(let n=0;n<12;n++){
 const w=new World(A),cmd=e.propose(bare[0]);assert.deepEqual(cmd[0],bare[0]);
 for(const a of cmd)w.act(a);const state={};let stop='';
 while(!stop&&w.time<7200){w.step();stop=referee(w,state);const p=w.get('load').p;if(!state.last||p.distanceTo(state.last)>.12){state.last=p.clone();state.at=w.time}if(w.time-state.at>30)stop='No net displacement'}
 const t=e.evaluate({...w.observe(),delivery:progress(w),settled:state.settled});
 console.log(n+1,t.parent,t.label,t.rise.toFixed(2),stop);assert(Number.isFinite(t.score));w.remove();
}
assert(e.trials.some(t=>t.parent));assert.equal(e.best.score,Math.max(...e.trials.map(t=>t.score)));assert(new Set(e.trials.map(t=>t.label)).size>3);

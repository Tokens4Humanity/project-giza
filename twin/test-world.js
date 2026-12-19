import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {World} from './workshop.js';
import {plan,names} from './experiments.js';
const lib=new URL('./node_modules/three/examples/jsm/libs/ammo.wasm.',import.meta.url).pathname;
const Ammo=Function('require','__dirname',readFileSync(lib+'js','utf8')+';return Ammo;')(createRequire(import.meta.url),process.cwd());
const A=await Ammo({wasmBinary:readFileSync(lib+'wasm')});
for(const k of Object.keys(names)){
 let w=new World(A);for(const a of plan(k))w.act(a);if(k!=='blank'){
 assert.equal(w.cables.length,k==='I'?1:0);
 let spin=0;for(let i=0;i<(k.length===1&&k!=='I'&&k!=='D'?12000:2200);i++){
  w.step();if(k==='logs')spin=Math.max(spin,w.get('log3').w.length());
 }
 if(k==='logs'){assert(spin>.1);assert(w.get('load').p.x>5)}
 if(k==='frame'){assert.equal(w.tasks.length,0);assert(Math.abs(w.get('lintel').p.y-2.22)<.015);assert(w.work>6000)}
 if(k==='float'){assert(Math.abs(w.pools.reduce((s,p)=>s+p.level*p.area,0)-115)<1e-6);assert(w.get('load').p.y>2.5)}
 if(k==='I')assert(w.get('load').p.y>1);
 if(k==='H')assert(w.get('load').p.x>30);
 assert(w.observe().bodies.every(b=>b.position.every(Number.isFinite)));
 console.log(k,w.get(k==='frame'?'lintel':'load').p.toArray().map(x=>x.toFixed(2)),w.work.toFixed(),w.events.at(-1));}w.remove()
}

const w=new World(A);assert.equal(w.observe().bodies.length,0);assert.equal(w.cables.length,0);
assert.throws(()=>w.act({op:'part',kind:'water',id:'air',d:[3,1,3],p:[10,10,10]}),/supported/);assert.equal(w.stock.water,120);
assert.throws(()=>w.act({op:'teleport'}));assert.throws(()=>w.act({op:'part',kind:'wood',id:'huge',d:[10,10,10],p:[4,5,4]}));
w.act({op:'part',kind:'stone',id:'load',p:[3,.45,6],d:[1,.9,1]});w.act({op:'carry',id:'load',to:[3,2,6],speed:.5});
for(let i=0;i<240;i++)w.step();assert(w.get('load').p.y<.46);w.remove();console.log('Workshop tests passed');

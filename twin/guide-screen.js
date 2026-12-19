// T-007: static lift-onset comparison, not a change to the live hoist.
import assert from 'node:assert/strict';
import {defaults,gain} from './ascent.js';
import {reeve} from './reeve.js';
const r={...defaults,crew:48};
const load=(r.mass+200)*r.g*1.025;
// Trace from the hauling end. Three quarter turns precede the first
// supporting leg; thereafter a half turn separates successive legs.
const turns=reeve(4,0).wheels.reverse().map(w=>Math.abs(w.end-w.start));
let angle=0;
const wraps=turns.map(t=>angle+=t).slice(2);
wraps.forEach((t,i)=>assert(Math.abs(t/Math.PI-(1.5+i))<1e-9));
const sliding=mu=>wraps.reduce((a,t)=>a+Math.exp(-mu*t),0);
const pull=mu=>load/sliding(mu);
assert.equal(sliding(0),4);
const cap=r.crew*r.effort;
let lo=0,hi=1;for(let j=0;j<60;j++){const m=(lo+hi)/2;if(pull(m)>cap)hi=m;else lo=m}
const cases=[['direct ideal',load],['two ideal',load/2],['four ideal',load/4],['four rotating',load/gain(r,4)],...[.02,.04,.05,.10].map(mu=>['four sliding '+mu,pull(mu)])];
console.table(cases.map(([setup,f])=>({setup,kN:+(f/1000).toFixed(3),workers:Math.ceil(f/r.effort),forceGate:f<=cap,lineGate:f<=r.line*1000})));
assert(pull(.02)<cap&&pull(.04)>cap&&pull(.1)>r.line*1000);
console.log('Sliding friction ceiling, force only',lo);

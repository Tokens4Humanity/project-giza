import assert from 'node:assert/strict';
import {H,D,R,step,create,sever,defaults,gain,dt} from './ascent.js';
import {reeve} from './reeve.js';
const near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<e,`${a} vs ${b}`);
function length(n,y){const {wheels,lines}=reeve(n,y);let total=0;
 for(const [i,w] of wheels.entries()){
  for(const [a,[x,b]] of [[w.start,lines[i][1]],[w.end,lines[i+1][0]]]){
   near(x,w.x+R*Math.cos(a));near(b,w.b+R*Math.sin(a));
  }
  total+=R*Math.abs(w.end-w.start);
 }
 for(const [[x,y],[a,b]] of lines){assert(Math.abs(x-a)<1e-8||Math.abs(y-b)<1e-8);total+=Math.hypot(x-a,y-b)}
 return total;
}
for(const n of [2,4,6,8,10]){
 near(length(n,0)-length(n,1),n);near(length(n,0)-length(n,H),H*n);
 near(gain({...defaults,loss:0},n),n);assert(gain(defaults,n)<n);
}
function run(s,until=q=>q.done){for(let i=0;i<900000&&!until(s)&&!s.done;i++)step(s);assert(until(s));return s}
for(let i=0;i<3;i++){
 const s=run(create(defaults,i));assert.equal(s.state,'Seated');near(s.y,H);near(s.x,D);near(s.travel,H*s.a.n+D,.03);
 assert(s.work>(defaults.mass+200)*defaults.g*H);console.log(s.a.name,s.a.n,s.time,s.work,s.travel,s.resets);
}
const drop=run(create(),s=>s.y>=12);sever(drop);run(drop);assert(drop.impact>14);near(drop.y,0);near(drop.tension,0);
assert.equal(run(create(defaults,0,2)).y,0);
for(const key of ['brake','line','anchor'])assert(run(create({...defaults,[key]:1},0,4)).cut);
const hold=run(create(),s=>s.wait>0);const height=hold.y;for(let i=0;i<1/dt;i++)step(hold);near(hold.y,height,.005);
assert.equal(run(create({...defaults,mu:.55})).state,'Stalled · insufficient pull');
console.log('Tackle geometry, travel, work, ground contact, traction, brake and overload tests passed');

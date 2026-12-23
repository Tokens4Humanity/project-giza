import {terraces,joints} from './terraces.js';
import {motion,arm,lineLength,position,initial,endAngle} from './carrier.js';
import assert from 'node:assert/strict';
import {cases,inputs,trial,lever,line,lift,short,long,g,R} from './mechanics.js';
import {levels,H,R as radius} from '../model.js';
import {create} from './models.js';
const eq=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol, a+' vs '+b);
const run=(id,change)=>trial(id,{...inputs(id),...change});
assert.equal(Object.keys(cases).length,6);
const straight=run('haul'),sloped=run('ramp'),hoist=run('lift');
eq(straight.demand_N,2650*g*.2);
eq(straight.walk_m,180);eq(straight.seconds,450);
eq(straight.handle_work_J*.75,straight.demand_N*3);
eq(straight.demand_N,run('ramp',{grade:0}).demand_N);
assert.ok(sloped.demand_N>straight.demand_N);
eq(run('haul',{radius:10}).available_N,straight.available_N/2);
eq(run('haul',{radius:10}).seconds,straight.seconds/2);
assert.ok(run('ramp',{mass:5000,radius:20,mu:.4,grade:30,crew:2}).margin_N<0);
eq(hoist.ideal_gain,360);eq(hoist.output_J,2500*9.81*.65);
eq(hoist.take_m,line(lift/2));eq(hoist.turns*2*Math.PI*R,hoist.walk_m);
assert.ok(hoist.margin_N>0 && run('lift',{radius:20,crew:2,mass:5000}).margin_N<0);
let work=0;
for(let i=0;i<1000;i++){
 const z=lift*((i+.5)/1000-.5),l=lever(z);
 eq(l.slope,(line(z+.000001)-line(z-.000001))/.000002,.00001);
 eq(Math.hypot(l.x-1.27,l.y-2.65),long);
 eq(Math.hypot(1.27-l.inner,z),short);
 const distance=line(z+lift/2000)-line(z-lift/2000);
 work+=distance*2500*g/l.slope;
}
eq(work,hoist.output_J,.01);
eq(run('tip').threshold_kg,1250);
eq(run('tip',{diameter:20}).capacity_kg,run('tip',{diameter:10}).capacity_kg*4);
assert.ok(run('tip').margin_N<0);
eq(run('steps').courses,9);eq(run('steps',{turn:90}).courses,7);
assert.equal(run('steps').reachable,false);
eq(run('quarry').mass_kg,2688);eq(run('quarry').fracture_area_m2,4.12);
eq(run('core').base_m,230.3);eq(run('core').height_m,146.6);
eq(run('core').first_block_m[2],1.48844);
eq(joints.at(-1),H);
for(let width=8;width<=16;width++)for(const [length,depth] of [[130,110],[110,85],[180,140]]){
 const p={...inputs('core'),width,length,depth};
 const s=trial('core',p),stages=terraces(p);
 eq(stages.length,2*width-1);
 let end=0,total=0;
 for(let j=0;j<stages.length;j+=2){
   const stage=stages[j],{side,first,span,lane,height}=stage;
   eq(first,end);end=stage.end;
   eq(span/height,2*radius/H);if(side>1)assert(lane>=1-1e-8);
   let prior=Infinity;
   for(const [k,b] of stage.batches.entries()){
     const w=2*radius*(1-b.y/H);
     const [a]=b.parts;
     eq(b.w,w);eq(b.h,joints[first+k+1]-joints[first+k]);
     if(first+k<203)eq(b.h,levels[first+k+1]-levels[first+k]);
     eq(a.sx+(side-1)*a.pitch,w);eq(a.sx,a.sz);assert(a.sx<=prior);
     prior=a.sx;
     const parts=[a];
     if(side>1){
       const gap=stages[j+1].batches[k];
       eq(gap.y,b.y);eq(gap.h,b.h);
       const [x,z]=gap.parts;
       eq(x.sx+a.sx,a.pitch);eq(x.sz,a.sz);eq(z.sx,w);eq(z.sz,x.sx);
       parts.push(x,z);
     }
     let area=0;
     for(const e of parts){
       eq(e.dx*e.cols,e.sx);eq(e.dz*e.rows,e.sz);assert(e.dx>0&&e.dz>0);
       area+=e.count*e.dx*e.dz;total+=e.count;
     }
     eq(area,w*w,1e-6);
   }
 }
 eq(end,217);eq(total,s.total);
}
function checkRig(model,p,t){
 const {rise,drop}=motion(t,p);
 const load=model.root.getObjectByName('Granite_load');
 eq(load.position.y,rise);eq(load.position.x,0);
 let arms=0,links=0;
 model.root.traverse(o=>{
   if(/^Lever(_|$)/.test(o.name)){
     arms++;
     eq(arm*p.ratio*(Math.sin(initial)-Math.sin(Math.abs(o.rotation.x))*Math.sign(o.position.z*-o.rotation.x)),drop);
   }
   if(o.parent===model.root&&/^Tension_line/.test(o.name)){eq(o.scale.y,lineLength);links++}
 });
 eq(arms,8);eq(links,8);
}
for(const stroke of [10,45,95])for(const ratio of [2,3,4]){
 const p={...inputs('carrier'),stroke,ratio},s=trial('carrier',p),model=create('carrier',p);
 eq(motion(0,p).rise,0);eq(motion(.5,p).rise,stroke/100);eq(motion(1,p).rise,0);
 for(let i=0;i<=24;i++){model.pose(i/24);checkRig(model,p,i/24)}
 // Check virtual work against gravity using midpoint integration over the angular sweep.
 let energy=0,delta=(endAngle(p)-initial)/1000;
 for(let j=0;j<1000;j++){
   const a=initial+(j+.5)*delta;
   const d=position(a+delta/2,ratio).drop-position(a-delta/2,ratio).drop;
   energy+=d*s.demand_N*position(a,ratio).jac/ratio;
 }
 eq(energy,s.output_J,.1);
 model.dispose();
}
for(const id in cases){
 const p=inputs(id),s=trial(id,p),model=create(id,p);
 const names=new Set();
 model.root.traverse(o=>{assert(!names.has(o.name));names.add(o.name)});
 for(const t of [0,.25,.5,.75,1]){
   model.pose(t);model.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
   const at=name=>model.root.getObjectByName(name);
   if(id==='lift'){
     const z=at('Lifted_block').position.y-.78-lift/2;
     eq(line(z),t*s.take_m,.000002);
     eq(Math.abs(at('Windlass').rotation.y)*p.radius/100,t*s.take_m,.000002);
     eq(at('Drive_drop').scale.y,lever(z).len,.000002);
   }
   if(id==='haul'||id==='ramp')eq(at('Loaded_sled').position.x+5.15,3*t);
   if(id==='carrier')checkRig(model,p,t);
   if(id==='core'){
     let visible=0;model.root.children.forEach(o=>{if(o.visible)visible+=o.userData.blocks});
     if(!t)eq(visible,terraces(p)[0].batches[0].count);if(t===1)eq(visible,s.total);
   }
 }
 model.dispose();
}
console.log('GC · 6 scenes, eight fixed links and full-scale masonry, static controls, negative cases and 1,000 virtual-work samples passed.');

let reaches=0;
for(let i=1;i<levels.length;i++){
 const a=run('steps',{course:i});
 eq(a.rise_m,levels[i]-levels[i-1]);
 if(a.reachable)reaches++;
 if(a.courses!==null)eq(a.offset_m,levels[i+a.courses]-levels[i]);
}
eq(reaches,104);
console.log('Verified 203 survey rises in the separate comparison.');

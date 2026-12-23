import {terraces} from './terraces.js';
// Fixed factorial screens, not probabilities. Only the declared combinations are tested.
import {writeFileSync,readFileSync} from 'node:fs';
import {levels} from '../model.js';
import {inputs,cases,trial,g,R,lift} from './mechanics.js';
const file=name=>new URL('../../experiments/gc/'+name,import.meta.url);
function record(name,data){
 const s=typeof data==='string'?data:JSON.stringify(data,null,2)+'\n';
 if(process.argv.includes('--check')){
   if(readFileSync(file(name),'utf8')!==s)throw Error('Recompute '+name);
 }else writeFileSync(file(name),s);
}
const rows=[],summary={},base={};
function explore(id,grid,pass){
 const options=Object.entries(grid);
 let count=0,within=0;
 function visit(i,p){
   if(i<options.length){
     const [key,values]=options[i];for(const v of values)visit(i+1,{...p,[key]:v});return;
   }
   const s=trial(id,p),ok=pass?.(s);within+=Number(!!ok);count++;
   rows.push({id,...p,...s,within:ok});
 }
 visit(0,inputs(id));
 summary[id]={count,within,outside:count-within};
}
for(const id in cases)base[id]={inputs:inputs(id),results:trial(id)};
const force=s=>s.margin_N>=0, common={mass:[2500,5000],crew:[2,4,6],radius:[5,10,15,20]};
explore('haul',{...common,mu:[.1,.2,.3,.4],efficiency:[50,75,90]},force);
explore('ramp',{...common,grade:[4,7,10,15,25],mu:[.1,.2,.3,.4]},force);
explore('lift',{...common,efficiency:[50,75,90]},force);
explore('tip',{mass:[1500,2500,3500],diameter:[10,14,16,20,24,26],density:[400,600,800]},force);
explore('steps',{rise:[50,60,65,70,80,100],run:[40,55,70,85,100,120],turn:[0,90]},s=>s.offset_m<5.1&&s.reachable);
explore('carrier',{tonnes:[40,60,70,100],stroke:[20,45,95],ratio:[2,2.5,3,3.5,4],efficiency:[50,75,90]});
// A control for Gabriel's proposed repeatable 100 m haul. The capstan has finite storage.
// Wind a 38 mm rope over 0.38 m of working height. No credit for resetting the load.
function spool(distance,drums,mu,angle,layered){
 const need=(2500+150)*g*(Math.sin(angle*Math.PI/180)+mu*Math.cos(angle*Math.PI/180));
 let walked=0,moved=0,turns=0,peak=0;
 while(moved<distance-1e-8){
   const radius=.05+(layered?Math.floor(turns/10)*.038:0);
   const effort=need*radius/(drums*4*R*.75);
   peak=Math.max(peak,effort);if(effort>200)break;
   const turn=Math.min(1,(distance-moved)/(2*Math.PI*radius));
   walked+=2*Math.PI*R*turn;moved+=2*Math.PI*radius*turn;turns+=turn;
 }
 return {drums,angle,mu,layered,need_N:need,peak_including_stall_N:peak,moved_m:moved,completed:moved>=distance-1e-8,
   turns,walked_per_person_m:walked,motion_minutes:walked/.4/60,worker_hours:drums*4*walked/.4/3600};
}
const drum_runs=[];
for(const angle of [0,7])for(const drums of [1,2])for(const layered of [false,true])drum_runs.push(spool(100,drums,.2,angle,layered));
// Communication is a sensitivity variable, not a reconstruction of actual ancient practice.
const holds=[];
for(const call_delay_s of [0,10,30])for(const reset_s of [0,120,600]){
 const strokes=Math.ceil(73.3/.65),joints=strokes-1;
 const seconds=base.lift.results.seconds*strokes+2*strokes*call_delay_s+joints*reset_s;
 holds.push({strokes,call_delay_s,reset_s,serial_hours:seconds/3600,operator_hours:8*seconds/3600});
}
// Matched jobs isolate the machine from slope and surface resistance.
// For each surface, fix the payload, distance and speed at the moving contact.
const paired=[];
for(const grade of [0,7])for(const mu of [.1,.2,.3,.4]){
 const p={...inputs('ramp'),grade,mu},r=trial('ramp',p);
 const direct=r.direct_crew*r.direct_seconds,driven=p.crew*r.seconds;
 paired.push({grade,mu,demand_N:r.demand_N,direct_crew:r.direct_crew,drum_crew:p.crew,
   direct_person_s:direct,drum_person_s:driven,drum_to_direct_labor:driven/direct,
   drum_effort_N:r.effort_N,within:r.margin_N>=0});
}
if(paired.some(x=>!x.within))throw Error('Revisit paired comparison, insufficient torque');
const courses=levels.slice(1).map((top,i)=>{
 const sample=turn=>trial('steps',{...inputs('steps'),course:i+1,turn});
 const a=sample(0),b=sample(90);
 return {course:i+1,top_m:top,rise_m:a.rise_m,inferred_run_m:a.run_m,strokes:a.strokes_per_course,
   shortfall_m:Math.max(0,a.shortfall_m),offset_0_m:a.offset_m,offset_90_m:b.offset_m};
});
const survey=[lift-.05,lift,lift+.05].map(stroke_m=>({stroke_m:+stroke_m.toFixed(2),one_stroke:courses.filter(t=>t.rise_m<=stroke_m).length,
  strokes_with_reset_each_course:courses.reduce((a,t)=>a+Math.ceil(t.rise_m/stroke_m),0)}));
const fields=Object.keys(courses[0]);
record('courses.csv',[fields.join(','),...courses.map(r=>fields.map(k=>r[k]??'').join(','))].join('\n')+'\n');
console.log(survey);
// For the compact mechanism, report demand without inferring an available driving force.
const arms=rows.filter(r=>r.id==='carrier');

summary.carrier={count:arms.length,minimum_peak_N:Math.min(...arms.map(r=>r.peak_effort_N)),
 maximum_peak_N:Math.max(...arms.map(r=>r.peak_effort_N)),minimum_clearance_m:Math.min(...arms.map(r=>r.handle_clearance_m))};
const masonry=['course,source,base_m,height_m,envelope_width_m,piles_per_side,pile_width_m,block_x_m,block_z_m,pile_blocks,infill_blocks'];
const stages=terraces(inputs('core'));
for(let i=0;i<stages.length;i+=2){
 const stage=stages[i];
 stage.batches.forEach(({i:index,h,y,w,parts,count},k)=>{
   const a=parts[0],round=n=>+n.toFixed(6);
   masonry.push([index+1,index<203?'Petrie_NE':'estimated',round(y),round(h),round(w),stage.side,
     round(a.sx),round(a.dx),round(a.dz),count,stages[i+1]?.batches[k].count??0].join(','));
 });
}
record('masonry.csv',masonry.join('\n')+'\n');
const columns=[...new Set(rows.flatMap(r=>Object.keys(r)))];
record('screen.csv',[columns.join(','),...rows.map(r=>columns.map(c=>r[c]??'').join(','))].join('\n')+'\n');
record('results.json',{version:3,base,summary,paired,drum_runs,holds,survey});
console.log(rows.length,summary);
for(const s of drum_runs)console.log(s.angle,s.drums,s.layered,s.moved_m.toFixed(2),s.motion_minutes.toFixed(1),s.peak_including_stall_N.toFixed(1));
console.log(holds[0],holds[4]);

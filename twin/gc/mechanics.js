import {tally} from './terraces.js';
import {carrierTest} from './carrier.js';
// Project Giza, HYP-GC. SI. These are exploratory force, work and geometry bounds.
import {levels,H,R as halfBase} from '../model.js';
export const g=9.81, R=3, short=.94, long=6*short, lift=.65, pivot=2.65, post=1.27, fairlead=6.9, eye=.32;
const deg=Math.PI/180;
const spec=(label,min,max,step,value,unit='')=>({label,min,max,step,value,unit});
const mass=spec('Block mass',1000,5000,250,2500,'kg'), radius=spec('Winding radius',5,20,1,5,'cm'),
 crew=spec('People per drum',2,6,1,4), efficiency=spec('Drive efficiency',40,100,5,75,'%'),
 mu=spec('Sliding friction',.1,.4,.01,.2), grade=spec('Incline',0,30,1,7,'°');
export const cases={
 lift:['Paired lift','Timber lift','Two rotating crossbars draw down the long arms. Four short ends lift the slings together.',{mass,radius,crew,efficiency}],
 haul:['Sled','The válvula','A crew walks around a vertical drum. The rope winds in slowly as a loaded sled moves toward the anchor.',{mass,radius,crew,mu,efficiency}],
 ramp:['Ramp','Inclined haul','Igor’s hybrid uses Gabriel’s drum on an inclined haul road. Compare the same sled with a level pull.',{mass,radius,grade,mu,crew}],
 carrier:['Heavy load','Four pairs of levers','Two timber frames flank a granite beam. At each of four slings, opposing levers lift the stone together.',{tonnes:spec('Stone mass',20,100,5,60,'t'),ratio:spec('Arm ratio',2,4,.5,3),stroke:spec('Lift',10,95,5,45,'cm'),efficiency}],
 quarry:['Quarry','Splitting the stone','Gabriel proposed thermal cracking followed by wooden wedges. The animation assumes a split and asks how much rock it releases.',{depth:spec('Block depth',60,180,10,100,'cm'),density:spec('Rock density',2000,2700,50,2400,'kg/m³')}],
 core:['Small pyramids','Khufu at full scale','Gabriel’s sequence starts with small limestone pyramids. The builders fill the lanes between them, then repeat on the new terrace.',{width:spec('Piles per side',8,16,1,12),length:spec('Target block length',110,180,5,130,'cm'),depth:spec('Target block depth',85,140,5,110,'cm')}],
};
// Analytical comparisons retained for reproducibility, outside the GC visual lineup.
const controls={steps:[0,0,0,{course:spec('',0,203,1,0),rise:spec('',40,120,5,70),run:spec('',40,120,5,55),turn:spec('',0,90,90,0)}],
 tip:[0,0,0,{mass,diameter:spec('',10,26,1,16),density:spec('',350,900,25,600)}]};
export const inputs=id=>Object.fromEntries(Object.entries((cases[id]??controls[id])[3]).map(([k,s])=>[k,s.value]));
// z is the signed vertical displacement of one short end from its pivot.
export function lever(z){
 const u=Math.sqrt(short**2-z**2),x=post+6*u,y=pivot-6*z;
 const len=Math.hypot(x-fairlead,y-eye);
 // derivative of paid-out rope length, magnitude per metre of load rise
 return {x,y,len,inner:post-u,slope:6*((x-fairlead)*z/u+(y-eye))/len};
}
export function line(z){return lever(-lift/2).len-lever(z).len}
export function trial(id,p=inputs(id)){
 const {mass:m,crew:n,radius,efficiency=75,grade=0,mu}=p;
 const eta=efficiency/100,r=radius/100,w=m*g;
 // 200 N effort ceiling per person, 80 W at 0.4 m/s, as in the yard.
 const pull=n*200*R/r*eta;
 if(id==='haul'||id==='ramp'){
   const a=grade*deg,weight=(m+150)*g,need=weight*(Math.sin(a)+mu*Math.cos(a));
   const along=3, walk=along*R/r;
   return {demand_N:need,available_N:pull,margin_N:pull-need,turns:along/(2*Math.PI*r),
    travel_m:along,walk_m:walk,seconds:walk/.4,handle_work_J:need*along/eta,
    effort_N:need*r/(n*R*eta),gain:R/r,torque_Nm:need*r,drum_shear_Pa:2*need*r/(Math.PI*(r-.019)**3),
    direct_crew:Math.ceil(need/200),direct_seconds:along/.4};
 }
 if(id==='lift'){
   const low=Math.min(...Array.from({length:201},(_,i)=>lever(lift*(i/200-.5)).slope));
   const take=line(lift/2), leverEta=.8,need=w/(2*low*leverEta);
   return {demand_N:need,available_N:pull,margin_N:pull-need,turns:take/(2*Math.PI*r),
    take_m:take,walk_m:take*R/r,seconds:take*R/(r*.4),ideal_gain:6*R/r,min_gain:low*R/r*eta*leverEta,
    output_J:w*lift,handle_work_J:w*lift/(eta*leverEta),peak_effort_N:need*r/(n*R*eta),
    per_tip_N:w/4,beam_moment_Nm:w/4*short,beam_stress_Pa:32*(w/4*short)/(Math.PI*.2**3)};
 }
 if(id==='tip'){
   const pole=p.density*Math.PI*(p.diameter/200)**2*(long+short);
   const capacity=2*pole*(long-short)/(2*short);
   return {poles_kg:2*pole,capacity_kg:capacity,threshold_kg:m/2,margin_N:(capacity-m/2)*g,
     required_diameter_cm:200*Math.sqrt((m/2)*short/(p.density*Math.PI*(long+short)*(long-short)))};
 }
 if(id==='steps'){
   const across=p.turn===90?4.30:5.08;
   const profile=staircase(p), first=profile[0];
   const foot=profile.find(t=>t.x<=across+1e-8 && t.x+t.width>across+1e-8);
   return {across_m:across,courses:foot?.index??null,offset_m:foot?foot.top-first.top:null,
     rise_m:first.height,run_m:first.width,stroke_m:lift,shortfall_m:first.height-lift,
     strokes_per_course:Math.ceil(first.height/lift),strokes_73m:Math.ceil(73.3/lift),reachable:first.height<=lift};
 }
 if(id==='carrier')return carrierTest(p,g);
 if(id==='quarry'){
   const volume=1.4*.8*p.depth/100;
   return {volume_m3:volume,mass_kg:volume*p.density,fracture_area_m2:1.4*.8+(1.4+2*.8)*p.depth/100};
 }
 if(id==='core'){
   const a=tally(p);
   return {...a,infill_fraction:a.infill/a.total};
 }
 throw Error('Unknown experiment');
}

// Local section from a selected NE rise, with ideal face setbacks inferred from the twin.
// Stop at the last surveyed level. No support can be inferred above it.
export function staircase(p){
 const steps=[];
 let x=0,top=0;
 for(let i=0;x<5.08+1.3;i++){
   const j=p.course+i;
   if(p.course && j>=levels.length)break;
   const height=p.course?levels[j]-levels[j-1]:p.rise/100;
   const width=p.course?height*halfBase/H:p.run/100;
   top+=height;
   steps.push({index:i,height,width,top,x});
   x+=width;
 }
 return steps;
}

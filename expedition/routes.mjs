// T-012: network screen, not a physical construction replay or a historical claim.
import {spiral} from '../twin/variants.js';
import {H} from '../twin/ascent.js';
import {Z} from '../twin/delivery.js';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const g=9.81,slope=Z/H,lanes=spiral(7);
const inputs={laneWidth:3.8,bridgeDepth:.4,passageHeight:2.2,clearWidth:2.0,stone:2500,car:200,riders:60,riderKg:70,trackMu:.20,postMu:.08,loadedSpeed:.35,emptySpeed:.50,handlingSeconds:180,returnEfficiency:.85,effort:200,power:80};
// At any face, plane setback = height * slope. For a horizontal strip
// d metres in from its nominal edge the rail plane is d/slope above the strip.
function intersections(){const results=[];
 for(const [i,path] of lanes.entries())for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j];if((a.z-Z)*(b.z-Z)>=0)continue;
  const p=a.clone().lerp(b,(Z-a.z)/(b.z-a.z));const y=p.y+H;
  const inset=Math.min(p.x+Z,3*Z-p.x)-slope*y;
  results.push({lane:i+1,leg:j,face:p.x<Z?'stone':'ballast',height:y,inset,centerHead:inset/slope-inputs.bridgeDepth});
 }
 return results.sort((a,b)=>a.height-b.height);
}
function clear(extra=0,height=inputs.passageHeight){const width=inputs.laneWidth;
 // extra is horizontal inward shift of entire lane relative to the face.
 return Math.max(0,Math.min(width,width+extra-slope*(height+inputs.bridgeDepth)));
}
function ballast(h=H,mass=inputs.stone,riders=inputs.riders,mu=inputs.trackMu,post=inputs.postMu){
 const angle=Math.atan(1/slope),s=Math.sin(angle),c=Math.cos(angle),length=h/s;
 const loss=Math.exp(2*angle*post),demand=(mass+inputs.car)*g*(s+mu*c)*loss;
 const perKg=g*(s-mu*c),margin=(riders*inputs.riderKg+inputs.car)*perKg-demand;
 const threshold=Math.floor((demand/perKg-inputs.car)/inputs.riderKg)+1;
 // Equal empty cars: potential cancels. Pay rolling/sliding and guide losses.
 const resetForce=inputs.car*g*((s+mu*c)*loss-(s-mu*c))/inputs.returnEfficiency;
 const cycle=length/inputs.loadedSpeed+length/inputs.emptySpeed+inputs.handlingSeconds;
 const climbSeconds=inputs.riderKg*g*h/inputs.power;
 return {length,margin,threshold,resetForce,resetJ:resetForce*length,climbJ:riders*inputs.riderKg*g*h,cycle,climbSeconds,minCohorts:Math.ceil((length/inputs.loadedSpeed+climbSeconds)/cycle),hourly:margin>0?3600/cycle:0};
}
// Gate A stops at the foot. Its optional arrivals are the only input to Gate B.
// This is steady flow with ample buffers. A low delivery rate can starve the routes.
function gateA(ratePerHour){assert(ratePerHour>=0);return {commodity:'standard limestone',unitKg:2500,at:'base yard',perHour:ratePerHour}}
function gateB(manifest,{roads=4,headway=8,lifts=0,shift=0,stations=0,serviceMin=0}={}){
 assert.equal(manifest.at,'base yard');const lift=ballast(H,manifest.unitKg);
 const roadCapacity=roads*60/headway;
 if(lifts&&clear(shift)<inputs.clearWidth)return {status:'crossing blocked',roadCapacity};
 const ascent=roadCapacity+lifts*lift.hourly;
 const placing=stations?stations*60/serviceMin:Infinity;
 return {status:'conditional',roadCapacity,ascent,throughput:Math.min(manifest.perHour,ascent,placing)};
}
const cases=[['Four haul lanes',{roads:4}],['Three haul + one access',{roads:3}],['Add one opposed lift, no bypass',{roads:3,lifts:1}],['Local 0.5 m recess at crossings',{roads:3,lifts:1,shift:.5}],['Two opposed lifts + recesses',{roads:3,lifts:2,shift:.5}],['Two lifts, one 3-minute hook for every stone',{roads:3,lifts:2,shift:.5,stations:1,serviceMin:3}]];
const scenarios=cases.map(([name,params])=>({name,params,ample:gateB(gateA(100),params),limited:gateB(gateA(20),params)}));
const cross=intersections(),lift=ballast();
const beams=[50.82,67.76].map(t=>({tonnes:t,endReactionKN:t*g/2,ballastRiders:ballast(48.84,t*1000).threshold,idealRiseMJ:t*g*48.84/1000}));
// Re-use ONLY workers normally due to walk down. Each worker can board once
// per ordinary haul; the ballast car's arrivals do not generate more riders.
export function relay({lifts=1,share=1,crew=48,headway=8,feed=100}={}){
 const ordinary=Math.min(feed,3*60/headway),arrivals=ordinary*crew;
 const demand=lifts*lift.hourly*inputs.riders;
 const served=Math.min(feed-ordinary,demand/inputs.riders,arrivals*share/inputs.riders);
 return {lifts,share,crew,headway,feed,ordinary,arrivals,demand,minimumShare:demand/arrivals,served,net:ordinary+served,walkDown:arrivals-served*inputs.riders};
}
const returns=[relay(),relay({lifts:2}),relay({lifts:2,share:.5}),relay({lifts:2,share:.25}),relay({lifts:2,feed:20})];
assert(Math.abs(returns[2].net-31.5)<1e-6);assert.equal(returns[4].served,0);
const result={inputs,returns,plan:lanes.map(l=>l.map(p=>[p.x,p.y+H,p.z])),cross,usableWidth:clear(),shiftNeeded:inputs.clearWidth-clear(),lift,beams,scenarios};
assert.equal(cross.length,8);assert(cross.every(c=>Math.abs(c.inset-1.9)<1e-6));assert(clear()<2&&clear(.5)>2);assert.equal(lift.threshold,59);assert.equal(ballast(H,2500,58).hourly,0);assert(lift.resetJ>0&&lift.minCohorts>=2);assert.equal(gateB(gateA(0)).throughput,0);assert.equal(scenarios[2].ample.status,'crossing blocked');assert.equal(scenarios.at(-1).ample.throughput,20);
writeFileSync(new URL('screen.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.table(cross);console.log(lift,beams,clear(),clear(.5));console.table(scenarios.map(s=>[s.name,s.ample.throughput,s.limited.throughput]));

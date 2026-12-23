// Nominal masonry cells in metres. Only the NE joint levels are survey transcriptions.
import {levels,H,R,radius} from '../model.js';
const missing=14, summit=levels.at(-1);
export const joints=levels.concat(Array.from({length:missing},(_,i)=>summit+(H-summit)*(i+1)/missing));
const slope=2*R/H;
export function terraces({width,length,depth}){
 const stages=[];
 let first=0;
 for(let side=width;side>0;side--){
   const bottom=joints[first],base=2*radius(bottom);
   // Choose the highest joint that still leaves at least one metre between piles.
   const limit=bottom+(base-(side-1))/(side*slope);
   const end=joints.findLastIndex(z=>z<=limit+1e-8);
   const height=joints[end]-bottom,span=height*slope,lane=side===1?0:(base-side*span)/(side-1);
   const pitch=span+lane;
   const layers=[[],[]];
   for(let i=first;i<end;i++){
     const y=joints[i],h=joints[i+1]-y,w=2*radius(y),b=slope*(joints[end]-y);
     const gap=pitch-b;
     // Keep the pile centres fixed. At each joint tile the residual lanes in two directions.
     // Each patch has a regular grid of nominal stones. Alternate the long axis.
     const patch=(sx,sz,nx,nz)=>{
       const cols=Math.max(1,Math.round(100*sx/(i%2?depth:length)));
       const rows=Math.max(1,Math.round(100*sz/(i%2?length:depth)));
       return {sx,sz,nx,nz,pitch,cols,rows,dx:sx/cols,dz:sz/rows,count:cols*rows*nx*nz};
     };
     const batch=parts=>({i,y,h,w,parts,count:parts.reduce((s,p)=>s+p.count,0)});
     layers[0].push(batch([patch(b,b,side,side)]));
     if(side>1)layers[1].push(batch([patch(gap,b,side-1,side),patch(w,gap,1,side-1)]));
   }
   for(const [kind,batches] of layers.entries())if(batches.length){
     stages.push({side,first,end,bottom,height,span,lane,fill:!!kind,batches,count:batches.reduce((v,b)=>v+b.count,0)});
   }
   first=end;
 }
 return stages;
}
export function assembly(stages,q){
 const progress=q*stages.length,index=Math.min(stages.length-1,Math.floor(progress));
 const stage=stages[index];
 const shown=Math.min(stage.batches.length,1+Math.floor((progress-index)*stage.batches.length*1.35));
 return {index,stage,shown};
}
export function tally(p){
 const stages=terraces(p),base=stages[0],stone=base.batches[0].parts[0];
 const sum=fill=>stages.filter(s=>s.fill===fill).reduce((a,s)=>a+s.count,0);
 const piles=sum(false),infill=sum(true),n=p.width;
 return {piles,infill,total:piles+infill,stacks:n*(n+1)*(2*n+1)/6,terraces:n-1,courses:joints.length-1,
   base_m:2*R,height_m:H,first_span_m:base.span,first_height_m:base.height,lane_m:base.lane,
   first_courses:base.end,first_block_m:[stone.dx,stone.dz,joints[1]],surveyed:levels.length-1,estimated:missing};
}

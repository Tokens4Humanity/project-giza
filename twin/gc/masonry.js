import * as T from 'three';
import {terraces,assembly} from './terraces.js';

// Reuse identical panels. Each cell has separate vertices on all six sides and its own tone.
// Faces meet at their nominal beds. A narrow recessed joint separates adjacent faces in plan.
function panel(cols,rows){
 const base=new T.BoxGeometry(.986,1,.985);
 const {position,normal}=base.attributes;
 const v=[],n=[],c=[],idx=[];
 for(let x=0;x<cols;x++)for(let z=0;z<rows;z++){
   const k=v.length/3,shade=.925+.075*Math.sin(43*x+17*z+Math.sin(7*x*z));
   for(let j=0;j<position.count;j++){
     v.push(position.getX(j)+x-(cols-1)/2,position.getY(j),position.getZ(j)+z-(rows-1)/2);
     n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
     c.push(shade,shade,shade);
   }
   for(const j of base.index.array)idx.push(k+j);
 }
 base.dispose();
 const g=new T.BufferGeometry();
 for(const [key,a] of [['position',v],['color',c],['normal',n]])g.setAttribute(key,new T.Float32BufferAttribute(a,3));
 g.setIndex(idx);g.computeBoundingBox();return g;
}
export function masonry(root,p,portable,geo,item,group,callbacks){
 const stages=terraces(p),rows=[];
 for(const [si,stage] of stages.entries()){
   const {batches,fill}=stage;
   for(const [bi,batch] of batches.entries()){
     const {i,h,y,parts,count}=batch;
     const o=group(root,(fill?'Infill_':'Piles_')+(i+1));
     o.userData={blocks:count,level_m:y,rise_m:h,course:i+1,source:i<203?'Petrie NE transcription':'Estimated summit',
       appear_s:2*(si+bi/(batches.length*1.35))};
     for(const a of parts){
       const {cols,nx,nz,pitch,dx,dz}=a;
       const g=geo('panel_'+cols+'_'+a.rows,()=>panel(cols,a.rows));
       const color=fill?0xd89e5e:0xf0d6aa;
       const label='Masonry_'+(i+1);
       const seed=item(o,label,g,color,[0,0,0]);
       const inst=portable?null:new T.InstancedMesh(g,seed.material,nx*nz);
       if(inst){
         o.remove(seed);o.add(inst);inst.name=label;
         inst.castShadow=inst.receiveShadow=true;inst.frustumCulled=false;
       }
       // Insert perimeter pieces first so the viewer can skip fully buried interior panels.
       const points=[];
       for(let x=0;x<nx;x++)for(let z=0;z<nz;z++){
         points.push({x:(x-(nx-1)/2)*pitch,z:(z-(nz-1)/2)*pitch,outer:!x||!z||x===nx-1||z===nz-1});
       }
       points.sort((a,b)=>Number(b.outer)-Number(a.outer));
       for(const [j,t] of points.entries()){
         const mesh=portable&&j?item(o,label,g,color,[0,0,0]):seed;
         mesh.scale.set(dx,h,dz);mesh.position.set(t.x,y+h/2,t.z);
         if(inst){mesh.updateMatrix();inst.setMatrixAt(j,mesh.matrix)}
       }
       if(inst){
         inst.userData.edge=points.filter(t=>t.outer).length;
         inst.computeBoundingBox();
       }
     }
     rows.push({o,si,bi,i});
   }
 }
 callbacks.push(q=>{
   const {index,stage,shown}=assembly(stages,q);
   const sealed=stage.fill?stage.first+shown:stage.first;
   for(const {o,si,bi,i} of rows){
     const visible=si<index||si===index&&bi<shown;
     if(portable)o.scale.setScalar(visible?1:1e-7);
     else{
       o.visible=visible;
       if(visible)for(const mesh of o.children)mesh.count=i<sealed-1?mesh.userData.edge:mesh.instanceMatrix.count;
     }
   }
 });
}

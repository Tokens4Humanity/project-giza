import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack} from 'three';
import {create} from './models.js';

export async function binary(id,p){
 const {root,pose,dispose}=create(id,p,true);
 if(id==='core'){
   const duration=2*(2*p.width-1);
   const tracks=root.children.filter(o=>o.userData.appear_s>0).map(o=>{
     const when=o.userData.appear_s;
     const track=new VectorKeyframeTrack(o.uuid+'.scale',[0,when,duration],
       [1e-7,1e-7,1e-7,1,1,1,1,1,1]);
     track.setInterpolation(2300);return track;
   });
   pose(0);
   try{return await new GLTFExporter().parseAsync(root,{binary:true,animations:[new AnimationClip('Join the small pyramids',duration,tracks)]})}
   finally{dispose()}
 }
 const objects=[];root.traverse(o=>objects.push(o));
 const seconds=8;
 const samples=id==='carrier'?96:240, times=Array.from({length:samples+1},(_,i)=>i*seconds/samples);
 const states=objects.map(()=>({position:[],quaternion:[],scale:[]}));
 for(let i=0;i<=samples;i++){
   pose(i/samples);
   objects.forEach((o,j)=>{
     for(const key of Object.keys(states[j])){
       const v=states[j][key],a=o[key].toArray();
       if(key==='quaternion' && v.length && a.reduce((s,n,k)=>s+n*v[v.length-4+k],0)<0)for(let k=0;k<4;k++)a[k]*=-1;
       v.push(...a);
     }
   });
 }
 const tracks=[];
 objects.forEach((o,j)=>{
   for(const [key,v] of Object.entries(states[j])){
     const rot=key==='quaternion';
     if(v.some((s,k)=>Math.abs(s-v[k%(rot?4:3)])>1e-8)){
       const Track=rot?QuaternionKeyframeTrack:VectorKeyframeTrack;
       const t=new Track(o.uuid+'.'+key,times,v);
       tracks.push(t);
     }
   }
 });
 pose(0);
 try{
   return await new GLTFExporter().parseAsync(root,{binary:true,animations:[new AnimationClip('GC requested motion',seconds,tracks)]});
 }finally{dispose()}
}

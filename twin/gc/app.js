import {terraces,assembly} from './terraces.js';
import {stations,postZ,pinY} from './carrier.js';
import {H,R} from '../model.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {cases,inputs,trial} from './mechanics.js';
import {create} from './models.js';
import {binary} from './export.js';
const $=q=>document.querySelector(q),el=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e};
const canvas=$('canvas'),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,1400);
let renderer;
try{
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));
}catch(e){
 $('#failed').hidden=false;$('#failed').textContent='3D preview needs WebGL. Use Save GLB to open the model in Blender. The calculations below still work.';
}
const controls=new OrbitControls(camera,canvas);
controls.minZoom=.42;controls.maxZoom=60;controls.maxPolarAngle=Math.PI*.499;controls.screenSpacePanning=true;
const sky=new T.HemisphereLight(0xfffaf1,0xc3d1d6,1.98);
const sun=new T.DirectionalLight(0xfff0d7,2.02);sun.position.set(-6,16,8);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:54});
sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;sun.shadow.radius=3;
const rim=new T.DirectionalLight(0xf8fdff,1.18);rim.position.set(6,5,-12);
const ground=new T.Mesh(new T.PlaneGeometry(1600,1600),new T.ShadowMaterial({opacity:.16,color:0x403628}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
const grid=new T.GridHelper(120,120,0xb7c4c0,0xb7c4c0);grid.material.transparent=true;grid.material.opacity=.29;
scene.add(ground,grid,sun,rim,sky);
let id,p,model,box,focus,view='Orbit',playing=false,q=.43,last=0,dirty=true;
let stages=[],stageIndex=-1;
function courseDetail(){
 const t=stages[stageIndex];
 const pitch=t.span+t.lane;
 focus.set(t.side%2?0:pitch/2,t.bottom+.48*t.height,(t.side-1)*pitch/2);
}
function stageInfo(){
 if(id!=='core')return;
 const {index,stage}=assembly(stages,q);
 if(index===stageIndex)return;
 stageIndex=index;
 render();
 const array=stage.side===1?'final pyramid':stage.side+' × '+stage.side+' array';
 $('#intro').textContent='The '+array+' spans courses '+(stage.first+1)+'–'+stage.end+'. '+(stage.end>203?'Courses above 203 are estimated.':'Heights follow the northeast survey.');
 if(focus){courseDetail();if(view==='Detail')frame()}
 $('#stage').textContent=stage.side===1?'Place the last pyramid':stage.fill?'Fill the gaps and level the terrace':'Build '+stage.side**2+' small pyramids';
 $('#back').disabled=index===0;$('#next').disabled=index===stages.length-1;
}
function showStage(i){
 press(false);
 q=i===stages.length-1?1:(i+.90)/stages.length;
 $('#scrub').value=1000*q;model.pose(q);stageInfo();mark();
}
$('#back').onclick=()=>showStage(stageIndex-1);
$('#next').onclick=()=>showStage(stageIndex+1);
const mark=()=>{dirty=true};
controls.addEventListener('change',mark);
const frame=()=>{
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!model)return;
 renderer?.setSize(w,h,false);
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const aspect=w/h, d=view==='Detail',side=view==='Side',plan=view==='Plan';
 $('#hint').hidden=d;
 const target=d?focus:center;
 const v=d&&id==='carrier'?[.68,.46,1]:d&&id==='core'?[.35,.61,1]:side?[0,.025,1]:plan?[0,1,.001]:id==='lift'?[.64,.52,1]:id==='steps'?[-.87,.55,1]:id==='ramp'?[-.65,.45,1]:id==='carrier'?[.96,.90,1]:id==='core'?[.66,1.13,1]:[.6,.59,1];
 camera.position.copy(target).add(new T.Vector3(...v).normalize().multiplyScalar(id==='core'?550:53));
 controls.target.copy(target);
 camera.zoom=1;camera.lookAt(target);camera.updateMatrixWorld();
 // Fit the projected extremes of the parts, including both ends of a stroke.
 let xmax=0,ymax=0,lo=Infinity,hi=-Infinity;
 for(const point of box.samples){
   const a=point.clone().applyMatrix4(camera.matrixWorldInverse);
   lo=Math.min(lo,a.y);hi=Math.max(hi,a.y);xmax=Math.max(xmax,Math.abs(a.x));ymax=Math.max(ymax,Math.abs(a.y));
 }
 if(!d&&id==='core'){
   const shift=new T.Vector3(0,(lo+hi)/2,0).applyQuaternion(camera.quaternion);
   camera.position.add(shift);controls.target.add(shift);ymax=(hi-lo)/2;
 }
 const span=id==='core'?stages[stageIndex].span:0;
 const z=d?(id==='core'?Math.max(.74*span,.763*span/aspect):id==='carrier'?Math.max(1.75,2.1/aspect):Math.max(3,3.8/aspect)):Math.max(ymax*(id==='core'?1.31:id==='carrier'?1.24:1.35),xmax*1.09/aspect);
 camera.left=-z*aspect;camera.right=z*aspect;camera.top=z;camera.bottom=-z;
 camera.updateProjectionMatrix();controls.update();mark();
 for(const b of $('#view').children)b.setAttribute('aria-pressed',String(b.textContent===view));
};
function geometry(reset){
 const old=model;
 if(old){scene.remove(old.root);old.dispose()}
 model=create(id,p);scene.add(model.root);
 if(reset){
   box=new T.Box3();box.samples=[];
   for(const t of [0,.5,1]){
     model.pose(t);
     model.root.traverse(o=>{
       if(!o.isMesh||id==='core')return;
       const geo=o.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
       const {min,max}=geo.boundingBox;
       for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
         const a=new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld);
         box.expandByPoint(a);box.samples.push(a);
       }
     });
   }
   grid.visible=id!=='core';
   if(id==='core'){
     for(const st of stages)if(!st.fill)for(const {y,w,h} of st.batches)
       for(const x of [-w/2,w/2])for(const z of [-w/2,w/2])for(const v of [y,y+h]){
         const a=new T.Vector3(x,v,z);box.expandByPoint(a);box.samples.push(a);
       }
   }
   ground.position.y=box.min.y-.012;grid.position.y=ground.position.y+.008;
   focus=box.getCenter(new T.Vector3());
   if(id==='lift')focus.set(0,2.13,0);
   if(id==='haul'||id==='ramp')focus.set(3.55,1.15,0);
   if(id==='carrier')focus.set(stations.at(-1),pinY-.36,postZ-.38);
   if(id==='core')courseDetail();
   const range=id==='core'?198:17;
   Object.assign(sun.shadow.camera,{left:-range,right:range,top:range,bottom:-range,far:range*5});
   const core=id==='core';
   sun.position.set(...(core?[-16,11,4]:[-6,16,8])).multiplyScalar(range/11);
   sun.intensity=core?3.05:2.02;sky.intensity=core?1.34:1.98;rim.intensity=core?.42:1.18;
   ground.material.opacity=core?.33:.16;
   sun.shadow.camera.updateProjectionMatrix();
   frame();
 }
 model.pose(q);mark();
}
function render(){
 const s=trial(id,p),f=(x,d=1)=>x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}),
 k=x=>f(x/1000,2)+' kN',kg=x=>f(x,0)+' kg',m=x=>f(x,2)+' m';
 let rows,title,why,note;
 const ok=s.margin_N>=0;
 if(id==='lift'){
   rows=[['Ideal leverage',f(s.ideal_gain,0)+'×'],['Peak pull per person',f(s.peak_effort_N,1)+' N'],['Time for 65 cm',f(s.seconds/60)+' min']];
   title=ok?'Enough torque for one stroke':'Insufficient torque';
   why='Each operator walks '+m(s.walk_m)+' per stroke. Holding the stone while the levers reset is unresolved.';
   note='Two drums each draw one pair of 5.64 m arms with 0.94 m short ends. One drum needs up to '+k(s.demand_N)+' of line tension. A moving line angle and 80% lever efficiency reduce the minimum gain to '+f(s.min_gain,1)+'× after drum losses. A 20 cm circular beam sees '+f(s.beam_stress_Pa/1e6,2)+' MPa nominal bending before self-weight. No material pass is assumed.';
 }else if(id==='haul'||id==='ramp'){
   rows=[['Sled resistance',k(s.demand_N)],['Pull per person',f(s.effort_N)+' N'],['Time for 3 m',f(s.seconds/60)+' min']];
   title=ok?'Enough torque at the drum':'Pull falls short';
   why='A '+f(s.gain,1)+'× ideal gain costs '+m(s.walk_m)+' of walking per operator. A direct pull at 200 N each takes at least '+s.direct_crew+' people.';
   note='The 150 kg sled is included. Each operator walks at 0.4 m/s around a 3 m radius, giving '+f(s.turns,2)+' turns. The pull follows the road. Zero slip, constant effective radius and a rigid socket are assumed. The fixed radius becomes optimistic as rope builds up. A level footing for the crew on a sloped site needs separate testing.';
 }else if(id==='carrier'){
   rows=[['Peak force per handle',k(s.peak_effort_N)],['Handle descent',m(s.drop_m)],['Peak force per link',k(s.peak_link_N)]];
   title='Eight arms · four slings';
   why='Play lowers the handles together, holds the stone, then sets it down. How the frame advances remains open.';
   note='Gabriel’s compact transport model at frame 115 shows two rails with four pivot posts on each side. The proportions and initial pose follow the supplied still. The model assumes 1.65 m short arms, a 26° starting angle, vertical effort and equal sharing. Each sling end has a fixed-length link. The force calculation follows the changing line angle. The replay prescribes a symmetric stroke. No available force, hold mechanism, safe load or forward motion has been established.';
 }else if(id==='core'){
   const layer=stages[stageIndex],base=stages[stageIndex-(layer.fill?1:0)].batches[0];
   const block=base.parts[0];
   rows=[['Khufu base × height',f(2*R,1)+' × '+f(H,1)+' m'],['Pile width',m(layer.span)],['Pile height',m(layer.height)]];
   title='Course '+(base.i+1)+' · '+[block.dx,block.dz,base.h].map(v=>f(v,2)).join(' × ')+' m';
   why='Select Detail to inspect a pile. Ochre marks later infill. Block length and depth are estimates.';
   note='Gabriel proposed building small pyramids, filling the gaps, then repeating on a smaller terrace. Each pile has the twin’s base-to-height ratio. The model uses 203 northeast course levels transcribed from Petrie and 14 estimated courses to the original apex. The survey constrains heights. Target lengths and depths alternate by course and adjust to fit. These settings give '+f(s.total,0)+' nominal blocks in the full envelope. This filled envelope includes space occupied by bedrock, chambers and passages. Access, joint bonding and evidence of the proposed sequence remain open.';
 }else if(id==='quarry'){
   rows=[['Block volume',f(s.volume_m3,2)+' m³'],['Released mass',kg(s.mass_kg)],['Four buried faces',f(s.fracture_area_m2,2)+' m²']];
   title='Fracture remains untested';
   why='The blocks separate on a prescribed line. The gaps illustrate the required cuts. No rock strength or thermal response was measured.';
   note='Gabriel described a thermal shock and wedge hypothesis. Here the block is already isolated. The face tally counts the base, back and two ends with an open front and top. This study predicts neither crack direction nor successful removal.';
 }
 $('#metrics').replaceChildren(...rows.map(([k,v])=>{const d=el('div');d.className='row';d.append(el('span',k),el('b',v));return d}));
 $('#verdict').textContent=title;$('#verdict').className=ok||id==='core'||id==='carrier'?'':'warn';
 $('#why').textContent=why;$('#note').textContent=note;$('#noteTitle').textContent=cases[id][1];
}
function press(state){
 playing=state;$('#play').setAttribute('aria-label',state?'Pause motion':'Play motion');
 $('#play').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="'+(state?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3l15 9-15 9Z')+'"/></svg>';
}
function choose(next){
 id=Object.hasOwn(cases,next)?next:'core';p=inputs(id);
 stages=id==='core'?terraces(p):[];stageIndex=-1;
 $('#sequence').hidden=id!=='core';
 q=id==='core'?.84/stages.length:id==='carrier'?0:.43;
 press(false);$('#scrub').value=1000*q;view='Orbit';
 const [,title,intro,params]=cases[id];$('h1').textContent=title;$('#intro').textContent=intro;stageInfo();
 for(const b of $('nav').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
 $('#fields').replaceChildren(...Object.entries(params).map(([k,s])=>{
   const f=el('div'),lab=el('label',s.label),out=el('output'),input=el('input');lab.htmlFor=input.id='param-'+k;
   Object.assign(input,{type:'range',ariaLabel:s.label,min:s.min,max:s.max,step:s.step,value:p[k]});
   const val=()=>out.textContent=(k==='mu'?p[k].toFixed(2):p[k])+(s.unit?' '+s.unit:'');val();
   input.oninput=()=>{
     p[k]=+input.value;val();
     if(id==='core'){
       stages=terraces(p);stageIndex=-1;press(false);
       if(k==='width')q=.86/stages.length;
       $('#scrub').value=1000*q;stageInfo();
     }
     if(id!=='core')render();
     if(['radius','grade','ratio','width','length','depth','stroke'].includes(k))geometry(true);
   };
   lab.append(out);f.append(lab,input);return f;
 }));
 if(id!=='core')render();geometry(true);
}
for(const [k,[name]] of Object.entries({core:cases.core,...cases})){
 const b=el('button',name);b.dataset.id=k;b.onclick=()=>{if(id!==k)location.hash=k};$('nav').append(b);
}
window.addEventListener('hashchange',()=>choose(location.hash.slice(1)));
for(const b of $('#view').children)b.onclick=()=>{view=b.textContent;frame()};
$('#home').onclick=()=>{view='Orbit';frame()};
$('#reset').onclick=()=>choose(id);
$('#play').onclick=()=>{if(q>=1)q=0;press(!playing)};
$('#scrub').oninput=e=>{press(false);q=e.target.value/1000;model.pose(q);stageInfo();mark()};
$('#notes').onclick=()=>{press(false);$('#paper').showModal();$('#paper').scrollTop=0};
$('#close').onclick=()=>$('#paper').close();
$('#download').onclick=async()=>{
 const b=$('#download'),key=id,opts={...p};b.disabled=true;press(false);
 try{
 const href=URL.createObjectURL(new Blob([await binary(key,opts)],{type:'model/gltf-binary'}));
 const a=el('a');a.href=href;a.download='GC-'+key+'.glb';a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
 }finally{b.disabled=false}
};
if(!Object.hasOwn(cases,location.hash.slice(1)))history.replaceState(null,'','#core');
choose(location.hash.slice(1));new ResizeObserver(frame).observe(canvas);
function animate(t){
 if(playing){q=Math.min(q+Math.min(t-last,70)/(id==='core'?stages.length*2000:8000)*Number($('#speed').value),1);if(q>=1)press(false);
   model.pose(q);stageInfo();$('#scrub').value=q*1000;mark()}
 if(dirty&&renderer){renderer.render(scene,camera);dirty=false}
 last=t;requestAnimationFrame(animate)
}
requestAnimationFrame(animate);

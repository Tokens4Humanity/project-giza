const $=id=>document.getElementById(id),put=(id,v)=>$(id).textContent=v,num=id=>$(id).valueAsNumber;
let yaw=.52,pitch=.33,mode='slice',m,rays;
function canvas(id){
 const el=$(id),w=el.clientWidth,h=el.clientHeight,dpr=Math.min(2,devicePixelRatio||1);
 if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr)}
 const c=el.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);return {w,h,c};
}
function draw(){
 const {w,h,c}=canvas('view'),a=Math.cos(yaw),b=Math.sin(yaw),e=Math.sin(pitch),f=Math.cos(pitch);
 const scale=Math.min((w-28)/338,(h-43)/(H*f+164*e));
 const point=([x,y,z])=>[w/2+(x*a+y*b)*scale,h/2+((x*b-y*a)*e-z*f+(H*f-164*e)/2)*scale];
 function path(ps,fill,stroke,close=true){if(!ps.length)return;c.beginPath();ps.forEach((p,i)=>c[i?'lineTo':'moveTo'](...point(p)));if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}}
 const line=(p,q,color)=>path([p,q],null,color,false);
 c.lineWidth=.7;for(let i=-120;i<=120;i+=20){line([i,-126,0],[i,126,0],'#87bdb728');line([-126,i,0],[126,i,0],'#87bdb728')}
 const cut=num('cut');
 function clip(ps,dist){const out=[];ps.forEach((v,i)=>{const t=ps[(i+1)%ps.length],d=dist(v),q=dist(t);if(d>=0)out.push(v);if((d>=0)!==(q>=0))out.push(v.map((x,j)=>x+(t[j]-x)*d/(d-q)))});return out}
 const ring=(r,z)=>[[-r,-r,z],[r,-r,z],[r,r,z],[-r,r,z]];
 function pattern(ps,rock){
  c.save();c.clip();const zs=ps.map(p=>p[2]),low=Math.min(...zs),high=Math.max(...zs);
  for(let i=0;i<high;i+=rock?3.3:4.4){if(i<low)continue;
   if(rock){line([-130,cut,i-4],[130,cut,i+4],'#163f4277');continue}
   line([-130,cut,i],[130,cut,i],'#5e362b80');for(let x=-126+Math.round(i/4.4)%2*7;x<=130;x+=14)line([x,cut,i],[x,cut,i+4.4],'#5e362b66');
  }c.restore();
 }
 function solidView([lo,hi,l,u],colors,sliced,outline=false){
  const base=ring(l,lo),summit=ring(u,hi),normals=[a,b,-a,-b];
  for(let i=0;i<4;i++){
   const j=(i+1)%4;let ps=[base[i],base[j],summit[j],summit[i]];
   if(outline){path(ps,null,'#f6e4bd66');continue}
   if(normals[i]*f*(hi-lo)+e*(l-u)<=0)continue;
   if(sliced)ps=clip(ps,p=>p[1]-cut);
   path(ps,colors[i], '#17232444');
   if(colors===stone&&ps.length){c.save();c.clip();for(let z=0;z<hi;z+=4.4){const row=ring(l*(1-z/hi),z);line(row[i],row[j],'#342b2855')}c.restore()}
  }
  if(u&&!outline)path(sliced?clip(summit,p=>p[1]-cut):summit,colors[4],'#b2e2cf');
 }
 function section([lo,hi,l,u],color,type){
  if(hi===lo||Math.abs(cut)>=l)return;
  const z=u>=Math.abs(cut)?hi:lo+(hi-lo)*(l-Math.abs(cut))/(l-u),t=Math.max(u,Math.abs(cut));
  const ps=[[-l,cut,lo],[l,cut,lo],[t,cut,z],[-t,cut,z]];
  path(ps,color,'#ffeccb99');if(type)pattern(ps,type==='rock');
 }
 const stone=['#c79660','#99643d','#875739','#d8a572'],lime=['#f6dcb3','#bb9468','#a4805d','#fff0c8'],green=['#529f93','#31766c','#29665e','#74c9b1','#99dbc0'];
 if(mode==='rock'){
  c.setLineDash([5,5]);solidView(full,lime,false,true);c.setLineDash([]);if(m.hill)solidView(m.rock,green,false);
 }else{
  const outer=$('casing').checked?full:core;
  solidView(outer,outer===full?lime:stone,mode==='slice');
  if(mode==='slice'&&a>0){if(outer===full)section(full,'#ffe6bf');section(core,'#d49d65','brick');section(m.rock,'#59b6a2','rock');if(m.voidOn)section(gap,'#ff907c')}
 }
 if(mode==='slice'&&cut===0&&a>0&&$('beam').checked){
  const start=num('station'),theta=num('angle')*Math.PI/180,d=rays[num('angle')+70].total;
  const p=[start,0,0],q=[start+d*Math.sin(theta),0,d*Math.cos(theta)];
  c.lineWidth=3.5;line(p,q,'#123438');c.lineWidth=1.7;line(p,q,'#d5fffa');
  for(const pos of [p,q]){c.beginPath();c.arc(...point(pos),pos===p?5:3,0,Math.PI*2);c.fillStyle='#d5fffa';c.fill();c.strokeStyle='#193636';c.stroke()}
 }
 const pixels=50*scale;c.fillStyle='#c2d4d0';c.font='12px system-ui';c.fillText('50 m',12,h-15);c.fillRect(12,h-9,pixels,1);c.fillRect(12,h-12,1,6);c.fillRect(12+pixels,h-12,1,6);
 put('hint',mode==='slice'&&a<=0?'Looking at the back. Choose Front to see the section.':mode==='rock'&&!m.hill?'No hill in this scenario. Increase height to add rock.':'Drag to orbit. Section and casing controls change the view only.');
}
function scan(){
 const {w,h,c}=canvas('plot'),span=Math.max(1,...rays.map(r=>Math.abs(r.delta))),x=i=>48+(w-70)*i/140,y=v=>h/2-((h-54)/2)*v/span;
 c.font='12px system-ui';c.lineWidth=1;c.fillStyle='#b4c9c9';c.textAlign='right';
 for(let j=-2;j<=2;j++){const v=span*j/2;c.fillText(v.toFixed(1),41,y(v)+4);c.fillStyle=j?'#90b5ad30':'#90b5ad99';c.fillRect(48,y(v),w-70,1);c.fillStyle='#b4c9c9'}
 c.textAlign='center';for(const i of [0,35,70,105,140])c.fillText(`${i-70}°`,x(i),h-5);
 const i=num('angle')+70,r=rays[i];c.fillStyle='#ffcc8877';c.fillRect(x(i),10,1,h-30);c.beginPath();rays.forEach((v,j)=>c[j?'lineTo':'moveTo'](x(j),y(v.delta)));c.strokeStyle='#95e2cf';c.lineWidth=2.5;c.stroke();c.fillStyle='#ffcf87';c.beginPath();c.arc(x(i),y(r.delta),5,0,2*Math.PI);c.fill();
 put('read',`${r.rock.toFixed(1)} m rock · ${Math.max(0,r.total-r.rock-r.air).toFixed(1)} m masonry · ${r.air.toFixed(1)} m air  |  Δ ${r.delta.toFixed(2)} t/m²`);
 put('explain',m.rockDensity===2.3&&!m.voidOn?'The entire curve is zero. At equal density the hill and built stone are indistinguishable to this model.':`This ray crosses ${r.total.toFixed(1)} m of the envelope. Its opacity is ${r.opacity.toFixed(2)} t/m² versus ${r.baseline.toFixed(2)} t/m² for solid masonry. The vertical scale adjusts automatically.`);
}
function update(){
 m=model(num('height'),num('width'),num('top'),num('density'),$('void').checked);
 for(const [k,unit] of Object.entries({height:' m',width:'%',top:'%',cut:' m',density:' t/m³',station:' m',angle:'°'}))put(k+'V',num(k)+unit);
 $('preset').value=['0','6.6','12.5','20','35'].includes($('height').value)?$('height').value:'custom';
 $('sectionbox').hidden=mode!=='slice';$('beam').disabled=mode!=='slice'||num('cut')!==0;$('casing').disabled=mode==='rock';
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 put('share',m.share.toFixed(2)+'%');put('volume',Math.round(m.built).toLocaleString('en-US')+' m³');put('mass',(m.mass/1e6).toFixed(3)+' Mt');put('work',m.work.toFixed(3)+' TJ');
 put('take',`${Math.round(m.hill).toLocaleString('en-US')} m³ of rock stays in place. The ideal lift falls by ${((1-m.work/m.reference)*100).toFixed(2)}% with the same cavity setting.`);
 rays=Array.from({length:141},(_,i)=>ray(m,num('station'),i-70));draw();scan();
}
for(const el of document.querySelectorAll('input'))el.oninput=update;
$('preset').onchange=e=>{if(e.target.value!=='custom')$('height').value=e.target.value;else $('height').focus();update()};
$('modes').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;if(mode==='slice'){yaw=.52;pitch=.33}update()}};
$('front').onclick=()=>{yaw=0;pitch=0;draw()};$('left').onclick=()=>{yaw-=Math.PI/8;draw()};$('right').onclick=()=>{yaw+=Math.PI/8;draw()};
$('equal').onclick=()=>{$('density').value=2.3;update()};$('reset').onclick=()=>{document.querySelectorAll('input').forEach(el=>{if(el.type==='checkbox')el.checked=el.defaultChecked;else el.value=el.defaultValue});mode='slice';yaw=.52;pitch=.33;update()};
const view=$('view');let px,py;view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);px=e.clientX;py=e.clientY};view.onpointermove=e=>{if(view.hasPointerCapture(e.pointerId)){yaw+=(e.clientX-px)*.01;pitch=Math.max(0,Math.min(.94,pitch+(e.clientY-py)*.008));px=e.clientX;py=e.clientY;draw()}};
$('plot').onclick=e=>{$('angle').value=Math.round(140*(e.offsetX-48)/($('plot').clientWidth-70))-70;update()};
$('csv').onclick=()=>{const rows=['height_m,foot_pct,top_pct,rock_t_m3,void_on,station_m,bedrock_m3,built_m3,mass_t,work_TJ,angle_deg,total_m,rock_m,air_m,baseline_t_m2,delta_t_m2,opacity_t_m2'];rays.forEach((r,i)=>rows.push([num('height'),num('width'),num('top'),m.rockDensity,m.voidOn,num('station'),m.hill,m.built,m.mass,m.work,i-70,r.total,r.rock,r.air,r.baseline,r.delta,r.opacity].join(',')));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));a.download='GIZA-EXP-003B.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
window.addEventListener('resize',()=>{draw();scan()});update();

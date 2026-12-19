import legacy from './legacy.html';
import {H,D,defaults,create,step,dt,sever,agents,capacity} from './ascent.js';
import {scene} from './high-scene.js';
const $=id=>document.getElementById(id),put=(id,t)=>$(id).textContent=t;
window.onhashchange=()=>location.reload();
if(['#legacy','#crane'].includes(location.hash)){
 document.body.innerHTML=legacy.slice(legacy.indexOf('<style>'),legacy.indexOf('<script'));import('./yard.js');
}else live();
function diagram(s){
 const canvas=$('rig'),c=canvas.getContext('2d'),n=s.a.n;
 canvas.hidden=s.phase!=='lift';if(canvas.hidden)return;
 const r=13,top=72,bottom=280-105*s.y/H,left=152-n*r;
 c.clearRect(0,0,360,370);c.font='23px system-ui';c.fillStyle='#bfe4dc';c.fillText(`FIXED   × ${n/2}`,18,33);
 c.fillText(`MOVING   × ${n/2}`,18,345);c.lineWidth=5;c.strokeStyle='#ffd270';
 if(!s.cut){c.beginPath();c.moveTo(left,top-20);
 for(let j=0;j<n;j++){
  const x=left+(2*j+1)*r,h=j%2?top:bottom;
  c.lineTo(x-r,h);c.arc(x,h,r,Math.PI,j===n-1?1.5*Math.PI:j%2?2*Math.PI:0,j%2===0);
 }
 c.lineTo(311,top-r);c.arc(311,top,r,-Math.PI/2,0);c.lineTo(324,top+44);c.arc(337,top+44,r,Math.PI,Math.PI/2,true);c.lineTo(359,top+57);c.stroke()}
 for(let i=0;i<n;i++){const x=left+(2*i+1)*r,b=i%2?top:bottom;c.fillStyle='#59cab7';c.beginPath();c.arc(x,b,8,0,2*Math.PI);c.fill()}
 c.fillStyle='#ffd270';c.fillText(s.cut?'LINE CUT':`${n} : 1`,16,145);
}
function live(){
 const renderer=scene($('world'));
 const fields={mass:['Stone kg',500,8000],g:['Gravity m/s²',1,15],crew:['Workers',4,60],effort:['Pull N/person',50,400],power:['Power W/person',30,160],grip:['Shoe friction',.05,1],mu:['Dry sliding μ',.04,.6],loss:['Loss per wheel',0,.12],line:['Line limit kN',1,50],brake:['Brake kN',1,50],anchor:['Head limit kN',5,100]};
 for(const [k,[label,min,max]] of Object.entries(fields)){let l=document.createElement('label');l.textContent=label;let i=document.createElement('input');Object.assign(i,{type:'number',min,max,step:k==='crew'?1:'any',id:'f'+k,value:defaults[k],required:true});l.append(i);$('fields').append(l)}
 let selected=0,rules={...defaults},override=0,sims,running=false,elapsed=0,prev=0,votes=[],interventions=[];
 const buttons=agents.map((a,i)=>{const b=document.createElement('button');b.innerHTML='<b></b><span></span><progress max="138.3"></progress>';b.onclick=()=>{selected=i;draw()};$('teams').append(b);return b});
 const fmt=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
 function draw(){const s=sims[selected],{a}=s;renderer.draw(s);diagram(s);
  sims.forEach((q,i)=>{const b=buttons[i];b.setAttribute('aria-pressed',i===selected);b.children[0].textContent=q.a.name+' · '+q.a.n+':1';b.children[1].textContent=(q.done?q.state:q.phase==='lift'?q.y.toFixed(1)+' m up':q.phase==='change'?'Changeover':q.x.toFixed(1)+' m across')+' · '+fmt(q.time);b.children[2].value=q.x+q.y});
  put('phase',s.time?s.state:'Ready');put('clock',fmt(s.time)+' · '+$('speed').value+'×');put('position',`${s.y.toFixed(2)} m high · ${s.x.toFixed(2)} m across`);$('route').value=s.x+s.y;
  put('name',a.tool);put('idea',a.idea);put('status',s.phase==='slide'?'Direct haul · '+rules.crew+' workers':`${a.n/2} moving + ${a.n/2} fixed wheels · 2 redirects · ${rules.crew} workers`);
  $('meters').innerHTML=[['LINE PULL',(s.tension/1000).toFixed(2)+' kN'],['CREW LIMIT',(capacity(rules)/1000).toFixed(2)+' kN'],['SPEED',s.v.toFixed(2)+' m/s'],['LINE TRAVEL',s.travel.toFixed(1)+' m'],['INPUT WORK',(s.work/1e6).toFixed(3)+' MJ'],['RESETS',s.resets]].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('');
  put('log',s.log.join('\n'));put('verdict',votes[selected]||'');$('cut').disabled=s.done||s.cut||s.phase==='change';put('go',running?'Ⅱ Pause':sims.every(q=>q.done)?'Run again':sims.some(q=>q.time)?'▶ Resume':'▶ Start race');
 }
 function reset(){running=false;sims=agents.map((_,i)=>create(rules,i,override));votes=[];interventions=[];elapsed=0;draw()}
 function tick(now){if(running){elapsed+=Math.min(.5,(now-prev)/1000)*+$('speed').value;while(elapsed>=dt){for(const s of sims)if(!s.done)step(s);elapsed-=dt}if(sims.every(q=>q.done))running=false;draw()}prev=now;requestAnimationFrame(tick)}
 $('go').onclick=()=>{if(sims.every(s=>s.done))reset();running=!running;prev=performance.now();draw()};$('reset').onclick=reset;
 $('cut').onclick=()=>{const s=sims[selected];interventions.push({agent:selected,time:s.time});sever(s);draw()};
 $('rules').onclick=()=>$('settings').open=!$('settings').open;
 $('apply').onclick=()=>{let r={};for(const k in fields){const i=$('f'+k);if(!i.reportValidity())return;r[k]=+i.value}rules=r;override=+$('ratio').value;$('settings').open=false;reset()};
 $('restore').onclick=()=>{for(const k in fields)$('f'+k).value=defaults[k];$('ratio').value=0;$('apply').click()};
 for(const b of document.querySelectorAll('[data-c]'))b.onclick=()=>{for(const x of document.querySelectorAll('[data-c]'))x.setAttribute('aria-pressed',x===b);renderer.aim(b.dataset.c)};
 for(const b of document.querySelectorAll('[data-v]'))b.onclick=()=>{votes[selected]=b.dataset.v;draw()};
 $('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:'T-003B.1',rules,override,votes,interventions,sims},null,2)],{type:'application/json'}));a.download='giza-half-height.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 reset();document.querySelector('[data-c=load]').click();requestAnimationFrame(tick);
}

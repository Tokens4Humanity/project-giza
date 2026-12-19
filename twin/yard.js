import '../web/rotation.js';
import {yardScene} from './yard-scene.js';
import {RULES,controlsReport,sectionReport,footprint,H,START,SPAN,gears,create,plan,accept,match,decide,legal,pads,limits,defaults,policies,fraction,validRules} from './yard-physics.js';
const $=k=>document.getElementById(k),put=(id,t)=>$(id).textContent=t,button=(parent,name,fn)=>{const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b);return b};
const descriptions={craft:'Build one tier at a time from the far edge. Use an 8:1 hoist and 12 cm of clearance.',cautious:'Use 16:1 gearing and 58 cm of clearance, even if the crew could pull faster.',adaptive:'Evaluate every supported seat and gear before each move. Favor a quick single lift, not necessarily a quick whole build.',human:'Choose the green target, the hoist ratio and how high to raise the load.',external:'An imported sequence of actions. Each is rechecked against the active world rules.'};
const fields={laneLength:['Pull lane length','m',.5],mass:['Stone mass','kg',100],crew:['Active NPCs','people',1],effort:['Pull per person','N',10],power:['Power per person','W',5],g:['Gravity','m/s²',.01],rope:['Rope limit','kN',1],timber:['Square timber side','cm',1],strength:['Bending limit','MPa',.5],mu:['Track resistance','ratio',.005],efficiency:['Drive efficiency','ratio',.01]};
let rules={...defaults},s,agent='craft',manual=3,running=false,once=false,queueControl=false,replay=null,record=null,preview,clock=0,eventIndex=0,last=0,history=[],moves=[],nextId=0,vote='',books=[],edit=false;
const storage='giza.yard.1';try{books=JSON.parse(localStorage.getItem(storage)||'[]').filter(r=>r.version===RULES&&validRules(r.rules)&&Array.isArray(r.moves)).slice(0,30)}catch{}
function persist(){try{localStorage.setItem(storage,JSON.stringify(books));return true}catch{put('saved',' Browser storage unavailable. Export to keep this run.');return false}}
const view=yardScene($('site'),id=>{if(replay||agent!=='human'||running||clock>0)return;manual=id;prepare()});
function format(t){return Math.floor(t/60)+'m '+String(Math.floor(t%60)).padStart(2,'0')+'s'}
function setFields(r){for(const [k,[label,unit]] of Object.entries(fields)){$('v'+k).value=r[k];put('o'+k,r[k]+' '+unit)}}
for(const [k,[label,unit,step]] of Object.entries(fields)){
 const l=document.createElement('label');l.textContent=label;const out=document.createElement('output');out.id='o'+k;const input=document.createElement('input');Object.assign(input,{type:'range',id:'v'+k,min:limits[k][0],max:limits[k][1],step});input.oninput=()=>{put('o'+k,input.value+' '+unit);put('ruleNote','Unapplied changes · choose Apply & restart.')};l.append(out,input);$('inputs').append(l)
}
for(const name of ['craft','cautious','adaptive','human','external'])$('agent').add(new Option(policies[name],name));$('agent').lastElementChild.disabled=true;for(const g of gears)$('gear').add(new Option(g===1?'1:1 · direction only':g+':1 · input to rise',g));$('gear').value=8;
const metrics=(id,rows)=>{const parent=$(id);parent.replaceChildren();for(const [k,v] of rows){const div=document.createElement('div'),a=document.createElement('small'),b=document.createElement('strong');a.textContent=k;b.textContent=v;if(id==='checks'){b.style.fontSize='18px';div.style.marginBottom='6px'}div.append(a,b);parent.append(div)}};
function log(line){history.push(line);const item=document.createElement('div');item.textContent=line;$('log').prepend(item)}
function controls(){const full=s.placed.length===pads.length,locked=running||clock>0;
 put('start',running?'Ⅱ Pause':full?'Build finished':clock>0?'▶ Resume':agent==='human'?'Place stone':replay?'▶ Watch replay':'▶ Start build');$('start').disabled=full||!preview;$('single').disabled=locked||full||!preview;
 for(const k of ['gear','lift','target','agent'])$(k).disabled=locked|| (!!replay&&k!=='agent');
 $('control').hidden=agent==='human'||full||!!replay;put('control',queueControl?'Control queued':'Take control next move');
 $('agent').value=agent;$('manual').hidden=agent!=='human';put('explain',descriptions[agent]);put('roster',`${rules.crew} workers × ${rules.effort} N · ${rules.power} W each. ${rules.mass.toLocaleString()} kg load. ${rules.g} m/s² gravity. Five-meter strokes. Crew footprint ${footprint(rules).width.toFixed(2)} × ${footprint(rules).length.toFixed(2)} m; ${rules.laneLength} m available.`)
}
function prepare(){
 const seats=legal(s);if(!seats.some(v=>v.id===manual))manual=seats[0]?.id;
 $('target').replaceChildren(...seats.map(p=>new Option(`Seat ${p.id+1} · layer ${p.tier+1} · row ${p.row+1}`,p.id)));$('target').value=manual;put('liftOut',$('lift').value+' m');
 const action=replay?replay.moves[moves.length]:agent==='human'&&seats.length?{target:manual,gear:+$('gear').value,clearance:+$('lift').value}:decide(s,agent);
 preview=action?plan(s,action):null;clock=0;eventIndex=0;
 if(preview){const t=pads[action.target],f=preview.f;
 put('move',`Seat ${t.id+1} · layer ${t.tier+1} · ${action.gear}:1`);put('reason',preview.ok?`Ready. Lift the bottom to ${preview.height.toFixed(2)} m, then cross ${(t.x-START).toFixed(2)} m. At least ${f.minCrew} pullers needed.`:preview.reason);$('reason').className=preview.ok?'':'bad';
 metrics('checks', [['LIFT FORCE / CREW LIMIT',`${(f.liftForce/1000).toFixed(2)} / ${(f.crewForce/1000).toFixed(2)} kN`],['TENSION / ROPE LIMIT',`${(f.tension/1000).toFixed(2)} / ${rules.rope} kN`],['BENDING / LIMIT',`${f.stress.toFixed(2)} / ${rules.strength} MPa`],['CARRIAGE / CREW LIMIT',`${(f.dragForce/1000).toFixed(2)} / ${(f.crewForce/1000).toFixed(2)} kN`]]);
 }else{put('move',`Placed ${s.placed.length} stones`);put('reason',s.placed.length===30?'Four tiers complete. Judge the run below.':'End of this recorded plan.');$('checks').replaceChildren()}
 controls();draw();
}
function draw(){
 const time=s.time+clock,finished=s.placed.length===30;
 let pos=preview?{x:START,y:0,z:pads[preview.action.target].z}:s.position,empty=false,phase=finished?'Complete':preview?.ok?'Ready':preview?.kind||'Stopped',stroke=0,working=false;
 if(preview?.ok&&(running||clock>0)){
   const e=preview.events[eventIndex];if(e){const dt=Math.max(0,time-e.start),u=e.motion?fraction(e.motion,dt):Math.min(1,dt/(e.end-e.start));pos={};for(const k of ['x','y','z'])pos[k]=e.from[k]+(e.to[k]-e.from[k])*u;
   empty=!!e.empty;phase=e.name;stroke=e.reset?e.reset*(1-u):(e.ropeTravel||0)*u;working=!!(e.reset||e.ropeTravel)}
 }
 const p=pads[preview?.action.target??29];view.update({rules,pos,placed:s.placed,allowed:agent==='human'&&!running&&!clock?legal(s).map(v=>v.id):[],slot:p.id,empty,stroke,working,phase,finished});
 put('counter',`${s.placed.length} / 30 stones`);put('phase',phase);put('timer',`${format(time)} · ${pos.y.toFixed(2)} m`);$('progress').value=s.placed.length;
}
function numbers(){metrics('stats',[['PLACED MASS',(s.placed.length*rules.mass/1000).toFixed(1)+' t'],['CREW-HOURS',(s.time*rules.crew/3600).toFixed(2)],['LOADED WORK*',(s.work/1e6).toFixed(2)+' MJ'],['FINISHED SEATS',s.placed.length+' / 30']])}
function reset(id=agent,rec=null){
 $('jury').hidden=true;
 running=once=queueControl=false;agent=id;replay=rec;record=null;history=[];moves=[];s=create(rules);manual=3;nextId++;$('log').replaceChildren();setFields(rules);put('ruleNote','');put('last','Green marks the next seat. No work has started.');prepare();numbers()
}
function buildRecord(reason=''){return {version:RULES,id:agent,rules:{...rules},moves:[...moves],placed:s.placed.length,seconds:s.time,input_J:s.work,worker_hours:s.time*rules.crew/3600,reason,events:[...s.events]}}
function addBook(r){const item={...r,stamp:Date.now(),vote:'',note:''};books.unshift(item);books=books.slice(0,30);persist();table();return item}
function judge(row){record=row;put('reviewTitle','Judge: '+policies[row.id]);put('review',`${row.placed}/30 · ${format(row.seconds)} · ${row.rules.crew} people · ${row.rules.mass} kg per load. ${row.reason||'Completed within the modeled checks. Consider missing operations before advancing.'}`);$('jury').hidden=false;$('verdict').value=row.note||'';put('saved','');for(const b of document.querySelectorAll('[data-vote]'))b.setAttribute('aria-pressed',b.dataset.vote===row.vote)}
function end(reason){running=false;put('last',reason||`All 30 placed in ${format(s.time)}. Compare and judge below.`);log(reason||'Build complete');if(replay)judge(replay);else judge(addBook(buildRecord(reason)));controls();draw();numbers()}
function validStart(){if(!preview)return false;if(!preview.ok){moves.push({...preview.action,ok:false,reason:preview.reason});end(preview.reason);moves.pop();return false}return true}
function advance(dt){while(running&&preview?.ok&&dt>0){const left=preview.duration-clock,used=Math.min(left,dt);clock+=used;dt-=used;
 if(clock>=preview.duration-1e-8){const move=preview;accept(s,move);moves.push({...move.action,ok:true});const line=`${format(s.time)} · Seated ${move.action.target+1} with ${move.action.gear}:1 · ${(move.work/1000).toFixed(1)} kJ`;log(line);put('last',line);numbers();
 if(queueControl){agent='human';queueControl=false;once=true}
 if(once||(agent==='human'&&!replay))running=false;
 prepare();if(!preview){end(s.placed.length===30?'':'End of plan');return}if(running&&!validStart())return;
 }else{while(eventIndex<preview.events.length-1&&s.time+clock>=preview.events[eventIndex].end)eventIndex++}
 }draw()}
function loop(now){if(!running)return;advance(Math.min(.12,Math.max(0,(now-last)/1000))*Number($('speed').value));last=now;if(running)schedule()}
let raf;function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
function begin(one){if(running){running=false;controls();return}if(!validStart())return;if(!clock)once=one;running=true;last=performance.now();controls();schedule()}
function table(){const el=$('results');el.replaceChildren();for(const row of books){const tr=el.insertRow();for(const t of [policies[row.id],row.placed+'/30',format(row.seconds),row.worker_hours.toFixed(2),(row.input_J/1e6).toFixed(2)+' MJ'])tr.insertCell().textContent=t;
  button(tr.insertCell(),'Watch',()=>{rules={...row.rules};reset(row.id,row);judge(row);$('site').scrollIntoView({block:'center'});begin(false)});
  button(tr.insertCell(),row.vote||'Judge',()=>{judge(row);$('jury').scrollIntoView({block:'nearest'})});
  const note=el.insertRow().insertCell();note.colSpan=7;note.style='font-size:12px;color:#acc8bd';note.textContent=`${row.rules.mass} kg · ${row.rules.crew} NPCs · g ${row.rules.g} · ${row.rules.timber} cm timber · ${row.reason||'All seats filled'}`;
 }}
$('start').onclick=()=>begin(false);$('single').onclick=()=>begin(true);$('restart').onclick=()=>reset(agent,replay);
$('target').onchange=()=>{manual=+$('target').value;prepare()};$('gear').onchange=$('lift').oninput=prepare;
$('agent').onchange=e=>{if(e.target.value==='external')return;reset(e.target.value)};
$('control').onclick=()=>{if(running||clock>0){queueControl=!queueControl;controls()}else{agent='human';prepare()}};
$('match').onclick=()=>{running=false;controls();const ranked=['craft','adaptive','cautious'].map(id=>match(rules,id)).sort((a,b)=>b.placed-a.placed||a.seconds-b.seconds);for(const row of [...ranked].reverse())addBook(row);put('record',ranked[0].placed===30?`${policies[ranked[0].id]} finished first under these rules. Compare the move choices before giving a verdict.`:'No builder finished this world. Select Judge to inspect why each stopped.');judge(books[0]);$('compare').scrollIntoView({block:'start'})};
for(const b of document.querySelectorAll('[data-vote]'))b.onclick=()=>{if(!record)return;record.vote=b.dataset.vote;record.note=$('verdict').value;judge(record);table();if(persist())put('saved','Saved locally.')};
$('note').onclick=()=>{if(!record)return;record.note=$('verdict').value;if(persist())put('saved','Note saved in this browser.')};
$('apply').onclick=()=>{const r=Object.fromEntries(Object.keys(limits).map(k=>[k,+$('v'+k).value]));if(!validRules(r))return;rules=r;reset('craft');$('rules').open=false};$('standard').onclick=()=>{rules={...defaults};reset('craft');$('rules').open=false};
$('how').onclick=()=>{$('guide').hidden=!$('guide').hidden};$('rulesBtn').onclick=()=>{$('rules').open=!$('rules').open};
for(const [id,gear] of [['directDemo',1],['gearDemo',8]])$(id).onclick=()=>{rules={...defaults};$('gear').value=gear;$('lift').value=.12;reset('human');$('guide').hidden=true;$('site').scrollIntoView({block:'center'});begin(true)};
for(const id of ['site','crew','close','top'])$('view-'+id).onclick=()=>view.aim(id);
$('import').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>2000000)throw Error();const x=JSON.parse(await f.text());if(!Array.isArray(x.moves)||x.moves.length<1||x.moves.length>30)throw Error();const actions=x.moves.map(({target,gear,clearance})=>({target,gear,clearance}));const row=match(rules,'external',actions);const saved=addBook(row);reset('external',saved);judge(saved);put('record','Imported moves evaluated in current world. Imported scores and rules were ignored.');$('site').scrollIntoView({block:'center'})}catch{put('record','Use a JSON object with 1–30 moves, each with a zero-based target, gear (1/4/8/12/16) and clearance (0.05–4 m).')}finally{e.target.value=''}};
$('save').onclick=()=>{const row=record||buildRecord(),data={...row};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='GIZA-yard-'+row.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
table();reset();if(location.hash==='#crane')$('guide').hidden=false;

$('testBtn').onclick=()=>{$('bench').open=true;$('bench').scrollIntoView()};
for(const c of controlsReport()){
 const row=$('cases').insertRow();
 for(const v of [c.label,c.gear+':1',`${(c.pull_N/1000).toFixed(2)} / ${(c.available_N/1000).toFixed(2)} kN`,c.result])row.insertCell().textContent=v;
 button(row.insertCell(),'Try',()=>{rules={...defaults,...c.changes};$('gear').value=c.gear;$('lift').value=.12;reset('human');$('site').scrollIntoView({block:'center'});begin(true)});
}
metrics('sections',sectionReport().map(s=>[`${Math.round(s.width*100)} × ${Math.round(s.depth*100)} CM`,s.peak_MPa.toFixed(2)+' MPa']));

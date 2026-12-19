import init from './node_modules/three/examples/jsm/libs/ammo.wasm.js';
import binary from './node_modules/three/examples/jsm/libs/ammo.wasm.wasm';
import old from './high.html';
import {World,defaults,limits,dt} from './workshop.js';
import {search} from './discovery.js';
import {charters,report} from './charters.js';
import {archived,delivery,crane,progress,brief,referee} from './delivery.js';
import {scene as craneView} from './high-scene.js';
import {view} from './workshop-scene.js';
import {variant,variants} from './variants.js';
import {names,source,part,notes,plan} from './experiments.js';
const $=id=>document.getElementById(id),put=(id,s)=>$(id).textContent=s;
window.onhashchange=()=>location.reload();
if(['#legacy','#crane','#hoist'].includes(location.hash)){
 document.body.innerHTML=old.slice(old.indexOf('<style>'),old.indexOf('<script'));import('./live.js');
}else init({wasmBinary:binary}).then(start).catch(e=>put('alert',String(e)));
function start(A){
 const scene=view($('field'));let tower,mission=false,result='',judge={};const legacy=location.hash==='#workshop';let w,key,rules={...defaults},ops=[],pending=[],playing=false,last=0,debt=0,delay=0,history=[],actions=[],vote='',custom=false;
 let experiment=null,searching=false,roundLimit=0,frozen=false,trialState={},previous=false;
 const buttons={},camera=id=>{for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===id);if(w.rig)tower.aim(({follow:'load',site:'site',bench:'deck',route:'head',target:'seat'})[id]);else scene.aim(id)};
 const roster={...names};if(legacy)roster.H='Archived 1:8 control';if(!legacy)for(const [k,t] of Object.entries(variants))roster[k]=t.title;
 function openTeam(id){experiment=null;previous=false;return load(id,!legacy&&variants[id]?delivery('blank'):!legacy&&(id.length===1||id==='blank')?delivery(id):plan(id))}
 for(const [id,label] of Object.entries(roster)){const b=document.createElement('button');buttons[id]=b;$(id.length===1?'choices':'benches').append(b);b.textContent=label;b.onclick=()=>guard(()=>openTeam(id))}
 for(const [id,label,min,max] of [['g','Gravity',1,15],['mu','Slide μ',.05,1],['crew','Workers',1,60],['effort','N each',50,350],['power','W each',20,150]]){const l=document.createElement('label'),i=document.createElement('input');l.textContent=label+' ';Object.assign(i,{id:'f'+id,type:'number',value:rules[id],min,max,step:id==='crew'?1:'any',required:true});l.append(i);$('fields').append(l)}
 function guard(fn){try{put('alert','');put('feedback','');return fn()}catch(e){playing=false;put('alert',e.message);put('feedback',e.message);put('run','▶ Run')}}
 const format=a=>'[\n'+a.map(o=>'  '+JSON.stringify(o)).join(',\n')+'\n]';
 function load(id,commands,watch=false,edited=false){
  if(!Array.isArray(commands)||commands.length>400)throw Error('Use a list of up to 400 commands');
  const full=!legacy&&(id.length===1||id==='blank'),isRig=full&&id==='I'&&!edited;
  const spec=full&&!edited&&!previous?variants[id]:null;
  if(full&&!isRig){const start=commands.find(a=>a.id==='load'&&a.op==='part');if(!start||Object.entries(delivery('blank')[0]).some(([k,v])=>JSON.stringify(start[k])!==JSON.stringify(v)))throw Error('Keep the supplied ground stone unchanged. Use the workshop for other starting poses.')}
  const trial=spec?variant(id,rules,{angle:+$('angle').value,post:+$('post').value,riders:+$('riders').value||rules.crew,head:+$('head').value,returnMu:+$('returnMu').value,wet:+$('wet').value,water:+$('water').value,transfer:+$('transfer').value}):isRig?crane(rules,+$('variant').value):new World(A,rules);try{if(!isRig&&!spec)for(const a of commands)trial.act(a)}catch(e){trial.remove();throw e}
  searching=false;frozen=false;trialState={};playing=false;debt=0;vote='';actions=[];custom=edited;w?.remove();key=id;ops=structuredClone(commands);pending=watch?[...ops]:[];
  if(pending.length){trial.remove();w=new World(A,rules)}else w=trial;
  mission=full;w.delivery=full;judge={};result='';
  $('labH').hidden=id!=='H'||legacy;
  if(id==='H'&&!legacy)syncSearch();
  $('field').hidden=isRig;$('tower').hidden=!isRig;$('rigOptions').hidden=!isRig;$('build').hidden=isRig||!!spec;$('edit').hidden=isRig||!!spec;
  $('variantBar').hidden=!spec&&!previous;
  $('oldControl').hidden=!charters[id];$('crew60').hidden=!spec||!charters[id];$('ref').hidden=!spec?.url;
  put('oldControl',previous?'Return to charter':'Compare previous control');
  if(previous)put('modelNote','Historical comparison only · not the team design.');for(const a of document.querySelectorAll('[data-model]'))a.hidden=a.dataset.model!==id||previous;
  if(spec){$('ref').href=spec.url||'';put('ref',spec.name+' ↗');put('modelNote',spec.assumptions)}
  if(isRig&&!tower)tower=craneView($('tower'));
  put('release',isRig?'Cut line':spec?'End trial':'Stop pulling');put('materials',spec?'MECHANISM CHECK':isRig?'GUIDED CRANE':'RESOURCES USED');
  put('benchCam',isRig?'Crew':id==='J'?'Relief crews':charters[key]&&!previous?'Mechanism':'Work area');put('routeCam',isRig?'Head pulleys':'Route');
  put('mode',mission?'GROUND → 73.3 M TERRACE':'COMPONENT TEST · NOT SCORED');
  const about=previous?'Archived T-005 comparison. This is not the charter design.':spec?spec.detail:full?brief[id]:notes[id];
  delay=0;$('editor').value=format(ops);for(const [k,b] of Object.entries(buttons))b.setAttribute('aria-pressed',k===key);
  put('name',id==='H'&&!legacy?'H · First Principles':edited?'Custom assembly':full&&id==='blank'?'Base camp':roster[key]);put('type',previous?'ARCHIVED CONTROL':id==='H'?'LOCAL EXPLORER':full&&id==='blank'?'GROUND START':spec?'GUIDED HYPOTHESIS':edited?'DESIGN PHASE':source[id]?'V002 · LOCAL ADAPTATION':id==='I'?'HYPOTHESIS 09':'WORKSHOP');
  put('description',id==='H'&&!legacy?brief.H:edited?'Your commands, same contact solver. Inspect initial poses before running.':about);
  const p=source[id];put('note',charters[id]?`${source[id].title} — ${source[id].concept} Local charter interpretation: ${charters[id].detail} ${charters[id].assumptions}`:id==='H'?brief.H:spec?spec.detail+' '+spec.assumptions+(id==='B'?' Replaces the two-leg adaptation in the main field. Original B submission preserved.':''):p?`${p.title} — ${p.concept} Recorded stages: ${p.stages.map(a=>`${a.name}: ${a.run_m} m run / ${a.rise_m} m rise`).join('; ')}. Our variant: ${about} Geometry and effort commands are local extrapolations, not the original plan.`:about);
  put('verdict','');draw();camera(id==='J'?'follow':charters[id]&&id!=='C'&&!previous?'bench':isRig||spec?'site':id==='blank'?'site':id==='corner'?'route':['float','I','logs','D','frame'].includes(id)?'bench':'follow');
 }
 function assemble(){while(pending.length)w.act(pending.shift())}
 function draw(){if(w.rig)tower.draw(w.rig);else scene.draw(w);
  const b=w.bodies.get('load')||w.bodies.get('lintel'),p=b?.p,task=w.tasks[0],m=mission?progress(w):null;
  put('run',playing?'Ⅱ Pause':key==='H'&&!legacy&&!custom&&!experiment&&!actions.length?'▶ Search':result?'↻ Run again':'▶ Run');
  put('phase',result|| (pending.length?`Assembly ${ops.length-pending.length}/${ops.length}`:playing?w.model?w.state:w.rig?w.rig.state:task?'Working · '+task.b.a.id:'Physics live':'Paused'));put('time',w.time.toFixed(1)+' s');
  put('height',m?`${Math.max(0,m.rise).toFixed(2)} / 73.30 m rise`:p?`${(p.y+73.3).toFixed(2)} m · center elevation`:'No body');
  put('distance',m?m.miss.toFixed(2)+' m horizontal to mark':key==='frame'?'Beam · '+w.tasks.length+' moves left':'Component test');
  $('climb').hidden=!m;$('climb').value=m?m.rise:0;
  put('read',`${b?b.v.length().toFixed(2)+' m/s · ':''}${(w.work/1000).toFixed(2)} kJ input · ${rules.crew} ${key==='J'?'per haul crew':'workers'}`);
  if(w.model){const s=w.stats;
   put('stock',charters[key]?report(w):key==='B'?`4 lanes · ${s.lane_m.toFixed(1)} m per ascent · ${s.turns} corners · orange active`:key==='J'?`${s.riders} aboard · ${s.minRiders} needed · ${s.standby} ready · ${(s.margin_N/1000).toFixed(2)} kN margin · ${(s.reset_J/1e6).toFixed(2)} MJ per crew climb`:`${(s.supply_m-s.water_m3/500).toFixed(2)} m source now · ${s.required_m.toFixed(2)} m needed initially · ${s.water_m3.toFixed(1)} m³ admitted`);
   put('log',w.log.slice(-4).join('\n'));$('release').disabled=w.done;return}
  if(w.rig){const r=w.rig;put('stock',`${r.a.n}:1 · ${r.a.n/2} moving wheels · ${(r.tension/1000).toFixed(2)} kN line pull · ${r.travel.toFixed(1)} m pulled · ${r.resets} resets`);put('log',r.log.slice(-5).join('\n'));$('release').disabled=r.cut||r.done||r.phase==='change';return}
  $('release').disabled=false;
  put('stock',Object.entries(limits).map(([k,n])=>`${k} ${+(n-w.stock[k]).toFixed(2)} ${k==='rope'?'m':k==='stone'?'kg':'m³'}`).join(' · '));
  if(searching)syncSearch();
  put('log',w.events.slice(-5).map(([t,a,b])=>`${t.toFixed(1)}  ${a} ${b||''}`).join('\n')||'No commands issued');
 }
 function advance(){w.step();if(!mission)return;
  if(searching){
   const finish=referee(w,trialState);
   const stone=w.bodies.get('load').p;
   if(!trialState.checkpoint||stone.distanceTo(trialState.checkpoint)>.12){trialState.checkpoint=stone.clone();trialState.lastMove=w.time}
   if(finish||w.time-trialState.lastMove>30||w.time>=7200){
    const entry=experiment.evaluate({...w.observe(),delivery:progress(w),settled:trialState.settled});
    entry.outcome=finish||(w.time-trialState.lastMove>30?'No net displacement':'Probe limit');playing=false;debt=0;searching=false;result=entry.delivered?'Delivered':'Probe ended';syncSearch();
    if(!entry.delivered&&experiment.trials.length<roundLimit)nextTrial();
   }
   return;
  }
  if((!custom||key==='H')&&key!=='blank'&&!frozen)result=referee(w,judge);
  if(result){playing=false;debt=0}
 }
 function tick(t){guard(()=>{const delta=Math.min(.3,(t-last)/1000);last=t;if(pending.length){delay-=delta;if(delay<=0){w.act(pending.shift());delay=.16;draw()}}else if(playing){debt+=delta*+$('speed').value;let budget=5000;while(debt>=dt&&playing&&budget--){debt-=dt;advance()}draw()}});requestAnimationFrame(tick)}
 function syncSearch(){
  const e=experiment,rows=e?.trials||[];const b=e?.best;
  $('best').disabled=!b;$('evolve').disabled=searching;$('take').disabled=!searching;
  put('explore',e?'Continue search':'Start search');$('explore').disabled=searching;
  if($('trials').options.length!==rows.length+1||!e){$('trials').replaceChildren(new Option('Inspect trial…',''),...rows.map(t=>new Option(`${t.id} · ${t.rise.toFixed(2)} m · ${t.label}`,t.id)))}
  const label=searching?`Trial ${e.active.id} / ${roundLimit} · ${e.active.parent?'mutating #'+e.active.parent:'explore'} · ${e.active.label}`:frozen?'Manual control · search suspended':e?`${rows.length} trials recorded`:'Bare site · no route assigned. Run a search or use Build your own.';
  put('searchInfo',label+(b?` · Best #${b.id}: ${b.rise.toFixed(2)} m rise / ${b.miss.toFixed(2)} m offset · ${b.delivered?'at target':'not delivered'}`:''));
 }
 function nextTrial(){const cmds=experiment.propose(delivery('blank')[0]);load('H',cmds,false,true);searching=playing=true;draw()}
 function startSearch(){if(!$('seed').reportValidity())return;
  if(!experiment||experiment.seed!==+$('seed').value)experiment=search(+$('seed').value);
  roundLimit=experiment.trials.length+Number($('batch').value);nextTrial();
 }
 function take(){searching=false;playing=false;frozen=true;result='';syncSearch();draw()}
 $('evolve').onclick=()=>guard(()=>{if(!$('seed').reportValidity())return;const design=draft();load('H',design,false,true);experiment=search(+$('seed').value,design);startSearch()});
 $('explore').onclick=()=>guard(startSearch);$('take').onclick=take;
 const inspect=t=>{if(t){load('H',t.commands,false,true);put('searchInfo',`Replay #${t.id} · ${t.label} · ${t.outcome} after ${t.time.toFixed(1)} s`);}};
 $('best').onclick=()=>inspect(experiment?.best);$('trials').onchange=()=>inspect(experiment?.trials[+$('trials').value-1]);
 function issue(a){if(key==='H'&&!legacy&&!result)take();assemble();const cmd=structuredClone(a);if(result)throw Error('Reset before issuing more commands.');if(w.time&&cmd.op==='part')throw Error('Place new parts during setup, not mid-flight.');w.act(cmd);actions.push({time:w.time,command:cmd});draw()}
 window.gizaField=Object.freeze({observe:()=>structuredClone({...w.observe(),result,searchTrial:searching?experiment.active.id:null,searchCount:key==='H'?experiment?.trials.length||0:0,delivery:mission?progress(w):null}),issue,setup:cmds=>{experiment=null;previous=false;load(key==='H'?'H':'blank',structuredClone(cmds),false,true)},play:()=>{assemble();playing=true},pause:()=>{playing=false;draw()},step:()=>{playing=false;assemble();for(let i=0;i<12&&!result;i++)advance();draw();return w.observe()}});
 $('run').onclick=()=>guard(()=>{if(key==='H'&&!legacy&&!custom&&!experiment&&!actions.length)return startSearch();if(result)load(key,ops,false,custom);if(mission&&key==='blank'&&!custom&&!actions.length){put('alert','Choose A–K or build a route for this stone.');return}if(!ops.length&&!actions.length){$('edit').click();return}playing=!playing;draw()});$('step').onclick=()=>guard(window.gizaField.step);$('reset').onclick=()=>key==='H'?openTeam('H'):load(key,ops,false,custom);$('release').onclick=()=>guard(()=>issue({op:w.rig?'cut':'release'}));
 $('rules').onclick=()=>$('settings').open=!$('settings').open;
 $('apply').onclick=()=>guard(()=>{const r={};for(const k in rules){const i=$('f'+k);if(!i.reportValidity())return;r[k]=+i.value}rules=r;experiment=null;if(key==='H')openTeam('H');else load(key,ops,false,custom);$('settings').open=false});
 for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>camera(b.dataset.view);
 $('edit').onclick=()=>{if(searching)take();$('build').open=true;$('build').scrollIntoView({block:'start'})};
 const draft=()=>JSON.parse($('editor').value),coords=id=>$(id).value.split(',').map(Number);
 $('add').onclick=()=>guard(()=>{const a=draft();a.push(part($('material').value,$('pid').value,coords('pos'),coords('dims'),+$('yaw').value*Math.PI/180));$('editor').value=format(a);put('feedback','Added to draft. Assemble to test.')});
 $('undo').onclick=()=>guard(()=>{let a=draft();a.pop();$('editor').value=format(a)});
 for(const k of ['assemble','watch'])$(k).onclick=()=>guard(()=>{load(key,draft(),k==='watch',true);camera('bench');$('stage').scrollIntoView({block:'center'})});
 $('send').onclick=()=>guard(()=>{issue(JSON.parse($('action').value));put('feedback','Command accepted')});
 $('file').onchange=async e=>{const f=e.target.files[0];if(!f||f.size>200000)return;const text=await f.text();guard(()=>{let x=JSON.parse(text);$('editor').value=format(x.commands||x);put('feedback','Loaded commands only. Review before assembly.')})};
 for(const b of document.querySelectorAll('[data-v]'))b.onclick=()=>{vote=b.dataset.v;const record={key,custom,vote,rules,commands:ops,actions:[...actions],state:window.gizaField.observe()};history.push(record);put('history',history.slice(-5).map(h=>`${h.custom?'Custom':names[h.key]} · ${h.state.time.toFixed(1)} s · ${h.vote}`).join('\n'));put('verdict','Recorded for this session')};
 $('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({key,custom,commands:ops,actions,rules,vote,history,previous,search:key==='H'&&experiment?{seed:experiment.seed,trials:experiment.trials}:null,state:window.gizaField.observe()},null,2)],{type:'application/json'}));a.download='GIZA-field.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
 $('variant').onchange=()=>load('I',delivery('I'));
 for(const id of ['angle','post','riders','head','returnMu','wet','transfer','water'])$(id).onchange=()=>guard(()=>openTeam(key));
 $('oldControl').onclick=()=>guard(()=>{if(previous)return openTeam(key);previous=true;load(key,archived(key))});
 $('crew60').onclick=$('moreCrew').onclick=()=>{rules={...rules,crew:60};$('fcrew').value=60;openTeam(key)};
 if(/^#[A-K]$/.test(location.hash))openTeam(location.hash.slice(1));else load('blank',legacy?[]:delivery('blank'));requestAnimationFrame(tick);
}

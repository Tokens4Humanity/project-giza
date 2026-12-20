import {frontier} from '../twin/frontier.js';
// Browser-independent, one JSON command per line. Simulation time advances
// only on request. No agent code is evaluated and poses are never accepted live.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {camp} from '../twin/camp.js';
import {World,defaults} from '../twin/workshop.js';
import {variant} from '../twin/variants.js';
import {delivery,progress,referee} from '../twin/delivery.js';
import {search} from '../twin/discovery.js';
let physics;
async function bullet(){
 if(physics)return physics;
 const path=fileURLToPath(new URL('../twin/node_modules/three/examples/jsm/libs/ammo.wasm.',import.meta.url));
 const init=Function('require','__dirname',readFileSync(path+'js','utf8')+';return Ammo;')(createRequire(import.meta.url),process.cwd());
 return physics=await init({wasmBinary:readFileSync(path+'wasm')});
}
const round=x=>Math.round(x*1000)/1000;
export async function session({team='F',liters=4000,policy='near',seed=73,trials=12,crew,timber,grade}={}){
 if(team==='UP')return frontier(await bullet(),{crew,timber,grade});
 if(team==='RTS')return camp(await bullet());
 if(!['H','F'].includes(team)||!Number.isInteger(liters)||liters<0||liters>4000||!Number.isInteger(trials)||trials<1||trials>100||!Number.isInteger(seed))throw Error('Invalid run');
 const h=team==='H',A=h?await bullet():null,agent=h?search(seed):null;
 let w,clock=0,judge={},state='',finished=false,until=0,auto=true,events=[],eventIndex=0;
 const obs=()=>({...w.observe(),delivery:progress(w),settled:judge.settled});
 function fresh(){w?.remove();w=new World(A,defaults);judge={};const plan=auto?agent.propose(delivery('H')[0]):delivery('H');for(const cmd of plan)w.act(cmd);events.push({at:clock,plan});state=auto?agent.active.label:'Open control';}
 if(h)fresh();else w=variant('F',defaults,{water:liters/1000,policy});
 function issue(cmd){if(!h&&cmd?.op==='dispatch'){w.water.order(cmd.policy);return}if(!h||finished||until)throw Error('Live physics commands require an active H trial');
  if(w.time&&cmd.op==='part')throw Error('Setup closed');w.act(cmd);auto=false;state='Operator · '+cmd.op;events.push({at:clock,cmd})}
 function step(){clock++;
  if(until){if(clock>=until){until=0;fresh()}return}
  w.step();if(!h){finished=w.done;return}
  const outcome=referee(w,judge),p=w.get('load').p;
  if(!judge.last||p.distanceTo(judge.last)>.12){judge.last=p.clone();judge.at=w.time}
  if(outcome||w.time-judge.at>30||w.time>=7200){state=outcome||'No displacement / time limit';
   if(auto){const t=agent.evaluate(obs());events.push({at:clock,result:t});finished=t.delivered||agent.trials.length>=trials;if(!finished)until=clock+120}
   else finished=true;
  }
 }
 function frame(){
  const b=w.bodies.get('load'),f=w.water?.s;
  if(f){for(const e of f.events.slice(eventIndex))events.push({jar:e});eventIndex=f.events.length}
  const stock=h?[...w.bodies.values()].filter(t=>t.mass&&t!==b).map(t=>({kind:t.a.kind,d:t.a.d,p:t.p.toArray(),q:t.q.toArray()})):[];
  return {version:1,team,time:clock/120,trial:agent?.active?.id||agent?.trials.length||1,done:finished,phase:h?state:w.state,
   load:b.p.toArray(),q:b.q.toArray(),work:w.work,stock,events:events.splice(0),
   water:f?[f.tank,f.carried,f.applied,f.lost,f.jars,f.stock].map(round):[],
   carriers:f?f.workers.map(a=>[a.state==='waiting'?-1:round(a.position),round(a.jar),round(a.path||0)]):[],
   road:f?f.sections.map(round):[]};
 }
 return {issue,observe:obs,frame,advance(n){if(!Number.isInteger(n)||n<0||n>3600)throw Error('Step must be 0–3600 ticks');for(let i=0;i<n&&!finished;i++)step();return frame()},close(){w.remove()}};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 let run;
 for await(const line of createInterface({input:process.stdin})){
  try{const m=JSON.parse(line);if(m.op==='start'){run?.close();run=null;run=await session(m);console.log(JSON.stringify({...run.frame(),config:m}));continue}
   if(!run)throw Error('Start a session first');
   if(m.op==='issue')run.issue(m.command);
   else if(!['observe','step'].includes(m.op))throw Error('Unsupported command');
   console.log(JSON.stringify(m.op==='observe'?run.observe():run.advance(m.ticks??0)));
  }catch(e){console.log(JSON.stringify({error:e.message}))}
 }
 run?.close();
}

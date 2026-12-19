// First Principles: no competitor imports, route, known winner, or design library.
// This is an evolutionary local controller, not an unrestricted language model.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function search(seed=1,initial=null){
 let random=seed>>>0;const rand=()=>((random=(1664525*random+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)],trials=[];let best=null,active=null;
 const goal=[5,0,57.575],ground=-73.3;
 const pull=(id,to)=>({op:'pull',id,to,speed:.32+rand()*.92});
 function propose(start){
  const id=trials.length+1,parent=best&&id%3===0?best:null;
  const commands=structuredClone(parent?.commands||(!trials.length&&initial)||[start]);
  const [x,,z]=start.p;
  if(parent){
   // Perturb command sequences, including arbitrary user-supplied ones. Leave
   // joint attachment locations alone so variant children retain connectivity.
   for(const a of commands){const scale=.7+.6*rand();
    if(a.op==='press')a.seconds=clamp(a.seconds*scale,.1,60);
    if(a.op==='rope')a.rate=clamp(a.rate*scale,0,1);
    if(a.op==='valve')a.area=clamp(a.area*scale,.001,1);
    if(a.op==='carry'||a.op==='pull'){
     a.speed=clamp(a.speed*scale,.05,a.op==='carry'?.8:1.5);
     if(a!==commands.at(-1)){for(const j of [0,2])a.to[j]=clamp(a.to[j]+rand()-.5,-2450,2450)}
    }
   }
  }
  if(!trials.length&&!initial)commands.push(pull('load',goal));
  if(trials.length&&commands.length<380){
   const parts=commands.filter(a=>a.op==='part'),added=[],efforts=[];
   // Grow the assembly from free ground adjacent to a chosen existing part.
   // No object is placed under the payload, in masonry, or high in the air.
   const count=1+Math.floor(rand()*5);
   for(let i=0;i<count;i++){
    const base=pick(parts),kind=pick(['wood','plank','roller','stone','wood','plank']);
    const diameter=.12+.36*rand(),h=kind==='roller'?diameter:.1+rand()*.55;
    const d=kind==='roller'?[h,h,1+rand()]:[kind==='plank'?1+4*rand():.28+.6*rand(),h,.3+rand()*.85];
    const p=[base.p[0],ground+h/2,base.p[2]],axis=pick([0,2]),sign=pick([-1,1]);
    p[axis]+=sign*((base.d[axis]+d[axis])/2+.015);
    if(p[0]+d[0]/2> -57.575||parts.some(b=>Math.abs(b.p[0]-p[0])<(b.d[0]+d[0])/2+.005&&Math.abs(b.p[2]-p[2])<(b.d[2]+d[2])/2+.005))continue;
    const name=`p${id}_${i}`;if(parts.some(a=>a.id===name))continue;
    const piece={op:'part',id:name,kind,p,d};parts.push(piece);added.push(piece);
    if(!['ramp','water','fill'].includes(base.kind)&&!base.rot?.some(Boolean)&&Math.abs(base.p[1]-ground-base.d[1]/2)<.01){
     const at=[p[0],ground+Math.min(h,base.d[1])/2,p[2]];at[axis]-=sign*(d[axis]/2+.0075);
     const joint=pick(['pin','rope','lash',null,null]);
     if(joint==='rope')added.push({op:joint,rate:.1+.4*rand(),path:[[base.id,[0,base.d[1]/2,0]],[name,[0,h/2,0]]]});
     else if(joint)added.push({op:joint,a:base.id,b:name,at});
    }
    if(rand()<.65){const op=pick(['carry','pull','press']),to=[x+4*rand()-2,0,z+rand()*6-3];
     if(op==='carry'){to[1]=ground+.45+1.8*rand();efforts.push({op,id:name,to,speed:.45})}
     if(op==='pull')efforts.push(pull(name,to));
     if(op==='press')efforts.push({op,id:name,at:[d[0]*.48,0,0],seconds:.5+rand()*3});
    }
   }
   const n=commands.findIndex(a=>['pull','press','carry'].includes(a.op));
   const steering=pull('load',[x+rand()*6-3,0,z+rand()*10-5]);
   commands.splice(n<0?commands.length:n,0,...added,...efforts,steering);
   if(!parent)commands.push(pull('load',goal));
  }
  active={id,parent:parent?.id,commands,label:commands.slice(1).map(c=>c.kind||c.op).join(' · ')};
  return commands;
 }
 function evaluate(obs){
  const load=obs.bodies.find(b=>b.id==='load'),[x,y,z]=load.position;
  const rise=y-ground-.45,miss=Math.hypot(x-goal[0],z-goal[2]),speed=Math.hypot(...load.velocity);
  const delivered=obs.delivery?.onMark&&obs.queue.length===0&&speed<.06&&obs.settled>=240;
  const score=(delivered?1e5:0)+rise+.12*(65-miss)-.1*speed-.000001*obs.work;
  const entry={...active,time:obs.time,score,rise,miss,work:obs.work,delivered:!!delivered};
  trials.push(entry);if(!best||score>best.score)best=entry;active=null;return entry;
 }
 return {seed,trials,propose,evaluate,get active(){return active},get best(){return best}};
}

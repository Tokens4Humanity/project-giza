// One cistern, finite stock, 10 L jars. Each dispatch accounts for a specific
// strip of the slope. Two passes; no moisture benefit until everyone returns.
export const CAPACITY=4000, JAR=10, RATE=1.2, LOSS=.10;
export function supply(length,height,r,m3,policy='near'){
 const stock=m3*1000,need=length*3*RATE*2/(1-LOSS);
 if(!(stock>=0&&stock<=CAPACITY&&length>0&&height>0&&length>=height&&Number.isInteger(r.crew)&&r.crew>0&&r.crew<=60&&r.g>0&&r.power>0))throw Error('Invalid water store, crew or slope');
 if(!['near','far'].includes(policy))throw Error('Unknown dispatch policy');
 // Split each pass into separately metered strips. Use equal doses; each pass needs its own return trip.
 const perPass=Math.ceil(need/2/JAR),portion=need/2/perPass;
 const workers=Array.from({length:r.crew},(_,id)=>({id,state:'waiting',jar:0,position:0,section:-1}));
 const s={stock,tank:stock,carried:0,lost:0,applied:0,need,jars:0,planned:stock?perPass*2:0,pass:1,sections:Array(perPass).fill(0),workers,work:0,done:stock===0,ready:false,policy,events:[]};
 let next=0,clock=0,gate=0;
 const available=new Set(Array.from({length:perPass},(_,i)=>i));
 function order(policy){
  if(!['near','far'].includes(policy)||s.done)throw Error('Expected near or far on an active water run');
  s.policy=policy;s.events.push([clock,-1,'dispatch',policy,0]);
 }
 const log=(worker,action,liters)=>s.events.push([clock,worker.id,action,worker.section,liters]);
 function tick(){
  if(s.done)return;
  const dt=.25;clock+=dt;
  for(const a of workers){
   if(a.state==='waiting'){
    if(clock<gate||next===perPass||s.tank<1e-8)continue;
    a.section=s.policy==='near'?Math.min(...available):Math.max(...available);available.delete(a.section);next++;
    a.jar=Math.min(portion,s.tank);s.tank-=a.jar;s.carried+=a.jar;
    a.state='approach';a.path=0;a.goal=(a.section+.5)/perPass;a.position=0;s.jars++;gate=clock+2;log(a,'fill',a.jar);
   }else if(a.state==='approach'){
    a.path=Math.min(1,a.path+dt*.9/2.4);if(a.path===1)a.state='out';
   }else if(a.state==='out'){
    const speed=Math.min(.90,r.power*length/((70+a.jar)*r.g*height));
    const delta=Math.min(speed*dt/length,a.goal-a.position);
    s.work+=delta*height*(70+a.jar)*r.g;a.position+=delta;
    if(a.position>=a.goal-1e-9){a.state='pour';a.wait=3}
   }else if(a.state==='pour'){
    a.wait-=dt;if(a.wait>0)continue;
    s.carried-=a.jar;s.lost+=a.jar*LOSS;s.applied+=a.jar*(1-LOSS);
    s.sections[a.section]+=a.jar/portion;log(a,'pour',a.jar);a.jar=0;a.state='back';
   }else if(a.state==='back'){
    a.position=Math.max(0,a.position-1.15*dt/length);
    if(a.position===0){a.state='unload';a.path=1}
   }else{
    a.path=Math.max(0,a.path-dt*1.15/4);if(!a.path){a.state='waiting';log(a,'return',0)}
   }
  }
  if(workers.every(a=>a.state==='waiting')){
   if(next===perPass&&s.pass===1&&s.tank>1e-8){next=0;s.pass=2;for(let i=0;i<perPass;i++)available.add(i)}
   else if(s.tank<1e-8||next===perPass){s.done=true;s.ready=s.sections.every(x=>x>=2-1e-8)}
  }
  if(Math.abs(s.tank+s.carried+s.applied+s.lost-stock)>1e-6)throw Error('Water balance error');
 }
 return {s,tick,order};
}

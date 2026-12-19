// SI. Origin: near left corner of the half-height terrace. y up.
import {Vector3,Quaternion,Euler} from 'three';
export function wedge([x,y,z]){return [-z/2,z/2].flatMap(t=>[[-x/2,-y/2,t],[x/2,-y/2,t],[x/2,y/2,t]])}
export const dt=1/120,defaults={g:9.81,crew:48,effort:200,power:80,mu:.2};
const V=(a)=>new Vector3(...a),arr=o=>[o.x(),o.y(),o.z()],vol=d=>d.reduce((a,b)=>a*b,1);
const check=(x,msg)=>{if(!x)throw Error(msg)};
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<3000);
export function terrain(){const base=[{kind:'earth',p:[0,-74.3,0],d:[5000,2,5000]}];
 for(let i=0;i<100;i++){let w=115.15+1.1515*i;base.push({kind:'course',p:[57.575,-(i+.5)*.733,57.575],d:[w,.733,w]})}
 base.push({kind:'seat',p:[72,.375,57.575],d:[84,.75,113]});return base}
export const limits={wood:90,earth:220000,water:120,stone:18000,rope:1500};
export class World{
 constructor(A,rules=defaults){this.A=A;this.rules={...rules};this.heap=[];this.bodies=new Map();this.constraints=[];this.cables=[];this.valves=[];this.pools=[];this.tasks=[];this.time=0;this.work=0;this.events=[];this.stock={...limits};this.active=0;
  const own=o=>this.own(o),config=own(new A.btDefaultCollisionConfiguration()),disp=own(new A.btCollisionDispatcher(config)),broad=own(new A.btDbvtBroadphase()),solver=own(new A.btSequentialImpulseConstraintSolver());
  this.world=own(new A.btDiscreteDynamicsWorld(disp,broad,solver,config));this.tmp=this.vec([0,0,0]);this.tmp2=this.vec([0,0,0]);this.world.setGravity(this.vec([0,-rules.g,0]));terrain().forEach((a,i)=>this.make({...a,id:'@'+i},true));
 }
 own(o){this.heap.push(o);return o}
 vec(p){return this.own(new this.A.btVector3(...p))}
 remove(){for(const j of this.constraints)this.world.removeConstraint(j);for(const b of this.bodies.values())this.world.removeRigidBody(b.body);for(const o of this.heap.reverse())this.A.destroy(o);this.heap=[]}
 pay(k,n){check(n>=0&&n<=this.stock[k],`Insufficient ${k}`);this.stock[k]-=n}
 get(id){const b=this.bodies.get(id);check(b,'Unknown body '+id);return b}
 make(a,base=false){const {kind,id,d,p,rot=[0,0,0]}=a,A=this.A;
  check(xyz(p)&&(base||xyz(d))&&d.every(n=>n>=.04)&&xyz(rot),'Bad dimensions or pose');check(!this.pools.some(pool=>pool.id===id)&&!this.bodies.has(id)&&typeof id==='string'&&id.length<50,'Duplicate or invalid id');
  let mass=0,volume=vol(d);if(!base){check(!id.startsWith('@')&&this.bodies.size<440,'Part limit / reserved id');
   if(kind==='water'){
    const [x,y,z]=p,[width,h,length]=d,bottom=y-h/2,wall=.14,rim=a.rim??h+.6;
    check(rot.every(x=>x===0)&&Number.isFinite(rim)&&rim>=h&&rim<=12,'Level tank needs rated walls above fill');
    const supported=[...this.bodies.values()].some(b=>{
     const t=b.a;if(!['earth','course','seat'].includes(t.kind)||Math.abs(t.p[1]+t.d[1]/2-bottom)>1e-5)return false;
     return [0,2].every(j=>Math.abs(t.p[j]-p[j])+d[j]/2+wall<=t.d[j]/2);
    });
    check(supported,'Water requires a supported tank: place its floor on the ground or a masonry course');
    check(![...this.bodies.values()].some(({a:t})=>['earth','course','seat','fill','ramp'].includes(t.kind)&&t.p[1]+t.d[1]/2>bottom+1e-5&&[0,2].every(j=>Math.abs(t.p[j]-p[j])<(t.d[j]+d[j])/2+wall)),'Tank intersects existing construction');
    check(id.length<35&&this.bodies.size<=436&&this.stock.earth>=2*wall*rim*(width+length+2*wall),'Insufficient space or wall material');
    this.pay('water',volume);
    for(const side of [-1,1]){
     this.make({kind:'fill',id:id+' wall x'+side,p:[x+side*(width+wall)/2,bottom+rim/2,z],d:[wall,rim,length]});
     this.make({kind:'fill',id:id+' wall z'+side,p:[x,bottom+rim/2,z+side*(length+wall)/2],d:[width+2*wall,rim,wall]});
    }
    this.pools.push({...a,bottom,level:h,rim,area:width*length});return
   }
   if(kind==='ramp')volume/=2;
   if(kind==='fill'||kind==='ramp'){check(rot[0]===0&&rot[2]===0,'Fill must be level');this.pay('earth',volume)}
   else if(kind==='stone'){mass=id==='load'?2500:volume*2350;this.pay('stone',mass)}
   else {check(['wood','plank','roller'].includes(kind),'Unknown material');if(kind==='roller'){check(d[0]===d[1],'Roller needs equal diameters');volume*=Math.PI/4}this.pay('wood',volume);mass=volume*560}
   check(!mass||mass>.05,'Too light');
  }
  const q=new Quaternion().setFromEuler(new Euler(...rot,'YXZ')),tr=this.own(new A.btTransform());tr.setIdentity();
  // A kilometre-long convex wedge loses precision in GJK near its toe.
  // For long roads use Bullet's box contact on the exact inclined surface.
  const road=kind==='ramp'&&d[0]>50;
  const slope=road?Math.atan2(d[1],d[0]):0,orientation=q.clone().multiply(new Quaternion().setFromEuler(new Euler(0,0,slope)));
  const center=road?V([0,-.1,0]).applyQuaternion(orientation).add(V(p)).toArray():p;
  tr.setOrigin(this.vec(center));tr.setRotation(this.own(new A.btQuaternion(...orientation.toArray())));
  const half=this.vec(road?[Math.hypot(d[0],d[1])/2,.1,d[2]/2]:d.map(x=>x/2)),shape=this.own(kind==='ramp'&&!road?new A.btConvexHullShape():kind==='roller'?new A.btCylinderShapeZ(half):new A.btBoxShape(half));shape.setMargin(kind==="ramp"?.0001:.004);
  if(kind==='ramp'&&!road)for(const pt of wedge(d))shape.addPoint(this.vec(pt),true);
  const inertia=this.vec([0,0,0]);if(mass)shape.calculateLocalInertia(mass,inertia);
  const info=this.own(new A.btRigidBodyConstructionInfo(mass,this.own(new A.btDefaultMotionState(tr)),shape,inertia)),body=this.own(new A.btRigidBody(info));
  body.setFriction(kind==='roller'?.92:kind==='stone'?.75:mass?.65:this.rules.mu/.65);body.setDamping(.005,.012);if(kind==='roller')body.setRollingFriction(.002);if(mass)body.setActivationState(4);
  this.world.addRigidBody(body);const b={a,body,mass,p:V(p),q,v:new Vector3(),w:new Vector3(),volume};this.bodies.set(id,b);return b
 }
 attach(a){const A=this.A,b=this.get(a.a),c=this.get(a.b);check(b!==c&&(b.mass||c.mass)&&xyz(a.at),'Invalid joint');
  for(const o of [b,c]){const q=V(a.at).sub(o.p).applyQuaternion(o.q.clone().invert());check(q.toArray().every((x,i)=>Math.abs(x)<=o.a.d[i]/2+.08),'Joint must touch both bodies')}
  const frame=o=>{const t=this.own(new A.btTransform());t.setIdentity();const inv=o.q.clone().invert();t.setOrigin(this.vec(V(a.at).sub(o.p).applyQuaternion(inv).toArray()));t.setRotation(this.own(new A.btQuaternion(...inv.toArray())));return t};
  const j=this.own(a.op==='pin'?new A.btPoint2PointConstraint(b.body,c.body,frame(b).getOrigin(),frame(c).getOrigin()):new A.btFixedConstraint(b.body,c.body,frame(b),frame(c)));
  j.setBreakingImpulseThreshold(80000*dt);this.world.addConstraint(j,true);this.constraints.push(j)
 }
 act(a){check(a&&typeof a==='object','Invalid command');const {op}=a;
  if(op==='part')this.make(a);
  else if(op==='lash'||op==='pin')this.attach(a);
  else if(op==='valve'){
   const [b,c]=[a.a,a.b].map(id=>this.pools.find(p=>p.id===id));check(b&&c&&b!==c&&Number.isFinite(a.area)&&a.area>0&&a.area<=1,'Invalid valve');this.valves.push({b,c,area:a.area});
  }else if(op==='rope'){
   check(Array.isArray(a.path)&&a.path.length>=2&&a.path.length<=36&&Number.isFinite(a.rate)&&a.rate>=0&&a.rate<=1,'Invalid cable');
   const path=a.path.map(([key,p])=>{check(xyz(p),'Invalid local eye');const b=this.get(key);check(p.every((x,i)=>Math.abs(x)<=b.a.d[i]/2+.04),'Eye outside body');return {b,p:V(p)}}),c={path,rate:a.rate,tension:0,snap:false};c.length=this.measure(c);this.pay('rope',c.length);this.cables.push(c);
  }else if(op==='carry'){
   const b=this.get(a.id);check(b.mass&&xyz(a.to)&&((a.to[1]<=3.1&&a.to[1]>=0&&b.p.y>=-1)||(a.to[1]>=-73.3&&a.to[1]<=-70.2&&b.p.y< -69))&&Number.isFinite(a.speed)&&a.speed>0&&a.speed<=.8,'Carry needs a reachable 3D destination and speed ≤ 0.8');this.tasks.push({b,to:V(a.to),speed:a.speed,carry:true});
  }else if(op==='pull'){
   const b=this.get(a.id);check(b.mass&&xyz(a.to)&&a.to[1]===0&&Number.isFinite(a.speed)&&a.speed>0&&a.speed<=1.5,'Horizontal target and speed required');this.tasks.push({b,to:V(a.to),speed:a.speed})
  }else if(op==='press'){
   const b=this.get(a.id);check(b.mass&&xyz(a.at)&&a.at.every((val,i)=>Math.abs(val)<=b.a.d[i]/2+.01)&&a.seconds>0&&a.seconds<=60,'Invalid bearing');this.tasks.push({b,offset:V(a.at),duration:a.seconds})
  }else if(op==='release'){this.tasks=[];this.cables.forEach(c=>c.rate=0)}
  else throw Error('Unknown command '+op);
  this.events.push([+this.time.toFixed(3),op,a.id||a.a||'']);
 }
 measure(c){c.points=c.path.map(o=>o.p.clone().applyQuaternion(o.b.q).add(o.b.p));return c.points.slice(1).reduce((s,p,i)=>s+p.distanceTo(c.points[i]),0)}
 force(b,f,off){if(!b.mass)return;this.tmp.setValue(f.x,f.y,f.z);this.tmp2.setValue(off.x,off.y,off.z);b.body.applyForce(this.tmp,this.tmp2)}
 step(){const {crew,effort,power,g}=this.rules;let cap=crew*Math.min(effort,70*g*.55),watts=crew*power;
  for(const c of this.cables){const len=this.measure(c);if(c.snap)continue;
   const pull=Math.min(c.rate,watts/Math.max(1,c.tension));const next=Math.max(.05,c.length-pull*dt);
   const speed=(len-(c.last??len))/dt;c.last=len;
   const t=Math.max(0,65000*(len-next)+2800*speed);
   if(t>=0&&t<=cap&&c.rate&&t*pull<=watts){this.work+=t*(c.length-next);c.length=next;cap-=t;watts=Math.max(0,watts-t*pull)}
   c.tension=Math.max(0,65000*(len-c.length)+2800*speed);if(c.tension>32000){c.snap=true;this.events.push([this.time,'rope broke']);continue}
   c.points.forEach((p,i)=>{for(const j of [i-1,i+1])if(c.points[j]){const b=c.path[i].b;this.force(b,c.points[j].clone().sub(p).normalize().multiplyScalar(c.tension),p.clone().sub(b.p))}})
  }
  const task=this.tasks[0];if(task?.carry){
   const {b,to,speed}=task,delta=to.clone().sub(b.p);
   if(delta.length()<.025&&b.v.length()<.06){this.tasks.shift();this.events.push([this.time,'waypoint',b.a.id])}
   else {
    const force=delta.multiplyScalar(4).clampLength(0,speed).sub(b.v).multiplyScalar(10).add(new Vector3(0,g,0)).multiplyScalar(b.mass);
    force.clampLength(0,cap);const power=force.dot(b.v);if(power>watts)force.multiplyScalar(watts/power);
    this.force(b,force,new Vector3());this.work+=Math.max(0,force.dot(b.v))*dt;
   }
  }else if(task){const {b,to,speed}=task;if(!to&&task.until===undefined)task.until=this.time+task.duration;const off=task.offset?.clone().applyQuaternion(b.q)||new Vector3();const u=b.w.clone().cross(off).add(b.v);
   const delta=to?to.clone().sub(b.p).setY(0):new Vector3(0,-1,0),dist=delta.length(),dir=delta.normalize(),along=u.dot(dir);
   if(to?dist<.13:this.time>=task.until){this.tasks.shift();this.events.push([this.time,'release',b.a.id])}
   else {const magnitude=Math.min(cap,watts/Math.max(.05,Math.abs(along)),to?Math.max(0,(Math.min(speed,dist)-along)*48000):cap);
    this.force(b,dir.multiplyScalar(magnitude),off);this.work+=Math.max(0,along*magnitude)*dt}
  }
  for(const {b,c,area} of this.valves){
   const head=b.bottom+b.level-c.bottom-c.level,[hi,lo]=head>0?[b,c]:[c,b];
   const amount=Math.min(Math.max(0,(lo.rim-lo.level)*lo.area),hi.level*hi.area,Math.abs(head)/(1/hi.area+1/lo.area),dt*.62*area*Math.sqrt(2*g*Math.abs(head)));
   hi.level-=amount/hi.area;lo.level+=amount/lo.area;
  }
  for(const pool of this.pools)for(const b of this.bodies.values())if(b.mass){
   const [x,,z]=pool.p,[w,,l]=pool.d,h=pool.level,y=pool.bottom+h/2,depth=b.a.d[1];if(Math.abs(b.p.x-x)>w/2||Math.abs(b.p.z-z)>l/2)continue;
   const wet=Math.max(0,Math.min(b.p.y+depth/2,y+h/2)-Math.max(b.p.y-depth/2,y-h/2))/depth;
   if(wet)this.force(b,b.v.clone().multiplyScalar(-wet*b.mass*2).add(new Vector3(0,1000*g*b.volume*wet,0)),new Vector3());
  }
  this.world.stepSimulation(dt,0);this.time+=dt;
  for(const b of this.bodies.values())if(b.mass){const tr=b.body.getWorldTransform(),q=tr.getRotation();b.p.set(...arr(tr.getOrigin()));b.q.set(q.x(),q.y(),q.z(),q.w());b.v.set(...arr(b.body.getLinearVelocity()));b.w.set(...arr(b.body.getAngularVelocity()));check(Number.isFinite(b.p.x),'Solver diverged')}
 }
 observe(){return {queue:this.tasks.map(t=>t.b.a.id),rules:{...this.rules},water:this.pools.map(p=>[p.id,p.level]),time:this.time,stock:{...this.stock},work:this.work,bodies:[...this.bodies.values()].filter(b=>b.mass).map(b=>({id:b.a.id,kind:b.a.kind,size:[...b.a.d],mass:b.mass,position:b.p.toArray(),rotation:b.q.toArray(),velocity:b.v.toArray()})),tension:this.cables.map(c=>c.snap?0:c.tension)}}
}

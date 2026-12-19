// T-003B. SI, positive upwards then inwards. A taut, massless, inextensible
// line constrains hand travel. A severed line has no constraint or tension.
export const H=73.3,D=65,dt=1/120,R=.21,TOP=H+6;
export const defaults={mass:2500,g:9.81,crew:40,effort:200,power:85,grip:.55,mu:.18,loss:.018,line:12,brake:10,anchor:45};
export const agents=[
 {name:'Skids',tool:'Dry runners',setup:65,parts:[4,6,8,10],margin:1.04,stroke:6,speed:1.15,idea:'Fewest viable strands. Long pulls, fewer resets.'},
 {name:'Rollers',tool:'Roller bed',setup:185,parts:[6,8,10],margin:1.45,stroke:4,speed:.82,idea:'Keep 45% starting reserve and use shorter strokes.'},
 {name:'Wet track',tool:'Damp runners',setup:125,parts:[10,8,6,4],margin:1.1,stroke:5,speed:.95,idea:'Spread the load across more moving wheels.'}
];
export function capacity(r){return r.crew*Math.min(r.effort,70*r.g*r.grip)}
// Each successive supporting leg loses one sheave's fraction. Two deck
// redirects and one head wheel precede the first load-bearing leg.
export function gain(r,n,reverse=false){let sum=0;for(let i=0;i<n;i++)sum+=(1-r.loss)**((3+i)*(reverse?-1:1));return sum}
export function design(r,id,override=0){const a=agents[id],cap=Math.min(capacity(r),r.line*1000,r.brake*1000);
 const need=n=>(r.mass+200)*r.g*1.025/gain(r,n);
 const n=override||a.parts.find(n=>need(n)*a.margin<=cap)||a.parts.at(-1);
 return {...a,n,need:need(n),cap};}
export function create(r=defaults,id=0,n=0){const a=design(r,id,n);return {r:{...r},id,a,y:0,x:0,v:0,time:0,work:0,stroke:0,travel:0,resets:0,phase:'lift',state:'Pull',wait:0,tension:0,peak:0,cut:false,done:false,log:[`Rig ${a.n} strands · ${a.n/2} moving wheels · ${(a.need/1000).toFixed(2)} kN breakaway`],trace:[]}}
function finish(s,msg){s.done=true;s.state=msg;s.log.push(`${s.time.toFixed(1)} s · ${msg}`)}
export function sever(s){if(s.done||s.phase==='change')return;s.cut=true;s.wait=0;s.tension=0;s.state='Line parted';s.log.push('Line parted · drive disconnected')}
// Agent issues force requests only. Seek a power-limited cruise and slow
// before stroke ends/seat. The solver below can refuse or back-drive it.
export function request(s,m,F,k,left){const {a,r,v}=s;
 const target=Math.min(a.speed/k,Math.sqrt(Math.max(0,.42*left)),Math.sqrt(Math.max(0,.42*(a.stroke-s.stroke)/k)));
 const cap=Math.min(capacity(r),r.crew*r.power/Math.max(.001,Math.abs(v)*k));
 return Math.max(0,Math.min(cap,(F.drag+m*(target-v)*5)/F.gain));}
export function step(s){if(s.done)return;const {r,a}=s;s.time+=dt;
 if(s.phase==='change'){s.wait-=dt;if(s.wait<=0){s.phase='slide';s.state='Pull';s.wait=0;s.log.push('Crew at transfer rope · direct pull')}return}
 const lift=s.phase==='lift',m=r.mass+(lift?200:0),k=lift?a.n:1,coord=lift?'y':'x',limit=lift?H:D,left=limit-s[coord];
 const mu=s.id===1?.055:s.id===2?r.mu*.72:r.mu;
 const weight=m*r.g,gravity=lift?weight:0,drag=lift?.02*weight:mu*weight,stiction=1.25*drag;
 const G=lift?gain(r,k):1,reverse=lift?gain(r,k,true):1;
 const holding=s.wait>0&&!s.cut;
 if(holding){s.wait=Math.max(0,s.wait-dt);if(!s.wait){s.stroke=0;s.state='Pull'}}
 const stop=s.stroke>=a.stroke-.002||left<.002;
 let t=s.cut?0:holding||stop?Math.min(gravity/G,r.brake*1000):request(s,m,{gain:G,drag:gravity+(s.v===0?stiction:drag)},k,left);
 if(lift&&!s.cut&&(stop||holding)&&t*reverse<gravity-stiction){s.log.push('Brake cannot hold · lost grip');sever(s);t=0}
 if(t>r.line*1000){sever(s);t=0}
 // Conservative resultant bound includes one departing tail.
 if(lift&&t*(G+1)>r.anchor*1000){s.log.push('Head support overload');sever(s);t=0}
 s.tension=t;s.peak=Math.max(t,s.peak);
 const drive=t*(s.v<0?reverse:G)-gravity;
 let acc=(drive-(s.v===0?Math.sign(drive)*Math.min(stiction,Math.abs(drive)):Math.sign(s.v)*drag))/m;
 let v=s.v+acc*dt;if(v*s.v<0)v=0;
 const dx=(s.v+v)*dt/2;s[coord]+=dx;s.v=v;
 if(!s.cut){s.stroke+=dx*k;s.travel+=dx*k;s.work+=Math.max(0,dx*k*t)}
 if(s[coord]<0||s.cut&&s[coord]===0){s[coord]=0;s.impact=Math.abs(v);s.v=0;return finish(s,s.cut?'Dropped · ground contact':'Stalled at ground')}
 if(s.cut){if(!lift&&Math.abs(v)<.0001)finish(s,'Broken transfer line');return}
 if(s[coord]>=limit-.002){if(Math.abs(v)>.22)return finish(s,'Unsafe arrival');
  s[coord]=limit;s.v=0;s.tension=0;s.stroke=0;
  if(lift){s.phase='change';s.state='Lock tray · move crew';s.wait=a.setup;s.log.push(`${s.time.toFixed(1)} s · lift complete; lock tray and change lines`)}
  else finish(s,'Seated');return}
 if(holding){if(v<-.01)sever(s);return}
 if(stop&&Math.abs(v)<.012){s.resets++;s.state='Brake · walk back';s.wait=a.stroke/1.3+1;return}
 if(s.v===0&&!stop&&drive<=stiction){return finish(s,'Stalled · insufficient pull')}
 if(s.time>7200)finish(s,'Time limit');
}

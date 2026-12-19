const $=id=>document.getElementById(id), text=(id,s)=>$(id).textContent=s;
const config={mass:['Stone + sledge',' kg',500,10000,100,2500],mu:['Sliding resistance μ','',0,.6,.01,.2],grade:['Grade (rise/run)','%',0,20,.5,5],run:['Horizontal run',' m',10,2000,10,500],effort:['Pull per person',' N',50,400,5,200]};
const fields=Object.keys(config),key='giza.haul.v1';
let saved=[],cases=[];
try {saved=JSON.parse(localStorage.getItem(key)||'[]').filter(p=>fields.every(k=>Number.isFinite(p[k])&&p[k]>=config[k][2]&&p[k]<=config[k][3]))}catch{text('notice','Local history unavailable. Export before closing.')}
for(const [id,[label,unit,min,max,step,value]] of Object.entries(config)){
 const input=Object.assign(document.createElement('input'),{type:'range',id,min,max,step,defaultValue:value});
 const title=document.createElement('label');title.htmlFor=id; title.textContent=label;
 const out=document.createElement('output');out.id=id+'Value';title.append(out);$('params').append(title,input);
}
const inputs=()=>Object.fromEntries(fields.map(k=>[k,$(k).valueAsNumber]));
const mj=j=>(j/1e6).toLocaleString('en-US',{maximumSignificantDigits:4});
function render(){
 const p=inputs(),r=transport(p);
 for(const k of fields)text(k+'Value',p[k]+config[k][1]);
 $('road').setAttribute('transform',`rotate(${-Math.atan(p.grade/100)*180/Math.PI} 0 226)`);
 text('route',`${r.length.toFixed(1)} m path · ${+r.rise.toFixed(2)} m rise`);
 text('force',(r.force/1000).toFixed(2)+' kN');text('crew',r.crew);text('work',mj(r.work)+' MJ');
 $('dragbar').style.width=(r.work?100*r.friction/r.work:0)+'%';$('dragbar').parentElement.style.opacity=r.work?1:0;
 text('caption',`Friction: ${mj(r.friction)} MJ · Lift: ${mj(r.lift)} MJ`);
 text('insight',r.work?`Friction accounts for ${(100*r.friction/r.work).toFixed(1)}% of this haul’s work. At μ = ${p.mu}, friction and lift are equal at a ${+(100*p.mu).toFixed(2)}% grade.`:'Ideal coasting: zero steady pull. Starting the load still requires force.');
 text('threshold',r.crossover?`At μ = ${p.mu}, sliding ${r.crossover.toFixed(2)} m on level ground costs as much mechanical work as lifting the same mass 36.65 m vertically. Over ${p.run} m, friction alone costs ${(p.run/r.crossover).toFixed(3)} times that reference lift.`:'With zero friction, no level distance matches the reference lift.');
 cases=[['Current',p],...[.1,.2,.3,.4].filter(mu=>mu!==p.mu).map(mu=>['Sweep',{...p,mu}]),...saved.map((v,i)=>['Saved '+(i+1),v])];
 $('results').replaceChildren();
 for(const [name,v] of cases){const a=transport(v),row=$('results').insertRow();const b=document.createElement('button');b.textContent=name;b.onclick=()=>{for(const k of fields)$(k).value=v[k];render();$('mass').focus()};row.insertCell().append(b);
 for(const value of [v.mass,v.mu,v.grade+'%',v.run,v.effort,(a.force/1000).toFixed(2),a.crew,mj(a.work)])row.insertCell().textContent=value;}
}
$('params').oninput=render;$('reset').onclick=()=>{$('params').reset();render()};
$('save').onclick=()=>{saved.push(inputs());render();try{localStorage.setItem(key,JSON.stringify(saved));text('notice',`Saved ${saved.length} in this browser. Select the row to restore it.`)}catch{text('notice','Session only. Export to retain your results.')}};
$('replay').onclick=()=>{const s=$('sled');s.getAnimations().forEach(a=>a.cancel());s.animate([{transform:'translate(45px,225px)'},{transform:'translate(430px,225px)'}],{duration:4200,fill:'forwards'})};
$('export').onclick=()=>{
 const lines=['case,mass_kg,mu,grade_pct,run_m,effort_N,path_m,rise_m,drag_N,gravity_N,force_N,crew,friction_J,lift_J,total_J,crossover_m'];
 for(const [name,p] of cases){const r=transport(p);lines.push([name,...fields.map(k=>p[k]),r.length,r.rise,r.drag,r.gravity,r.force,r.crew,r.friction,r.lift,r.work,r.crossover].join(','))}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));a.download='GIZA-EXP-002.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};render();

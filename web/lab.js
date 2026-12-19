function calculate(p) {
  const {mass_kg:m,height_m:h,side_m:b,g,years,days,hours}=p;
  if (![m,h,b,g,years,days,hours].every(x=>Number.isFinite(x)&&x>0)) throw Error('Use positive numbers.');
  const volume_m3=b*b*h/3, energy_TJ=m*g*h/4e12;
  const power_kW=energy_TJ*1e9/(3600*years*days*hours);
  let volume=0,moment=0;
  for(let i=0;i<10000;i++) {
    const z=h*(i+.5)/10000, dv=(b*(1-z/h))**2*h/10000;
    volume+=dv; moment+=dv*z;
  }
  const relative_error=Math.max(Math.abs(volume/volume_m3-1),Math.abs(moment/volume*4/h-1));
  if(!(relative_error<1e-7)) throw Error('Numerical check failed.');
  return {inputs:p,volume_m3,energy_TJ,power_kW,relative_error};
}
function setupLab(data,draw) {
  const runs=data.runs, base=runs[0], select=el('choice'), key='giza.exp001.v1.';
  const initial=runs.length;
  function add(run,i){
    const p=run.inputs;
    select.add(new Option(`Run ${i+1} · ${p.years} y · ${p.mass_kg/1e9} Mt`,i));
    const row=el('records').insertRow(0);
    const button=document.createElement('button');
    button.textContent=i===0?'Baseline':`Run ${i+1}`;
    button.onclick=()=>{select.value=i;draw();select.focus()};
    row.insertCell().append(button);
    const delta=(run.power_kW/base.power_kW-1)*100;
    for(const value of [p.mass_kg/1e9,p.height_m,p.years,run.energy_TJ.toFixed(3),run.power_kW.toFixed(2),`${delta>0?'+':''}${delta.toFixed(1)}%`])row.insertCell().textContent=value;
    put('count',`${runs.length} scenarios · ${runs.length-initial} custom`);
  }
  runs.forEach(add);
  try {
    const prior=Object.keys(localStorage).filter(k=>k.startsWith(key)).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>a.at-b.at);
    for(const {inputs,at} of prior){const r={...calculate(inputs),at};runs.push(r);add(r,runs.length-1)}
  } catch {put('notice','Could not restore all local scenarios. Export this session before closing.')}
  select.value=0;
  el('scenario').onsubmit=e=>{
    e.preventDefault();
    const inputs={...base.inputs,mass_kg:el('mass').valueAsNumber*1e9,height_m:el('tall').valueAsNumber,years:el('years').valueAsNumber};
    const run={...calculate(inputs),at:Date.now()};
    runs.push(run);add(run,runs.length-1);select.value=runs.length-1;draw();
    try {localStorage.setItem(key+crypto.randomUUID(),JSON.stringify(run));put('notice',`Run ${runs.length} saved in this browser. Selected above.`)}
    catch {put('notice','Session only: export before closing this tab.')}
  };
  el('export').onclick=()=>{
    const rows=runs.map((r,i)=>({scenario:i+1,utc:r.at?new Date(r.at).toISOString():data.timestamp,...r.inputs,energy_TJ:r.energy_TJ,power_kW:r.power_kW,volume_m3:r.volume_m3,relative_error:r.relative_error}));
    const csv=[Object.keys(rows[0]),...rows.map(Object.values)].map(row=>row.join(',')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='GIZA-EXP-001.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
}
if(typeof module!=='undefined')module.exports=calculate;

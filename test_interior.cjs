const assert=require('node:assert/strict'),{model,solid,ray,lengthIn,full,gap}=require('./web/interior.js');
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<=tol*Math.max(1,Math.abs(y)),`${x} != ${y}`);
const ref=model(0,88,48,2.3,false), hill=model(20,88,48,2.4,false), voided=model(20,88,48,2.3,true);
near(ref.built,230.3**2*146.6/3);near(solid(full).moment/ref.built,146.6/4);near(ray(hill,0,0).delta,2);near(ray(voided,0,0).delta,-13.8);near(hill.built-voided.built,864);
let n=0;
for(const h of [0,6.6,12.5,20,35,40])for(const w of [10,88,95])for(const t of [0,48,70]){
 const m=model(h,w,t,2.3,false),[,,a,b]=m.rock;
 let v=0,q=0;for(let j=0;j<10000;j++){const u=(j+.5)/10000,dv=4*(a+(b-a)*u)**2*h/10000;v+=dv;q+=dv*u*h}
 near(v,m.hill);near(m.work,(solid(full).moment-q)*2300*9.81/1e12);
 for(const x of [-110,-36,0,48,110])for(let angle=-70;angle<=70;angle++){
 const r=ray(m,x,angle);near(r.delta,0);near(r.total,ray(m,-x,-angle).total);assert(r.rock>=0&&r.rock<=r.total+1e-8);n++}
}
console.log(n,'rays passed. Default scenario:',hill);console.log('No hill',ref.work);

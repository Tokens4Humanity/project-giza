// Based on Gabriel Correa Soares’s compact transport model. Symmetric rotation is a GC test assumption.
// Coordinates are metres, +X along the stone. The four slings have two short ends apiece.
export const stations=[-4.05,-1.35,1.35,4.05];
export const arm=1.65,postZ=2.06,pinY=2.46,eyeY=1.50,initial=26*Math.PI/180;
export const eyeZ=postZ-arm*Math.cos(initial),lineLength=pinY-arm*Math.sin(initial)-eyeY;
export function position(angle,ratio){
 const z=postZ-arm*Math.cos(angle),y=pinY-arm*Math.sin(angle);
 const offset=z-eyeZ, vertical=Math.sqrt(lineLength**2-offset**2);
 const rise=y-vertical-eyeY;
 const jac=1-offset*Math.tan(angle)/vertical;
 return {angle,z,y,rise,drop:arm*ratio*(Math.sin(initial)-Math.sin(angle)),jac,tensionFactor:lineLength/vertical};
}
export function endAngle(p){
 let lo=-.53,hi=initial;
 for(let k=0;k<45;k++){
   const a=(lo+hi)/2;
   if(position(a,p.ratio).rise>p.stroke/100)lo=a;else hi=a;
 }
 return (lo+hi)/2;
}
export function motion(q,p){
 const t=Math.max(0,Math.min(1,Math.min(q,1-q)/.42));
 return position(initial+(endAngle(p)-initial)*t*t*(3-2*t),p.ratio);
}
export function carrierTest(p,g){
 const weight=p.tonnes*1000*g,eta=p.efficiency/100;
 const end=endAngle(p),last=position(end,p.ratio);
 let peak=0,maxTension=0;
 for(let i=0;i<=200;i++){
   const s=position(initial+(end-initial)*i/200,p.ratio);
   peak=Math.max(peak,s.jac*weight/(8*eta*p.ratio));
   maxTension=Math.max(maxTension,s.tensionFactor*weight/8);
 }
 return {levers:8,slings:4,peak_effort_N:peak,peak_link_N:maxTension,demand_N:weight,
  lift_m:last.rise,drop_m:last.drop,output_J:last.rise*weight,handle_work_J:last.rise*weight/eta,
  handle_clearance_m:pinY+arm*p.ratio*Math.sin(end)-.092,forward_m:0};
}

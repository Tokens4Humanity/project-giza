// EXP-003B. Coordinates in metres, densities in t/m³. [bottom, top, lower half-width, upper half-width].
const B=230.3,H=146.6,R=B/2,shellInset=2*Math.hypot(1,R/H);
const full=[0,H,R,0],core=[0,H*(1-shellInset/R),R-shellInset,0],gap=[55,61,6,6];
function solid([lo,hi,a,b]){
 const h=hi-lo,volume=4*h*(a*a+a*b+b*b)/3;
 return {volume,moment:lo*volume+h*h*(a*a+2*a*b+3*b*b)/3};
}
function model(height,width,top,rockDensity,voidOn){
 const a=R*width/100,b=a*top/100,rock=[0,height,a,b];
 if(!(height>=0&&height<=40&&a>0&&a<=core[2]&&b>=0&&b<=a&&b<=core[2]-R*height/H&&rockDensity>0))throw RangeError('Rock outside core');
 const all=solid(full),hill=solid(rock),empty=voidOn?solid(gap):{volume:0,moment:0};
 const built=all.volume-hill.volume-empty.volume;
 return {rock,rockDensity,voidOn,built,hill:hill.volume,share:100*hill.volume/all.volume,mass:built*2.3,work:(all.moment-hill.moment-empty.moment)*2300*9.81/1e12,reference:(all.moment-empty.moment)*2300*9.81/1e12};
}
// Clip an upward ray in the central x-z plane to z bounds and both sloping sides.
function lengthIn([lo,hi,a,b],x,angle){
 if(hi===lo)return 0;
 const t=angle*Math.PI/180,dx=Math.sin(t),dz=Math.cos(t),k=(b-a)/(hi-lo);
 let near=lo/dz,far=hi/dz;
 for(const sign of [-1,1]){
  const v=sign*dx-k*dz,w=a-k*lo-sign*x;
  if(Math.abs(v)<1e-12){if(w<0)return 0}
  else if(v>0)far=Math.min(far,w/v);else near=Math.max(near,w/v);
 }
 return Math.max(0,far-near);
}
function ray(m,x,angle){
 const total=lengthIn(full,x,angle),rock=lengthIn(m.rock,x,angle),air=m.voidOn?lengthIn(gap,x,angle):0;
 const baseline=total*2.3,delta=rock*(m.rockDensity-2.3)-air*2.3;
 return {total,rock,air,baseline,delta,opacity:baseline+delta};
}
if(typeof module!=='undefined')module.exports={model,solid,ray,lengthIn,full,core,gap};

#include <metal_stdlib>
using namespace metal;
struct V {float4 p,n,c;};
struct U {float4 eye,dir,right,up,sun,sx,sy,center,sky,info,fade;};
struct O {float4 position [[position]];float3 p,n;float4 c;float mat [[flat]];};
float3 shadowPos(float3 p,constant U &u){float3 d=p-u.center.xyz;return float3(dot(d,u.sx.xyz)/u.sx.w,dot(d,u.sy.xyz)/u.sx.w,0.5-dot(d,u.sun.xyz)/1800.);}
vertex float4 shadow(uint i [[vertex_id]],const device V *v [[buffer(0)]],constant U &u [[buffer(1)]]){return float4(shadowPos(v[i].p.xyz,u),1);}
vertex O mainV(uint i [[vertex_id]],const device V *v [[buffer(0)]],constant U &u [[buffer(1)]]){V a=v[i];float3 d=a.p.xyz-u.eye.xyz;float z=dot(d,u.dir.xyz);O o;o.position=float4(dot(d,u.right.xyz)*u.dir.w*.5625,dot(d,u.up.xyz)*u.dir.w,z*1.00002-.15,z);o.p=a.p.xyz;o.n=a.n.xyz;o.mat=a.n.w;o.c=a.c;return o;}
vertex float4 full(uint i [[vertex_id]]) {return float4(i==1?3.:-1.,i==2?3.:-1.,0.,1.);}
float hash(float2 p){float3 p3=fract(p.xyx*float3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
constexpr sampler sm(coord::normalized,address::repeat,filter::linear,mip_filter::linear);
float n2(texture2d<float> t,float2 p){return t.sample(sm,p/256.).r;}
float4 rocks(texture2d<float> t,float2 p){return t.sample(sm,p/32.);}
float3 air(float3 ray,constant U &u,texture2d<float> r){
 float h=max(0.,ray.y);float sun=max(0.,dot(ray,u.sun.xyz));float3 c=mix(float3(1.01,.67,.36),mix(float3(.064,.182,.29),float3(.014,.072,.151),saturate(h)),1.-exp(-h*5.));
 float2 s=ray.xz/max(.02,h)*2.2;float clouds=.6*n2(r,s)+.3*n2(r,s*2.1)+.1*n2(r,s*7.);
 c+=float3(1,.87,.7)*smoothstep(.58,.94,clouds)*.28*smoothstep(.0,.15,h);
 c+=float3(1,.75,.42)*(.14*pow(sun,6.)+1.6*pow(sun,120.)+4.*pow(sun,1400.)+9.*smoothstep(.99989,.99996,sun));return c;
}
fragment float4 backdrop(float4 p [[position]],constant U& u [[buffer(1)]],texture2d<float> r [[texture(0)]]){
 float2 q=p.xy/u.info.xy*2.-1.;float3 ray=normalize(u.dir.xyz*u.dir.w+u.right.xyz*q.x*1.77778-u.up.xyz*q.y);float3 s=air(ray,u,r);
 if(u.info.z==1)s=float3(.004,.010,.016)*(1.4-dot(q,q)*.47);
 return float4(s,1);
}
constexpr sampler sh(coord::normalized,address::clamp_to_edge,filter::linear,compare_func::less_equal);
float visibility(depth2d<float> map,float3 p,float3 n,constant U& u){float3 a=shadowPos(p+n*(u.sx.w*.00037+.0008),u);float2 uv=a.xy*float2(.5,-.5)+.5;
 float2 e=abs(a.xy);if(max(e.x,e.y)>.999)return 1.;float z=a.z-(.001+u.sx.w*.00007)/1800.;float s=0.;
 for(int i=0;i<4;i++){float2 d=float2((i&1)?-.58:.58,(i&2)?-.58:.58);s+=map.sample_compare(sh,uv+d/float(map.get_width()),z);}return s*.25;}
fragment float4 surface(O o [[stage_in]],constant U& u [[buffer(1)]],texture2d<float> r [[texture(0)]],depth2d<float> map [[texture(1)]]){
 float3 p=o.p,n=normalize(o.n),albedo=o.c.xyz,ray=normalize(p-u.eye.xyz);float d=length(p-u.eye.xyz);int m=int(o.mat+.1);
 float2 uv=abs(n.y)>.82?p.xz:float2(abs(n.z)>abs(n.x)?p.x:p.z,p.y);
 float4 a=rocks(r,uv*.55),b=rocks(r,uv*4.5+82.),c=rocks(r,uv*25.13);
 float h=(a.g-.5)*.51+(b.g-.5)*.39+(c.g-.5)*.31;float ao=1.;float3 col;
 if(m==1 || m==2 || m==4 || m==5 || m==8){ // courses, pavement, granite, polished casing
  float row=o.c.w;float2 q=uv;
  if(m==2||m==4){q.y/=m==4?1.193:1.36;row=floor(q.y);}
  float unit=m==4?2.78:1.27+.34*hash(float2(row,74));
  float uu=q.x/unit+row*7.821;float2 key=float2(floor(uu),row);
  float tint=m==8?.5:hash(key);float j=abs(fract(uu+.5)-.5)*unit;
  if(m==2||m==4)j=min(j,abs(fract(q.y+.5)-.5));
  float footprint=max(.0001,max(length(dfdx(uv)),length(dfdy(uv))));
  float seam=(m==5?.003:m==4?.006:.019)*(1.+b.g);
  j+=h*seam;
  if(m==8)j=1.;
  float bevel=smoothstep(-.001,seam+footprint*.5,j);
  float vis=1.-smoothstep(.028,.32,footprint);
  albedo*=1.+(tint-.5)*(m==5?.05:.21)*(.4+.6*vis);
  albedo*=1.+(a.g-.5)*.18+(a.b-.5)*.10;
  ao*=mix(1.,.33+.67*bevel,vis*(m==5?.46:1.));
  if(m==4||m==8){float speck=c.r;albedo*=.58+smoothstep(.3,.75,speck)*.95;albedo+=pow(max(0.,c.r),7.)*float3(.25,.185,.14);}
  else if(m!=5){float fossil=sin(uv.y*49.+a.r*6.+b.g*4.);albedo*=.97+.03*fossil;}
  n=normalize(n+float3(b.g-.5,c.r-.5,a.g-.5)*(m==5?.06:.24)*vis);
 }else if(m==3){ // plateau
  float2 q=p.xz;float4 g=rocks(r,q*.059);h+=.26*(g.g-.5)+.16*(g.b-.5);
  albedo*=.87+.18*smoothstep(-.2,.1,a.g-.5)+.055*sin(q.x*7.+a.g*23.+q.y*3.2);
  albedo=mix(albedo,float3(.16,.16,.053),.52*smoothstep(590.,720.,p.x)*smoothstep(.29,.6,g.g));
  ao*=.79+.21*smoothstep(115.12,122.,max(abs(q.x),abs(q.y)));
 }else if(m==6){albedo*=.79+.32*a.r+.12*sin(uv.y*52.+10.*b.g);}
 else if(m==7){albedo+=.09*sin(p.x*.9+p.z*1.2+a.r*3.);}
 else if(m==9){return float4(albedo,1);}
 else if(m==10){ // dots indicating a volume, never a solid room
  return float4(albedo*(1.3+.22*sin(p.x*3.+u.sky.z*2.)),1);
 }
 albedo*=max(.32,1.+h*(m==5?.33:.86));
 float sun=max(0.,dot(n,u.sun.xyz));float lit=visibility(map,p,n,u);
 float3 warm=float3(1,.74,.444)*u.sun.w;
 float3 hemi=mix(float3(.19,.121,.089),float3(.28,.39,.55),saturate(n.y*.7+.45));
 col=albedo*(hemi*u.sky.x+warm*lit*sun)*ao;
 if(m==7)col=mix(col,float3(.04,.20,.24),.58)+.45*pow(saturate(dot(reflect(ray,n),u.sun.xyz)),45.);
 if(u.info.z==1){col=albedo*(.45+.5*abs(n.z)+.18*n.y)*ao;}
 if(u.info.z==2){ // granite interior, warm grazing light
  float3 L=u.center.xyz-p+float3(-2,1,0);float strength=17./(1.+dot(L,L));
  col=albedo*(float3(.28,.23,.17)+float3(1.3,1.18,.8)*strength*max(.0,dot(n,normalize(L))))*ao;
  float scan=p.x-u.sky.w;
  float2 q=uv*27.;float dotmask=1.-smoothstep(.09,.30,length(fract(q)-.5));
  col=mix(col,col*.27+float3(.24,.75,.82)*dotmask,smoothstep(-.25,.25,-scan)*.9);
  col+=float3(.22,.88,.99)*exp(-abs(scan)*18.);
 }
 if(u.info.z==0){float fog=1.-exp(-d*u.sky.y*.64);float3 mist=mix(float3(.72,.495,.292),float3(.77,.67,.53),saturate(ray.y+0.24));col=mix(col,mist,fog);}
 return float4(col,1);
}
constexpr sampler image(coord::normalized,address::clamp_to_edge,filter::linear);
fragment float4 finish(float4 p [[position]],constant U& u [[buffer(1)]],texture2d<float> color [[texture(0)]],depth2d<float> depth [[texture(1)]],texture2d<float> type [[texture(2)]]){
 float2 uv=p.xy/u.info.xy;float3 c=color.sample(image,uv).rgb;
 float z=.15/max(.00001,1.00002-depth.sample(image,uv));float occ=0.;
 if(z<1250.){float radius=clamp(350./z,1.6,12.);for(int i=0;i<8;i++){
  float ang=float(i)*2.39996;float2 shift=float2(cos(ang),sin(ang))*radius*(.45+.23*i)/u.info.xy;
  float s=.15/max(.00001,1.00002-depth.sample(image,uv+shift));float dd=z-s;
  occ+=smoothstep(.002*z,.007*z,dd)*(1.-smoothstep(.1*z+.2,.3*z+1.,dd));}}
 c*=1.-occ*.058;float2 q=uv-.5;c*=u.info.w*(1.-.46*dot(q,q));
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(saturate(c),float3(.49));
 c=mix(float3(dot(c,float3(.23,.65,.12))),c,1.12);c+=float3(-.014,.012,.028)*(1.-c);
 c=(c-.38)*1.12+.38;
 c+=(hash(p.xy+u.sky.z*41.7)-.5)*.019;
 float4 overlay=type.sample(image,uv);c=c*(1.-overlay.a*u.fade.x)+overlay.rgb*u.fade.x;
 return float4(c*u.fade.y,1);
}

constexpr int N=19;int seconds[N]={6,7,7,8,8,7,8,7,8,8,7,8,7,7,7,7,7,8,8};
constexpr float R=115.15f,peak=146.6f,k=R/peak,s=.12328f,Pi=3.14159265f;
P sand={.61,.445,.29},lime={.73,.61,.46},white={.91,.846,.73},rock={.395,.245,.15},gran={.33,.15,.092},wood={.17,.073,.028},flax={.48,.30,.141},cyan={.08,.83,.84},gold={1.2,.55,.143};
float radius(float h){return R-k*h;}
float rnd(int n){uint a=uint(n)*2654435761u+5111u;a^=a>>16;a*=2246822519u;a^=a>>13;return (a&65535)/65535.f;}
P rotateY(P p,float a){return v(p.x*cosf(a)+p.z*sinf(a),p.y,-p.x*sinf(a)+p.z*cosf(a));}
P rot(P p,int i){switch(i&3){case 1:return v(p.z,p.y,-p.x);case 2:return v(-p.x,p.y,-p.z);case 3:return v(-p.z,p.y,p.x);default:return p;}}
void tri(P a,P b,P c,P n,P tint,int m=0,float j=0){Q nn=q(n,m),col=q(tint,j);geo.insert(geo.end(),{{q(a),nn,col},{q(b),nn,col},{q(c),nn,col}});}
void quad(P a,P b,P c,P d,P n,P tint,int m=0,float j=0){tri(a,b,c,n,tint,m,j);tri(a,c,d,n,tint,m,j);}
void ob(P p,P x,P y,P z,P tint,int m=0,float j=0){x*=.5f;y*=.5f;z*=.5f;P i=norm(x),l=norm(y),t=norm(z);
 for(float f:{-1.f,1.f}){P o=p+z*f;quad(o-x-y,o+x-y,o+x+y,o-x+y,t*f,tint,m,j);o=p+x*f;quad(o-z-y,o+z-y,o+z+y,o-z+y,i*f,tint,m,j);o=p+y*f;quad(o-x-z,o+x-z,o+x+z,o-x+z,l*f,tint,m,j);}}
void box(P a,float w,float h,float d,P c,int m=0,float j=0){ob(a,X*w,Y*h,Z*d,c,m,j);}
void rod(P a,P b,float r,P tint,int sides=6,float ratio=1,int m=0){P unit=norm(b-a),x=norm(cross(unit,fabs(unit.y)>.95?X:Y)),z=cross(x,unit);P last=x;
 for(int i=1;i<=sides;i++){float t=2*Pi*i/sides;P next=x*cosf(t)+z*sinf(t);quad(a+last*r,a+next*r,b+next*(r*ratio),b+last*(r*ratio),norm(next+last),tint,m);if(r>.05){tri(b,b+next*(r*ratio),b+last*(r*ratio),unit,tint,m);tri(a,a+next*r,a+last*r,-unit,tint,m);}last=next;}}
void view(P eye,P tgt,float fov,P sun,float area,float fog=.00155,float sky=.75,float power=1.22,float ev=.87,int mode=0){P dir=norm(tgt-eye),right=norm(cross(dir,Y)),up=cross(right,dir);sun=norm(sun);P sx=norm(cross(Y,sun)),sy=cross(sun,sx);u={q(eye),q(dir,1/tanf(fov*Pi/360)),q(right),q(up),q(sun,power),q(sx,area),q(sy,area),q(tgt),{sky,fog,0,-100},{0,0,(float)mode,ev},{1,1,1,1}};}
void palm(P o,int id){float h=4+5*rnd(id+11);P p=o+v(.4,h,.1);rod(o,p,.21,wood,6,.63);for(int i=0;i<10;i++){P d=rotateY(X,i*2.4+id);P mid=p+d*(1.4f+rnd(id+i)) + Y*(rnd(i+91)*1.7f),end=mid+d*1.41f-Y*(.65f+rnd(id+24*i)*1.4f),side=cross(d,Y)*.47f;P c=v(.10,.14,.036)*(.7f+.6f*rnd(id*4+i));tri(p,mid+side,mid-side,Y,c);tri(end,mid+side,mid-side,Y,c);}}
#include "terrain.h"
void plateau(float time,bool detail=true){
 quad(v(-4200,-.12,-4200),v(4200,-.12,-4200),v(4200,-.12,4200),v(-4200,-.12,4200),Y,sand,3);
 hills();
 for(int i=0;i<45;i++){
 float x=550+230*rnd(i),z=1800*rnd(i*11)-900;
 box(v(x,.004,z),43+72*rnd(i*7),.03,68,v(.124,.205,.055),3);}
 for(int i=0;i<58;i++){float z=i*35-1000,x=740+90*sin(z*.006);box(v(x,.045,z),65,.08,37,v(.05,.19,.22),7);}
 for(int i=0;i<470;i++){float x=(rnd(i*23)-.5)*800,z=(rnd(i*63+44)-.5)*800;if(max(fabs(x),fabs(z))<170)continue;float w=.85f+6*rnd(i);box(v(x,rnd(i*45)*1.4f-.9,z),w,1.8f,w*.6f,rock*(1.1f+.5f*rnd(i+45)),3);}
 for(int i=0;i<5;i++){float x=136+i*19;for(int j=0;j<9;j++){float z=-104+j*23;box(v(x,.003,z),13,.04,18,rock,3);for(int k=0;k<4;k++){float t=z-6+k*4;box(v(x,1.15,t),11,2.3,3.2,v(.46,.293,.16),1,k);box(v(x-5.6f,.87,t),.15,1.75,1,wood*.18f);}}}
 for(int i=0;i<140;i++)palm(v(233+280*rnd(i*3),0,600*rnd(i*109)-300),i);
 if(!detail)return;
 for(int i=0;i<325;i++){
  int f=i%4;float x=224*rnd(98+i*68)-112,z=122+30*rnd(i*81);
  P a=rot(v(x,0,z),f);float h=.6f+rnd(i)*1.14f;
  if(i%7){box(a+Y*h*.5,1.6,h,1.2,lime*(.61f+.45f*rnd(i+23)),1,i);}
  else {for(float m:{-1.f,1.f})for(float l:{-1.f,1.f}){P b=a+v(m*2,0,l*1.6);rod(b,b+Y*2.3,.073,wood,5);}
   for(int j=0;j<7;j++) box(a+v(j*.64-1.92,2.32+.15*cos(j*.84),0),.65,.06,3.5,j%2?flax:lime);}}
 for(int i=0;i<12;i++){P n=rot(Z,i%4),l=rot(X,i%4);P p=n*137.f+l*(i*19.f-100);ob(p,l*6,Y*.03,n*43,rock*1.14f,3);}
}
struct Leg{float y,h,x,end;int side;};
vector<Leg> paths;
void initPaths(){if(!paths.empty())return;for(int f=0;f<4;f++){
 float y=0;for(int i=0;i<32&&radius(y)>2.15;i++){
 float x=-radius(y)+1.9f;float h=y+(-2*x)*s/(1+s*k);float end=radius(h)-1.9f;
 if(y<139.5f && (y<126||f%2==0)&&(y<136||f==0))paths.push_back({y,h,x,end,(f+i)%4}); y=h;
 }}}
P pos(Leg l,float x,float lateral=0){float y=l.y+(x-l.x)*s;return rot(v(x,y,radius(y)-1.9+lateral),l.side);}
void man(P base,P forward,int id,float t,bool close,bool pull=true){
 P F=norm(forward),L=norm(cross(Y,F));auto point=[&](float x,float y,float z){return base+F*x+L*z+Y*y;};
 P skin=v(.26,.106,.049)*(.66f+.6f*rnd(id*35+4));P cloth=white*(.51f+.53f*rnd(id*52));float lean=pull?.31f+.041f*sin(t*4.7+id):.03;
 if(!close){rod(base,point(0,.83,0),.118,cloth,4);rod(point(0,.83,0),point(lean,1.46,0),.16,skin,4);rod(point(lean,1.46,0),point(lean,1.71,0),.124,id%3?wood:cloth,4);return;}
 float stride=sin(t*4.7+id*17)*.21f,lift=.023*cos(t*9.4+id);P hip=point(0,.87+lift,0),shoulder=point(lean,1.37+lift,0);
 P axis=norm(shoulder-hip),sideaxis=cross(axis,L);
 oval(hip+(shoulder-hip)*.48f,sideaxis*.131f,axis*.37f,L*.164f,skin);
 oval(hip+(shoulder-hip)*.8f,sideaxis*.145f,axis*.207f,L*.213f,skin);

 rod(hip+Y*.053f,hip-Y*.29f,.18,cloth,16,1.3);rod(hip+Y*.048f,hip,.186,flax,16);
 for(int fold=0;fold<12;fold++){P across=rotateY(F,fold*Pi/6);rod(hip+across*.177f,hip-Y*.28f+across*.231f,.0065,cloth*.85f,4);}
 P neck=shoulder+F*.045f;rod(neck,neck+Y*.17f,.084,skin,7);
 P head=neck+Y*.195f+F*.042f;oval(head,F*.106f,Y*.138f,L*.091f,skin);
 P cap=id%4?wood*.129f:cloth;
 oval(head-F*.02f+Y*.066f,F*.119f,Y*.094f,L*.103f,cap);
 if(id%4==0){rod(head+Y*.053f,head+Y*.091f,.124,cloth*.84f,16,.94f);rod(head-F*.108f+Y*.054f,neck-F*.13f,.036,cloth,6,.76f);}
 for(float u:{-1.f,1.f}){oval(head+L*u*.088f,F*.019f,Y*.035f,L*.014f,skin);oval(head+F*.094f+L*(u*.037f)+Y*.018f,F*.008f,Y*.006f,L*.018f,wood*.13f);}
 rod(head+F*.102f,head+F*.126f-Y*.032f,.017,skin,6,.74);rod(head+F*.097f-Y*.064f-L*.02f,head+F*.097f-Y*.064f+L*.02f,.0045,skin*.43f,5);
 for(float side:{-1.f,1.f}){float r=side*stride;P a=hip+L*(side*.087f),b=point(.07+r*.57,.46+lift,side*.10),c=point(r,.073+max(0.f,.08f*side*cosf(t*4.7+id*17)),side*.10);rod(a,b,.103,skin,7,.76);rod(b,c,.078,skin,7,.55);rod(c,c+F*.18f-Y*.025f,.059,skin,7,.75);
 a=shoulder+L*(side*.177f);oval(a,F*.086f,Y*.095f,L*.086f,skin);b=point(.23,1.10+lift,side*.19);c=point(pull?.41:-r,1.00,side*.09);rod(a,b,.081,skin,7,.76);rod(b,c,.063,skin,7,.64);oval(c+F*.04f,F*.077f,Y*.053f,L*.044f,skin);}
}
void haul(Leg l,float x,float time,bool close,bool empty=false){
 P base=pos(l,x)+Y*.065f,F=norm(pos(l,x+1)-pos(l,x)),L=rot(Z,l.side),along=rot(X,l.side),B=norm(cross(L,F));
 if(empty)F=-F;
 for(float side:{-1.f,1.f}){P a=base+L*(side*.45f);ob(a+B*.09f,F*2.47f,B*.155f,L*.137f,wood,6);rod(a+F*1.17f+B*.08f,a+F*1.5f+B*.31f,.078,wood);}
 for(int j=-2;j<=2;j++)ob(base+F*(.42f*j)+B*.21f,F*.18f,B*.11f,L*1.3f,wood,6);
 if(!empty){ob(base+B*.71f,F*1.37f,B*.89f,L*1.07f,white*.97f);for(float u:{-.4f,.4f}){P a=base+F*u;for(float b:{-.56f,.56f})rod(a+L*b+B*.18f,a+L*b+B*1.19f,.018,flax);rod(a-L*.56f+B*1.19f,a+L*.56f+B*1.19f,.019,flax);}}
 int count=empty?3:(close?20:11);
 for(int row=0;row<2;row++){float side=row?-.44:.44;float sign=empty?-1:1;P prior=base+F*1.18f+B*.2f+L*side;
  for(int i=0;i<count;i++){float dx=x+sign*(3.25f+i*.98f+.14f*rnd(i*53+row));if(dx<l.x+.3||dx>l.end-.65)break;P a=pos(l,dx,side+side*.42f)+Y*.066f;man(a,along*sign,i+row*18,time,close);P next=a+Y+along*(.45f*sign)-L*(side*.24f);rod(prior,next,.022,flax,5);prior=next;}}
}
void masonry(float height,float time,float closing=999,bool crowd=true){
 initPaths();const float step=peak/203.f;float capped=max(0.f,min(height,closing));
 for(int i=0;i<203;i++){
  float y=i*step;if(y>=height)break;float next=min(height,y+step),r=radius(y),t=radius(next),dh=next-y;
  for(int j=0;j<4;j++){
   P z=rot(Z,j),x=rot(X,j);auto pt=[&](float a,float b,float c){return x*a+Y*b+z*c;};
   if(y>=closing){float d=0;quad(pt(-r,y,r),pt(r,y,r),pt(t,next-d,t),pt(-t,next-d,t),norm(z+Y*k),white*(.97f+rnd(i)*.04f),5,i);continue;}
   float from=-r;P stone=lime*(.76f+.18f*rnd(i));
   auto strip=[&](float a,float b){if(b<=a+.0002)return;
    quad(pt(a,y,r),pt(b,y,r),pt(b,next-.026,r),pt(a,next-.026,r),z,stone,1,i);
    quad(pt(a,next-.026,r),pt(b,next-.026,r),pt(b,next,r-.03),pt(a,next,r-.03),norm(z+Y),stone,1,i);
    float l=max(-t,a),m=min(t,b);if(l>m)l=m=(l>0?t:-t);
    quad(pt(a,next,r-.03),pt(b,next,r-.03),pt(m,next,t),pt(l,next,t),Y,stone,1,i);};
   // Find the part of this perimeter course left out for the rising road.
   for(auto l:paths)if(l.side==j&&l.y<next&&l.h>y-4.85f){
    float a=max(l.x-2,l.x+(y-4.85f-l.y)/s),b=min(l.end+2,l.x+(next-l.y)/s);
    if(y>128.f && a<r&&b> -r){float r2=max(0.f,r-3.9f);float l0=max(-r,a),l1=min(r,b);quad(pt(l0,y,r2),pt(l1,y,r2),pt(l1,next,r2),pt(l0,next,r2),z,rock,2);}

    if(a>=r||b<=-r||b<a)continue;strip(from,min(a,r));from=max(from,b);
   }strip(from,r);
  }
 }
 float roof=radius(height);if(roof>.01)quad(v(-roof,height,-roof),v(roof,height,-roof),v(roof,height,roof),v(-roof,height,roof),Y,lime*.92f,2);
 int idx=0;
 for(auto l:paths){idx++;if(l.y>=capped-.002)continue;float end=min(l.end,l.x+(capped-l.y)/s);int j=l.side;P x=rot(X,j),z=rot(Z,j);
  auto pt=[&](float a,float h,float d){return pos(l,a,d)+Y*h;};
  P road=v(.34,.195,.085);float a=l.x,b=end;
  quad(pt(a,.036,1.92),pt(b,.036,1.92),pt(b,.036,-1.93),pt(a,.036,-1.93),norm(Y-x*s),road,3);
  quad(pt(a,.036,1.92),pt(b,.036,1.92),pt(b,-1.52,1.95),pt(a,-1.52,1.95),z,rock,1,idx);
  quad(pt(a,-.04,1.88),pt(b,-.04,1.88),pt(b,-1.32,2.95),pt(a,-1.32,2.95),norm(z+Y*.76f),rock*1.6f,2);
  for(float lane:{-.42f,.42f})quad(pt(a,.045,lane-.10),pt(b,.045,lane-.10),pt(b,.045,lane+.10),pt(a,.045,lane+.10),norm(Y-x*s),rock*1.13f,3);
  for(float r=a;r<b-.001;){float f=min(r+1.7f,b);float h=min(4.94f,height-pos(l,r).y),h2=min(4.94f,height-pos(l,f).y);
   if(l.y>112){h=min(h,.2f+min(r-a,b-r));h2=min(h2,.2f+min(f-a,b-f));}
   quad(pt(r,-.5,-1.91),pt(f,-.5,-1.91),pt(f,h2,-1.91),pt(r,h,-1.91),z,lime*.62f,2);
   if(r>a&&f<b){auto p=pos(l,(r+f)*.5,1.79f);ob(p+Y*.226f,(x+Y*s-z*(k*s))*(f-r-.025f),Y*.40f,z*.24f,lime*.78f);}
   r=f;}
  if(end>=l.end-.001&&l.h<height-.12){P pp=pos(l,l.end);box(pp-Y*.37f,4.35,.83,4.35,rock,2);if(l.h<125)for(float off:{-1.7f,1.7f})rod(pp+z*off,pp+z*off+Y*.93,.088,wood);}
  if(!crowd)continue;
  bool empty=idx>int(paths.size()*.74f);float L=b-a;
  for(int i=0;i<int(L/30);i++){float h=fmodf(4+i*30.f+time*.63f+idx*2.f,L);if(h>L-20||h<1.5)continue;haul(l,empty?b-h:a+h,time,false,empty);}
 }
 if(crowd&&roof>6){
  for(int i=0;i<280;i++){P p=v((rnd(231+i*3)*2-1)*roof*.92,height,(rnd(232+i*3)*2-1)*roof*.92);if(i<min(80,int(roof*roof/10)))box(p+Y*.36,1.32,.72,1.18,lime*(.75f+.28f*rnd(i)),1,i);else if(i>=80&&i<roof*4)man(p,X,i,time,false);}}
}
void section(float time,int shot){
 // North is left. A simplified longitudinal projection, with enlarged channels.
 P dark=v(.074,.101,.126),ochre=v(.54,.33,.14),light=v(.77,.69,.52);
 for(int i=0;i<203;i++){float y=peak*i/203.f,r=radius(y);box(v(0,y+.34,-12),2*r,.695,18,dark*(.68f+.29f*rnd(i)),1,i);}
 for(int i:{-1,1})rod(v(R*i,0,-1),v(0,peak,-1),.083,light,6,1,9);
 auto passage=[&](float a,float h,float b,float t,float width,P c){P p=v(a,h,0),q=v(b,t,0),d=q-p;ob((p+q)*.5,d,norm(cross(Z,d))*width,Z*.8,c,9);};
 passage(-102,16,-39,-15,1,ochre);passage(-70,0,-39.3,21.25,1.1,light);
 passage(-39.3,21.25,0,21.25,1.18,light);passage(-39.3,25.1,1.57,46.9,7.85,v(.45,.30,.17));
 passage(-39.3,21.3,1.57,42.9,.57,light);passage(1.57,43.6,8.45,43.6,1.4,light);
 box(v(0,23.65,.5),5.18,4.95,1.2,light,9);box(v(11.015,45.92,.5),5.23,5.84,1.4,light,9);
 for(int i=0;i<5;i++)box(v(11,50.24+2.15*i,.5),5.27,.89,1.35,ochre,9);
 for(int side:{-1,1}){P p=v(11+side*2.61f,44,2),a=p+X*(side*(side<0?2.63f:1.72f)),b=v(side*radius(side<0?78.43:77.55),side<0?78.43:77.55,2);
  rod(p,a,.21,cyan,7,1,9);rod(a,b,.21,cyan,7,1,9);
  p=v(side*2.59,22.6,2);a=p+X*(side*1.95f);b=v(side*51,62,2);rod(p,a,.21,cyan,7,1,9);rod(a,b,.21,cyan,7,1,9);box(b,.78,.78,.8,gold,9);}
 if(shot==10){for(int i=0;i<3300;i++){
  float d=rnd(4*i+8),g=(rnd(4*i+16)+rnd(3*i+7)+rnd(7*i)-1.5)*6;
  P p=v(-35+32*d,46+d*15+g,2+rnd(i*53)*3);
  if(rnd(5*i+4)<sat(time*1.8f))box(p,.155,.155,.15,gold*(.4f+.6f*rnd(i)),10);
 }}
 if(shot==11){box(v(-95.1,20.9,2),9.06,2.18,1,gold,9);for(float side:{-1.f,1.f}){P p=v(-100.5,24.3,1);rod(p,p+X*(1.9f*side)-Y*1.4,.33,light,6);}}
}
float breadth[9]={.51054,1.15951,1.33985,1.27127,1.38811,1.15062,1.49098,1.56845,.59309};
void chamber(float t,bool inside){
 box(v(0,-.21,0),15,.42,9,gran,4);
 for(int i=0;i<5;i++){for(int j:{-1,1}){float dy=i*1.193+.47;for(int a=0;a<4;a++){
 float l=-5.235+a*2.6175,r=l+2.6175;
 if(i==0&&j<0&&a==3)r-=1.04;
 box(v((l+r)/2,dy,j*3.52),r-l-.008,1.186,1.81,gran*(.82f+rnd(i*9+a+j*35)*.38f),4);}
 box(v(j*6.13,dy,0),1.79,1.186,8.85,gran,4);}}
 float x=-5.236;for(int i=0;i<9;i++){
  float w=breadth[i],offset=inside?0:(11.8f-x)*(1-ease(t*10.2f-i));
  if(!inside&&t*10.2f<i)break;
  box(v(x+w/2+offset,6.53,0),w-.013,1.38,7.76,gran*(.94f+.28f*rnd(i)),8);x+=w;}
 if(!inside){
  for(int i:{-1,1}){box(v(0,2.52,i*9.2),45,5,9.5,sand,1);box(v(i*14,2.52,0),14,5,10,sand,1);
  box(v(13.2,5.429,i*3.1),12.4,.817,.65,wood,6);}
  for(int i=0;i<16;i++)man(v(i*.84-6,5.03,5.9+rnd(i)*2),-Z,i,t*3,true,false);
 }
}
#include "detail.h"
void world(int id,float t){
 initPaths();float b=ease(t),a=t*.74f+b*.26f,tm=t*seconds[id];P sun=norm(v(-.83,.61,.55));
 if(id<=6||(id>=12&&id!=18))plateau(tm,id!=0&&id<15);
 switch(id){
 case 17:{view(rotateY(Z*125,.44+1.7*a)+Y*458,v(0,38,0),43,sun,204,.00085,.38,.46,.64);masonry(82,tm,999,false);tracing(t);break;}
 case 18:{view(v(3.0-2.36*a,2.1-4.7*a,5.9-1.54*a),v(0,1.04-1.16*a,0),41,v(.5,.72,.74),5,0,1,.9,.88,1);shaftPiece(t);break;}
 case 0:case 15:case 16:{float angle=id==0?-.87f+.38f*a:1.14f-.36f*a;if(id==16)angle=.78-.11*a;
  float d=id==0?405-54*a:id==15?310+82*a:392+20*a;
  P cam=rotateY(Z*d,angle)+Y*(id==0?25+42*a:id==15?133-69*a:64-14*a);
  view(cam,v(0,64,0),34,v(-.96,id==0?.19:.33,.42),210,.00097,.58,1.26,id==16?.38:.88);masonry(peak,0,0,false);break;}
 case 1:{P o=v(-111,.3,111);view(o+v(-27-27*a,5+19*a,23+13*a),o+v(19,1.8,0),40,sun,98,.0018);
  masonry(1.49,tm,999,false);for(int i=0;i<11;i++){P p=v(-117+i*21,0,117);rod(p,p+Y*2.3,.084,wood);if(i<10)rod(p+Y*1.71,p+Y*1.71+X*21,.028,flax);}
  for(int i=0;i<12;i++)man(v(-113+rnd(i*7)*32,0,116+rnd(i)*4),i%2?X:-X,i,tm,true,false);
  for(int i=0;i<140;i++){float h=.3+rnd(i+43)*1.65f;P p=v(-132+rnd(i)*14,h*.25f,92+rnd(971+i)*23);rod(p-Y*h*.75f,p+Y*h*.41f,.65+1.57*rnd(i*2),rock*(.85f+.5f*rnd(i*73)),7,.58,3);}break;}
 case 2:{float h=2+31*a;P eye=rotateY(Z*354,-.78f+.69f*a)+Y*(145+50*a);view(eye,v(0,h*.15f-12,0),36,sun,198,.00088);masonry(h,tm);break;}
 case 3:{view(rotateY(Z*293,.03+.92*a)+Y*(73+115*a),v(0,13,0),39,v(-.84,.45,.83),194,.00105);masonry(57,tm);break;}
 case 4:{float x=-54+tm*.56f;Leg l=paths[0];P p=pos(l,x);view(p+v(-6+10*a,3.3+1.6*a,8.7+3*a),p+v(3.5,.12,0),37,v(.75,.65,.9),25,.0008,.9,1.21,.79);masonry(49,tm,999,false);haul(l,x,tm,true);break;}
 case 5:{Leg l=paths[0];P p=pos(l,l.end);view(p+v(10-5*a,8+3*a,5+5*a),p+Y*.57f,34,sun,27,.0017);masonry(42,tm,999,false);
  P f=rotateY(X,Pi*.5f*b),z=cross(f,Y);for(float side:{-.48f,.48f})ob(p+z*side+Y*.15,f*2.34,Y*.17,z*.14,wood,6);
  ob(p+Y*.26,f*1.9,Y*.13,z*1.3,wood);ob(p+Y*.78,f*1.51,Y*.92,z*1.16,white);
  for(int j=0;j<5;j++){float ang=Pi*.5f*b+j*1.17f;P d=rotateY(X,ang);man(p+d*1.69f+Y*.075f,-d,j,tm*.5f,true,false);}
  break;}
 case 6:{view(v(-14+9*a,9+5*a,17),v(1,1.6,0),36,sun,45,.0015);box(v(0,-1,0),67,2,49,lime,2);P f=norm(v(1,.061,0)),n=cross(Z,f);
  for(int i=0;i<16;i++){float x=i*.81f-6,h=.48+x*.061;box(v(x,h/2,0),.815,h,4.2,rock,1,i);}
  for(float z:{-1.f,1.f})ob(v(0,.55,z),f*13,Y*.16,Z*.23,wood,6);
  P p=v(-1.4,.69,0)+f*(a*2.1f);ob(p+n*.16,f*8.8,n*.34,Z*2.44,wood,6);ob(p+n*1.085f,f*8,n*1.5,Z*1.57,gran,8);
  for(int i=-3;i<=3;i+=2){P e=p+f*float(i);for(float z:{-.815f,.815f})rod(e+Z*z,e+Z*z+n*1.87f,.041,flax);rod(e-Z*.81+n*1.87,e+Z*.81+n*1.87,.045,flax);}
  for(int side:{-1,1}){for(int i=0;i<5;i++){P k=p+Z*(side*1.45f)+f*(i*1.5f-3.35f);ob(k+n*(-.29),f*.6,n*.5,Z*.41,wood);rod(k,k+Z*(side*2.3f)+n*(.52f+.33f*cos(tm*2)),.074,wood);man(k+Z*(side*2.48f)-Y*k.y,-Z*float(side),i,tm,true,false);}
   rod(p+f*4+Z*float(side),v(18,1,side*1.5f),.06,flax);}
  for(int j=0;j<28;j++)man(v(8+(j%14)*1.18+t,.02,(j<14?-1:1)*1.3),X,j,tm,true);break;}
 case 7:{view(v(-8+10*a,19+2*a,11),v(.25,4.1,0),41,sun,26,.0007,.88);chamber(t,false);break;}
 case 8:{view(v(-4.6+1.3*a,1.8,-1.25+.9*a),v(3.6,3.71,.3),55,sun,14,0,1,1,1.35,2);u.sky.w=-4.9+11.2*a;chamber(t,true);break;}
 case 9:{view(v(-17+25*a,51,144-30*a),v(0,42,0),44,sun,140,0,1,1,.91,1);section(t,id);break;}
 case 10:{view(v(-28+10*a,42+8*a,76-13*a),v(-12,50,0),42,sun,132,0,1,1,1,1);section(t,id);break;}
 case 11:{view(v(-116+10*a,28,42-12*a),v(-93,20,0),36,sun,70,0,1,1,1,1);section(t,id);break;}
 case 12:{float h=55+76*a;view(rotateY(Z*298,.95+.73*a)+Y*(158+46*a),v(0,48,0),37,sun,200,.00096);masonry(h,tm);break;}
 case 13:{float h=131+14.85*a;view(rotateY(Z*(100-38*a),-.69+1.75*a)+Y*(162-4*a),v(0,h-11,0),39,sun,73,.0016);masonry(h,tm);break;}
 case 14:{float low=peak*(1-b);view(rotateY(Z*(250+98*a),1.1-.78*a)+Y*(184-40*a),v(0,71,0),37,sun,207,.001);masonry(peak,tm,low,false);break;}
 }
}

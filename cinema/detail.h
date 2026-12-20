// A cutaway of the bedding, a single grooved cover and levelling stones.
void shaftPiece(float a){
 float incline=39*Pi/180;P f=v(0,sin(incline),-cos(incline)),up=v(0,cos(incline),sin(incline));
 auto cut=[&](P p,P q0,P r,P tint){P d=X*.44;tri(p+d,q0+d,r+d,X,tint);tri(p-d,q0-d,r-d,-X,tint);
   P center=(p+q0+r)/3.f;
   auto edge=[&](P b,P c){P n=norm(cross(c-b,d));if(simd_dot(n,b-center)<0)n=-n;quad(b+d,c+d,c-d,b-d,n,tint);};edge(p,q0);edge(q0,r);edge(r,p);};
 float h=.69f*(1-ease((a-.08f)*2)),cover=1.07f*(1-ease((a-.24f)*1.88f)),top=1.52f*(1-ease((a-.43f)*1.95f));
 P bot=-up*.19f;P base=bot-f*.83f,high=bot+f*.83f;
 cut(base,high,high-Y*(high.y-base.y),sand);
 ob(-up*.098f+Y*h,X*.88f,up*.18f,f*1.66f,lime*.82f);
 P p=Y*cover;for(float l:{-1.f,1.f})ob(p+X*l*.27f+up*.095f,X*.34f,up*.19f,f*1.66f,white*.89f);
 ob(p+up*.281f,X*.88f,up*.182f,f*1.66f,white*.89f);
 base=up*.375f-f*.83f+Y*top;high=up*.375f+f*.83f+Y*top;
 cut(base,high,base+Y*(high.y-base.y),lime*.87f);

}
void tracing(float t){
 float limit=82*sat(t*1.4f);int route=-1;
 for(auto l:paths){if(l.y==0)route++;if(l.y>limit)continue;float b=min(l.end,l.x+(limit-l.y)/s);
  if(b-l.x<.05)continue;P a=pos(l,l.x,1.55)+Y*.81f,end=pos(l,b,1.55)+Y*.81f;P col=route==3?v(.05,.89,.96):v(1.68,.57,.065);
  rod(a,end,.63,col,7,1,9);if(l.h>limit)rod(end-Y*.33f,end+Y*1.95,1.23,col,8,.51,9);
 }
}

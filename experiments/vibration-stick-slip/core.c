#define _GNU_SOURCE
#include <math.h>
#include <stdlib.h>
#include <string.h>
/* state: x,y,vx,vy,st,sn,ut,un ; genes 13; scen 12: zeta,mu,grade,mass,kc,cap,ramp,v0,alpha_abs,Ka_abs,vx0,phase0 */
typedef struct{double x[13];double s[12];double M,Ms,Ka,Ca,cc,gs,gc,w,At,An,Fcap;double trig[8];} P;
static void desired(const P*p,double t,double*o){
 double ph=p->w*t+p->s[11];
 double u=p->s[6]>0?fmin(1.0,t/p->s[6]):1.0;
 double sc=u*u*(3-2*u); /* smoothstep (C1) start ramp: linear ramp's derivative
   kink spiked capture force; smooth ramp cuts nominal Fa and ramp threshold */
 double dsc=(p->s[6]>0&&t<p->s[6])?6*u*(1-u)/p->s[6]:0.0; /* d(sc)/dt */
 double sn,cs; sincos(ph,&sn,&cs);
 double s2=2*sn*cs, c2=cs*cs-sn*sn;
 double s3=sn*(3-4*sn*sn), c3=cs*(4*cs*cs-3);
 const double*tr=p->trig; /* phase-offset sincos, precomputed by caller */
 double s2t=s2*tr[0]+c2*tr[1], c2t=c2*tr[0]-s2*tr[1];
 double s3t=s3*tr[2]+c3*tr[3], c3t=c3*tr[2]-s3*tr[3];
 double snn=sn*tr[4]+cs*tr[5], cnn=cs*tr[4]-sn*tr[5];
 double s2n=s2*tr[6]+c2*tr[7], c2n=c2*tr[6]-s2*tr[7];
 double wt=p->At*(sn+p->x[4]*s2t+p->x[6]*s3t), wn=p->An*(snn+p->x[8]*s2n);
 o[0]=sc*wt; o[1]=dsc*wt+sc*p->At*p->w*(cs+2*p->x[4]*c2t+3*p->x[6]*c3t);
 o[2]=sc*wn; o[3]=dsc*wn+sc*p->An*p->w*(cnn+2*p->x[8]*c2n);
}
static void forces(const P*p,double t,const double*y,double*F){
 /* F: Fat,Fan,N,Ft,vrel,pen,dst,dvt,dsn,dvn */
 double d[4]; desired(p,t,d);
 double Fat=p->Ka*(d[0]-y[4])+p->Ca*(d[1]-y[6])+p->Ms*p->gs;
 double Fan=p->Ka*(d[2]-y[5])+p->Ca*(d[3]-y[7])+(p->Ms+p->M)*p->gc;
 Fat=fmax(-p->Fcap,fmin(p->Fcap,Fat)); Fan=fmax(-p->Fcap,fmin(p->Fcap,Fan));
 double pen=y[5]-y[1];
 double N=pen>0?fmax(0.0,p->s[4]*pen-p->cc*(y[3]-y[7])):0.0;
 double vrel=y[2]-y[6];
 double Ft=-p->s[1]*N*tanh(vrel/p->s[7]);
 F[0]=Fat;F[1]=Fan;F[2]=N;F[3]=Ft;F[4]=vrel;F[5]=pen;
 F[6]=d[0];F[7]=d[1];F[8]=d[2];F[9]=d[3];
}
static void deriv(const P*p,double t,const double*y,double*dy){
 double F[10]; forces(p,t,y,F);
 dy[0]=y[2];dy[1]=y[3];dy[2]=F[3]-p->gs;dy[3]=F[2]-p->gc;
 dy[4]=y[6];dy[5]=y[7];
 dy[6]=(F[0]-F[3]*p->M)/p->Ms-p->gs;
 dy[7]=(F[1]-F[2]*p->M)/p->Ms-p->gc;
}
/* out per row 14: v,eta,eta_h,Ppot,Pin,Ppos,Pneg,Pfric,Pdamp,contact,Fa_all_kN,resid,Nmin_kN,penmin_um */
void sim_batch(const double*X,const double*S,int n,double T,double dt,double r,double*out){
 #pragma omp parallel for schedule(dynamic,1)
 for(int j=0;j<n;j++){
  P p; memcpy(p.x,X+j*13,sizeof p.x); memcpy(p.s,S+j*12,sizeof p.s);
  p.M=p.s[3]; double th=atan(p.s[2]); p.gs=9.81*sin(th); p.gc=9.81*cos(th);
  double alpha=isnan(p.s[8])?pow(10,p.x[10]):p.s[8]/p.M; p.Ms=alpha*p.M;
  p.Ka=isnan(p.s[9])?pow(10,p.x[11])*p.M*8.9e5:p.s[9]; /* Ka absolute: ka x M x nominal kc; does NOT scale with scenario kc */
  double Q=pow(10,p.x[12]); p.Ca=(1.0/Q)*sqrt(p.Ka*p.Ms);
  p.cc=2*p.s[0]*sqrt(p.s[4]); p.w=2*M_PI*pow(10,p.x[0]);
  p.At=p.x[1];p.An=p.x[2]; sincos(p.x[5],&p.trig[1],&p.trig[0]); sincos(p.x[7],&p.trig[3],&p.trig[2]); sincos(p.x[3],&p.trig[5],&p.trig[4]); sincos(p.x[9],&p.trig[7],&p.trig[6]); p.Fcap=isinf(p.s[5])?1e100:p.s[5]*p.M*9.81;
  double d[4]; desired(&p,0,d);
  double y[8]={0,-p.gc/p.s[4],p.s[10],0,d[0],d[2],d[1],d[3]};
  int steps=(int)(T/dt);
  /* measurement window: whole drive cycles in the second half, so stored
     energy at both endpoints cancels (partial-cycle windows bias eta) */
  double freq=p.w/(2*M_PI), meas_dur=floor((T/2)*freq)/freq;
  int half=steps-(int)lround(meas_dur/dt); double xh=0;
  double pos=0,neg=0,fric=0,damp=0,contact=0,Faall=0,Nmin=1e100,penmin=1e100; int cnt=0,dead=0;
  for(int i=0;i<steps;i++){
   double t=i*dt; double F[10]; forces(&p,t,y,F);
   double fa=hypot(F[0],F[1]); if(fa>Faall)Faall=fa;
   if(i==half)xh=y[0];
   if(i>=half){cnt++;double Pa=F[0]*y[6]+F[1]*y[7];
     pos+=fmax(Pa,0)*dt;neg+=fmin(Pa,0)*dt;
     fric+=fabs(F[3]*F[4])*p.M*dt;
     if(F[5]>0&&F[2]>0)damp+=p.cc*(y[3]-y[7])*(y[3]-y[7])*p.M*dt;
     contact+=(F[5]>0); if(F[2]*p.M<Nmin)Nmin=F[2]*p.M; if(F[5]<penmin)penmin=F[5];}
   double k1[8],k2[8],k3[8],k4[8],yt[8]; /* RK4 */
   deriv(&p,t,y,k1);
   for(int q=0;q<8;q++)yt[q]=y[q]+0.5*dt*k1[q]; deriv(&p,t+0.5*dt,yt,k2);
   for(int q=0;q<8;q++)yt[q]=y[q]+0.5*dt*k2[q]; deriv(&p,t+0.5*dt,yt,k3);
   for(int q=0;q<8;q++)yt[q]=y[q]+dt*k3[q]; deriv(&p,t+dt,yt,k4);
   for(int q=0;q<8;q++)y[q]+=dt/6*(k1[q]+2*k2[q]+2*k3[q]+k4[q]);
   if((i%2000)==1999){
     if(!isfinite(y[0]+y[2]+y[6]+y[4])||fabs(y[2])>20||fabs(y[6])>50){
       dead=1; for(int q=0;q<8;q++)y[q]=isfinite(y[q])?fmax(-10,fmin(10,y[q])):0;}
   }
  }
  double dur=(steps-half)*dt,v=(y[0]-xh)/dur,Ppot=p.M*9.81*sin(th)*v;
  double Ppos=pos/dur,Pneg=neg/dur,Pin=Ppos-r*fabs(Pneg);
  double eta=Pin>0?Ppot/Pin:-9; if(dead){eta=-9;v=-9;}
  double*o=out+j*14;
  o[0]=v;o[1]=eta;o[2]=1/(1+p.s[1]/p.s[2]);o[3]=Ppot;o[4]=Pin;o[5]=Ppos;o[6]=Pneg;
  o[7]=fric/dur;o[8]=damp/dur;o[9]=contact/cnt;o[10]=Faall/1000;
  o[11]=(Ppos+Pneg)-(Ppot+fric/dur+damp/dur);
  o[12]=Nmin/1000; o[13]=penmin*1e6;
 }
}

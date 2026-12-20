float noise(float,float,int,int);
// Eroded desert shelves beyond an idealized work apron. Not a terrain survey.
void hills(){static vector<V> cache;if(!cache.empty()){geo.insert(geo.end(),cache.begin(),cache.end());return;}size_t start=geo.size();
 const int n=208;vector<P> points;
 for(int i=0;i<=n;i++)for(int j=0;j<=n;j++){
 float x=(i-n/2)*14.f,z=(j-n/2)*14.f;
 float d=max(fabs(x),fabs(z));float plate=ease((d-173)/380)*ease((560-x)/280);
 float h=0;for(int f=1;f<=16;f*=2)h+=(noise(1200.f+x*f/260,1200.f+z*f/260,1024,575+f)-.45f)*108.f/f;
 float floor=13+max(0.f,h)*.73f+min(h,0.f)*.28f;float rounded=floor+1.34f*sinf(floor*.6);
 points.push_back(v(x,plate*(rounded+ease((d-490)/380)*29)-.34,z));}
 for(int i=0;i<n;i++)for(int j=0;j<n;j++){int idx=i*(n+1)+j;P a=points[idx],b=points[idx+1],c=points[idx+n+2],d=points[idx+n+1];
 if(max(max(a.y,b.y),max(c.y,d.y))<-.14f)continue;
 P tint=sand*(.93f+.08f*sin(a.y*.48f));tri(a,b,c,norm(cross(b-a,c-a)),tint,3);tri(c,d,a,norm(cross(d-c,a-c)),tint,3);}
 cache.assign(geo.begin()+start,geo.end());}
void oval(P p,P w,P h,P dep,P tint){
 const int nc=11,nr=7;P a[nr+1][nc+1],b[nr+1][nc+1];
 for(int i=0;i<=nr;i++)for(int j=0;j<=nc;j++){
 float beta=Pi*i/nr-Pi*.5,angle=Pi*2*j/nc;
 float e=cosf(beta)*cosf(angle),f=sinf(beta),g=cosf(beta)*sinf(angle);
 a[i][j]=p+w*e+h*f+dep*g;b[i][j]=norm(w*(e/simd_length_squared(w))+h*(f/simd_length_squared(h))+dep*(g/simd_length_squared(dep)));}
 for(int i=0;i<nr;i++)for(int j=0;j<nc;j++)for(int t:{0,1,2,0,2,3}){int x=i+(t>1),y=j+(t==1||t==2);geo.push_back({q(a[x][y]),q(b[x][y]),q(tint)});}
}

"""Original stereo underscore for The Roads Within the Stone. No samples."""
import numpy as n, wave
r=48000; length=140; ns=r*length
a=n.zeros((ns,2),n.float32);g=n.random.default_rng(125)
pi=n.pi;w=2*pi
f=lambda m:440*2**((m-69)/12)
def tt(seconds):return n.arange(round(seconds*r),dtype='float64')/r
def add(x,start,pan=0,level=1):
 i=round(start*r);size=min(len(x),ns-i)
 if size>0:
  a[i:i+size,0]+=x[:size]*level*n.sqrt(1-pan);a[i:i+size,1]+=x[:size]*level*n.sqrt(1+pan)
def noise(t,low,high):
 size=len(t);freq=n.fft.rfftfreq(size,1/r);out=n.fft.irfft((g.normal(size=len(freq))+1j*g.normal(size=len(freq)))*n.exp(-((freq-(low+high)/2)/(.5*(high-low)))**2),n=size);return out/out.std()
def shape(t,atk,rel):return n.minimum(1,t/atk)*n.minimum(1,(t[-1]-t)/rel)
def bow(start,m,duration,level):
 t=tt(duration);hz=f(m)
 for j in range(4):
  z=g.random()*6.28;vib=4.2+g.random()*1.2;u=w*(hz*(.998+g.random()*.004)*t+.0019*hz/vib*n.sin(w*t*vib+z)+.0016*hz*n.sin(w*t*.27+z))+z
  y=sum(n.sin(k*u+.1*k)*amp for k,amp in enumerate([0,1,.45,.23,.13,.13,.06,.05]) if k)
  env=n.sin(pi*t/duration)**.97*(.84+.16*n.sin(w*t*.33+z));add(y*env,start,(j-1.5)*.47,level*.38)
def pluck(start,m,level=1,pan=.2):
 t=tt(3.6);hz=f(m);p=w*(hz*t+.004*n.sin(20*t));q=sum(n.sin(p*k*(1+.000053*k*k))*n.exp(-t*(1.8+k*.67))/k**.87 for k in range(1,10));q+=noise(t,400,3100)*.15*n.exp(-60*t)
 add(q*shape(t,.005,.5),start,pan,level*.126)
def reed(start,m,duration,amp=1):
 t=tt(duration);hz=f(m);p=w*hz*(t+.00064*n.sin(29*t)*n.minimum(t,1)+.0016*n.exp(-11*t));sound=n.sin(p)+.195*n.sin(2*p)+.12*n.sin(3*p)+.04*noise(t,510,2100)
 add(sound*shape(t,.27,.51)*(.88+.12*n.sin(7*t)),start,-.24,.079*amp)
def drum(start,amp,bass=True):
 t=tt(2);hz=52 if bass else 132;u=w*(t*hz+.23*hz*(1-n.exp(-t*17))/17);y=n.sin(u)*n.exp(-5*t)+.34*n.sin(u*1.48)*n.exp(-10*t)+.22*noise(t,75,680)*n.exp(-26*t)+.045*noise(t,600,3800)*n.exp(-56*t)
 add(y*shape(t,.004,.6),start,g.uniform(-.24,.24),amp*.23)
def wind(start,duration,level,lo=80,hi=450):
 t=tt(duration)
 for pan in [-.79,.79]:add(noise(t,lo,hi)*n.sin(pi*t/duration)**2*(.8+.2*n.sin(1.7*t)),start,pan,level)
for s in range(0,140,7):wind(s,14,.017);wind(s,14,.0046,550,2800)
for s in [0,6,13,20,28,36,44,51,59,66,74,82,90,97,105,112,119,126,133]:
 if s>2:wind(s-2.5,4.8,.035,45,515)
 if s not in [6,66,74,82,90,97,133]:drum(s+.07,1.4)
# Sustained, interlocking strings. Separate, quiet middle register for the survey.
chords=[(0,8,[38,45,50,62]),(5,11,[38,45,53,57]),(12,10,[34,41,50,53]),(19,11,[36,43,50,55]),(26,12,[38,45,50,53,57]),(34,12,[31,38,46,53,58]),(42,11,[34,41,48,50,57]),(49,11,[33,40,45,52]),(57,11,[38,45,50,53,57]),(64,12,[38,45,57,64]),(72,13,[34,41,53,60]),(80,12,[31,38,50,57]),(88,12,[33,40,46,52]),(95,13,[33,40,45,52,55]),(103,12,[38,45,50,53,60]),(110,11,[34,41,50,53,57]),(117,12,[36,43,48,55,62]),(124,12,[38,45,50,53,57,65]),(131,9,[38,45,50,62])]
for s,d,notes in chords:
 for j,m in enumerate(notes):bow(s+.12*j,m,d,.084*(.70**(j*.48))*(.61 if 64<=s<103 else 1))
for s,count in [(6,9),(13,30),(36,31),(105,34)]:
 for i in range(count):
  z=s+i*.72
  if i%4 in [0,3]:drum(z,.81 if i%4==0 else .38)
  if i%4 in [1,2]:drum(z+(.36 if i%4==2 else 0),.46,False)
  m=[50,57,62,65,64,57,55,53,50,57,60,62,57,53,52,48][i%16];pluck(z,m,.69 if i%2 else .97,.38*n.sin(i*2.3))
  if i%8 in [3,6]:pluck(z+.35,m+7,.4,-.5)
for z,m,d in [(2,62,3.7),(6.2,65,2),(8,64,1.6),(9.3,62,3),(20,69,3),(22.7,70,1.2),(23.8,69,1.9),(25.5,65,2),(28,67,3),(30.8,65,1.8),(32.4,62,3.8),(44,58,2.4),(46,60,2.3),(48,57,3),(60,65,2.7),(62.6,64,3),(74,69,5),(83,67,4),(89,64,6),(98,61,4),(104,62,4.8),(108.4,65,2.2),(110.5,67,2),(112.5,69,4.2),(116.5,70,2.5),(119,72,3),(121.8,69,3.6),(125.8,65,3),(128.6,64,1.5),(130,62,6.4)]:reed(z,m,d,.72 if 65<z<104 else 1.12)
for i in range(16):
 t=tt(4);z=66+i*2.38;hz=f([74,81,77,76,72,69][i%6]);sound=(n.sin(w*hz*t)+.22*n.sin(2.006*w*hz*t))*n.exp(-1.7*t)*shape(t,.018,1);add(sound,z,g.uniform(-.8,.8),.044)
# Timber taps, sand drag and the low settling of beams.
for j in range(9):drum(59+.68*(j+1),.38,False)
for z in [36,44,51,59]:wind(z,6.9,.019,150,900)
for i in range(24):drum(36+i*.33,.16,False)
for z in (66,74,82,90,97,105):wind(z-.8,2.1,.008,1200,3400)
for i in range(9):pluck(127+i*1.03,[50,57,62,65,69,65,62,57,50][i],.98-.065*i,-.26)
# Decorrelated early reflections and tail.
orig=a.copy()
for j in range(40):
 lag=int((.05+.041*j+g.random()*.014)*r);a[lag:]+=orig[:-lag,::(-1 if j%2 else 1)]*(.079*n.exp(-j/18))
a[:r*2]*=n.linspace(0,1,r*2)[:,None];a[-r*5:]*=n.linspace(1,0,r*5)[:,None]**1.45
a=n.tanh(a*1.72);a*=.86/n.max(n.abs(a));print('peak',abs(a).max(),'RMS',n.sqrt(n.mean(a*a)))
with wave.open('../.local/cinema/score.wav','wb') as out:out.setparams((2,2,r,0,'NONE',''));out.writeframes((a*32767).astype('<i2').tobytes())

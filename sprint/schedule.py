"""Whole-build resource-constrained flow screen. No historical duration fit."""
from pathlib import Path
import re, math, statistics, csv, json
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'sprint'; SOURCE=ROOT/'.local/sprint/review'
N=2300000; H=146.6; W=230.3; G=9.81; M=2500
CASES={ # workers, productive share of 3000 h, direct share, quarry/shape h, set h, loaded speed, effective effort W, temporary h/m³ (build + dismantle), heads multiplier
 'fast':(30000,.85,.85,55,15,.40,80,3,.75),
 'base':(20000,.75,.80,120,25,.30,60,6,1),
 'slow':(12000,.60,.70,210,40,.20,40,12,1.5)}
# Ideal pyramid: exactly 7/8 of placements below half height.
def bands(count=200):
 for i in range(count):
  a,b=1-i/count,1-(i+1)/count
  yield N*(a**3-b**3),H*(1-.75*(a**4-b**4)/(a**3-b**3)),W*(a+b)/2
BANDS=list(bands())
def estimate(params,cap,scenario='base',details=False,policy='scaled',observed=False):
 lanes,minutes,ratio,mu,volume,stages,handling=params
 workers,avail,direct,quarry,setting,speed,power,temp,hm=CASES[scenario]
 annual=3000*avail;pool=workers*direct;T=volume*temp/(annual*pool);run=T;lab=T;choke=0;half=0
 # Level supply floor: 500 m, mu=.20, 25 pullers at 200 N, return at 1 m/s.
 level=math.ceil(M*G*.20/200)*500*(1/speed+1)/3600
 # Separate bounds for a simple constant-grade haul. Other mechanisms require independent validation.
 sin=1/ratio;cos=math.sqrt(max(0,1-sin**2));force=M*G*(sin+mu*cos)
 gang=math.ceil(force/200);effective=min(lanes,cap)
 for i,(blocks,h,width) in enumerate(BANDS):
  # Active edge length and approach throughput diminish toward apex. At least one final setting station.
  live=max(1,math.floor(effective*width/W+.5))
  if policy=='constant':live=effective
  if policy=='phased':live=min(effective,8 if h<H*.5 else 4 if h<H*.75 else 2 if h<H*.9375 else 1)
  if policy=='roundDown':live=max(1,math.floor(effective*width/W))
  lanelimit=live*60/(minutes*hm)
  # Upward potential + friction work per lift; return gang walks unloaded.
  path=ratio*h
  ascent=max(force*path/(power*3600),gang*path/(speed*3600))+gang*path/3600
  if observed: # stress only: linearly scale one 73.3 m trip; do not apply to the agent panel
   ascent=48*(6640.783333*h/H*2 + (724.909+48.425)*h/H*2)/3600
  wh=quarry+setting+level+ascent+math.ceil(h*stages/100)*handling
  labor=blocks*wh/(pool*annual);flow=blocks/(lanelimit*annual)
  lab+=labor;run+=max(flow,labor);choke+=flow;half+=max(flow,labor) if i<100 else 0
 return dict(years=run,works=T,labor=lab,traffic=choke,lower=half,upper=run-T-half,gang=gang,grade=(sin/cos if cos else None)) if details else run

def parse(text):
 line=next((l for l in text.splitlines() if l.count('|')>=7),'');parts=[t.strip(' *|`\t') for t in line.strip('| ').split('|')]
 if len(parts)!=8:return None
 vals=[]
 for t in parts[1:]:
  ns=re.findall(r'-?\d+(?:\.\d+)?',t.replace(',',''))
  if len(ns)!=1:return None
  vals.append(float(ns[0]))
 if not all(lo<=v<=hi for v,(lo,hi) in zip(vals,[(1,64),(1,60),(1,30),(.02,.5),(0,5000000),(1,1000),(.1,50)])):return None
 if vals[0]%1:return None
 return parts[0],vals

def main():
 rows=[];raw=[];bundled=[] if SOURCE.is_dir() else json.loads((OUT/'panel.json').read_text())
 for i in range(1,51):
  r=(json.loads((SOURCE/f'{i:02}.json').read_text()) if SOURCE.is_dir() else bundled[i-1]);assert r['id']==i;raw.append(r)
  data=parse(r['revisionText']);which='revision'
  if not data and 'text' in r:data=parse(r['text']);which='draft only'
  row={'id':i,'brief':r['brief'],'source':which if data else 'invalid'}
  if data:
   title,p=data;d=estimate(p,8,details=True)
   row.update(title=title,**dict(zip(['lanes','minutes','path_ratio','mu','works_m3','stages','handling'],p)),gang=d['gang'],direct_geometry='check' if d['grade'] is not None and d['grade']<=.20 and d['gang']<=60 else 'outside',**{f'cap_{cap}':round(estimate(p,cap),2) for cap in [4,8,16,64]},**{name:round(estimate(p,8,name),2) for name in ['fast','slow']})
  rows.append(row)
 # Do not overwrite the public numeric input file with private model drafts.
 with (OUT/'screen.csv').open('w') as out:
  w=csv.DictWriter(out,lineterminator='\n',fieldnames=list(dict.fromkeys(k for r in rows for k in r)));w.writeheader();w.writerows(rows)
 print('Valid',sum('title'in r for r in rows),'64-lane',sum(r.get('lanes')==64 for r in rows),'direct filter',sum(r.get('direct_geometry')=='check' for r in rows))
 for col in ('cap_4','cap_8','cap_16','cap_64','fast','slow'):
  v=[r[col] for r in rows if col in r];print(col,min(v),statistics.median(v),max(v),[sum(t<=n for t in v) for n in [5,20,100]])
 for r in rows:
  if r.get('direct_geometry')=='check' or r['source']!='revision':print(r['id'],r['source'],r.get('title'),r.get('cap_8'))
if __name__=='__main__':main()

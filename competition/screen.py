"""KCB-001 force, work and path checks. Reads numbers only; never executes proposals."""
import json,math
from pathlib import Path
K=json.loads(Path(__file__).with_name('KCB-001.json').read_text())
WEIGHT=K['mass_kg_including_carrier']*K['g']
EFFORT=K['sustained_N_per_puller']; LIMIT=K['max_simultaneous_pullers']

def number(v):
    if type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<=10000:raise ValueError('Invalid numerical input')
    return v

def screen(stages,mu=.2,assist=True,level=False):
    if not isinstance(stages,list) or not 1<=len(stages)<=8 or not 0<=number(mu)<=1:raise ValueError('Invalid experiment')
    issues=[]; events=[]; x=z=0; work=0; peak=0; direct=0; assumptions=[]
    for i,raw in enumerate(stages,1):
        dx,dz,m,e=[number(raw[k]) for k in ('run_m','rise_m','M','eta')];kind=raw['kind']
        if not (1<=m<=100 and 0.001<=e<=1 and (dx or dz) and kind in ('lift','slide')):raise ValueError('Invalid stage')
        if kind=='lift' and dx>0:issues.append(f'Stage {i}: lift includes horizontal run; separate the moves.');
        if kind=='slide' and (not dx or dz>dx*K['max_grade_for_slide']+1e-9):issues.append(f'Stage {i}: slide grade exceeds 20%.')
        if m!=1 or e!=1:assumptions.append(i)
        if not assist:m=e=1
        # Keep provisional diagnostics for a malformed lift; never pass it. Horizontal work is unpriced there.
        length=dz if kind=='lift' else math.hypot(dx,dz)
        if not length:raise ValueError('No lifting distance')
        W=WEIGHT*(dz+(mu*dx if kind=='slide' else 0));P=W/(length*m*e); n=math.ceil(P/EFFORT-1e-10)
        if n>LIMIT:issues.append(f'Stage {i}: {n} simultaneous pullers exceed {LIMIT}.')
        events.append(dict(id=i,name=raw['name'],kind=kind,x0=x,z0=z,x1=x+dx,z1=z+dz,path_m=length,pull_N=P,crew=n,input_J=W/e,ideal_input_travel_m=length*m))
        peak=max(n,peak);direct=max(direct,math.ceil(W/length/EFFORT-1e-10));work+=W/e;x+=dx;z+=dz
    if level:
        if z!=0 or x!=500:issues.append('Not the level control.')
    else:
        if abs(z-10)>1e-6:issues.append('Total rise differs from 10 m.')
        if x>K['max_horizontal_path_m']+1e-6:issues.append('Horizontal travel exceeds 250 m.')
    return dict(status='fails' if issues else 'conditional' if assumptions and assist else 'in range',issues=issues,peak=peak,run=x,rise=z,work_J=work,direct=direct,assisted=assumptions,events=events)

def baseline(mu=.2):
    return screen([dict(kind='slide',run_m=500,rise_m=0,M=1,eta=1,name='Prepared level control')],mu,False,True)

def verify(stages,r,mu,assist):
    for s,ev in zip(stages,r['events'],strict=True):
        x,z=s['run_m'],s['rise_m'];a=math.atan2(z,x) if s['kind']=='slide' else math.pi/2
        F=WEIGHT*(math.sin(a)+mu*math.cos(a));M,E=(s['M'],s['eta']) if assist else (1,1)
        assert math.isclose(F,ev['pull_N']*M*E,abs_tol=1e-6)
        assert math.isclose(ev['pull_N']*ev['ideal_input_travel_m'],ev['input_J'],abs_tol=1e-5)
        assert ev['crew']*EFFORT>=ev['pull_N']-1e-6
    return True

def grid(stages):
    results=[]
    for mu in (.1,.2,.3):
        for a in (False,True):
            r=screen(stages,mu,a);verify(stages,r,mu,a);results.append(dict(mu=mu,assist=a,**r))
    return results

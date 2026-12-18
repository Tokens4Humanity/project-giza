import json, math
from pathlib import Path
from datetime import datetime, timezone
BASE=dict(height_m=146.6,side_m=230.3,mass_kg=5.9e9,g=9.81,years=20,days=300,hours=10)
def solve(height_m,side_m,mass_kg,g,years,days,hours):
    energy=mass_kg*g*height_m/4
    return dict(volume_m3=side_m**2*height_m/3,energy_TJ=energy/1e12,power_kW=energy/(years*days*hours*3600)/1000)
def check(p):
    n=10000
    h=p['height_m']; b=p['side_m']; dz=h/n
    z=[(i+.5)*dz for i in range(n)]
    v=[(b-b*x/h)**2*dz for x in z]
    volume=math.fsum(v)
    energy=math.fsum(x*y for x,y in zip(z,v))*p['mass_kg']/volume*p['g']/1e12
    r=solve(**p)
    err=max(abs(energy/r['energy_TJ']-1),abs(volume/r['volume_m3']-1))
    if err>1e-7: raise ValueError(err)
    return err
if __name__=='__main__':
    cases=[BASE]+[BASE|{k:x} for k,values in [('mass_kg',[5.7e9,6e9]),('years',[25,30]),('height_m',[145,148])] for x in values]
    runs=[dict(inputs=p,**solve(**p),relative_error=check(p)) for p in cases]
    data=dict(timestamp=datetime.now(timezone.utc).isoformat(),runs=runs,evidence=len(json.loads(Path('research/evidence.json').read_text())),hypotheses=len(json.loads(Path('research/hypotheses.json').read_text())))
    Path('web/run.json').write_text(json.dumps(data,indent=2)+'\n')
    print(len(runs),runs[0])

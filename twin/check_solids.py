"""Offline check of nominal component mesh closure, volume and passage profile; requires Node, trimesh and numpy."""
from pathlib import Path
import subprocess,json,numpy as np,trimesh
script="""import {walls,stones,passage} from './chamber.js';import {rig} from './analysis.js';import {roofed as horizontal} from './routes.js';console.log(JSON.stringify({parts:[...walls,...stones(rig),passage],horizontal}));"""
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',script],cwd=Path(__file__).parent))
faces=[[0,1,2],[0,2,3],[4,6,5],[4,7,6]]+[[i,j,k] for i in range(4) for j,k in [(i+4,(i+1)%4+4),((i+1)%4+4,(i+1)%4)]]
def check(points,expected):
 mesh=trimesh.Trimesh(vertices=points,faces=faces)
 if mesh.volume<0:mesh.invert()
 assert mesh.is_volume and mesh.is_watertight and np.isclose(mesh.volume,expected),(mesh.volume,expected)
for p in data['parts']:
 a=np.array(p['poly']);area=abs(sum(x*v-y*u for (x,y),(u,v) in zip(a,np.roll(a,-1,axis=0))))/2
 check([[x,y,p[k]] for k in ['z0','z1'] for x,y in a],area*(p['z1']-p['z0']))
segments=0
for (a,b,c),(d,e,f) in zip(data['horizontal'],data['horizontal'][1:]):
 if a==d:continue
 check([[x,y,z] for y in [6.7898,7.7898] for x,z in [(a,b),(d,e),(d,f),(a,c)]],(d-a)*(c-b+f-e)/2);segments+=1
print(len(data['parts']),'nominal chamber components and doorway,',segments,'passage segments: each closed with expected volume, not a union check')

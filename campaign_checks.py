"""CAM-001. Geometry checks and sensitivity, not historical measurements of mass."""
from math import isclose
from bedrock import B,H,below

def interior(z,inset):
    # Horizontal inset at each elevation. Square slice area is quadratic;
    # Simpson's three-point rule integrates it exactly.
    area=lambda h:max(0,B*(1-h/H)-2*inset)**2
    return z*(area(0)+4*area(z/2)+area(z))/6

def clearance(z,target):
    lo,hi=0,B*(1-z/H)/2
    assert interior(z,lo)>=target>=interior(z,hi)
    for _ in range(60):
        mid=(lo+hi)/2
        if interior(z,mid)>target:lo=mid
        else:hi=mid
    return (lo+hi)/2

# Petrie VII §53, exposed widths in inches; end extensions unknown, not zero.
north=[22.4,45.5,52.5,49.1,53.9,44.8,58.1,62.7,23.3]
south=[17.8,45.8,53.0,51.0,55.4,45.8,59.3,60.8,23.4]
if __name__=='__main__':
    assert isclose(B*B*12.5,662976.125)
    assert isclose((668.2+1181)*0.0254,46.96968)
    for row,total in [(north,412.3),(south,412.3)]:
        assert isclose(sum(row),total);print('Exposed width sum:',sum(row),'in',sum(row)*.0254,'m')
    assert isclose(below(12.5),interior(12.5,0))
    d=clearance(12.5,600000)
    assert isclose(interior(12.5,d),600000)
    print('Horizontal inset threshold:',d,'m. At 1 m:',interior(12.5,1),'m³')
    for label,inch in [('entrance',668.2),('Queen NE',834.4),('King floor',1692.8),('King roof range start',1921.6),('King roof range end',1923.7),('end of entrance passage',-1181)]:print(label,inch*.0254)
    for i,(n,s) in enumerate(zip(north[1:-1],south[1:-1]),2):
        w=.0254*(n+s)/2
        print('Beam',i,'mean width m',round(w,5),'assumed length m → thickness m for 60 t at assumed 2.70 t/m³:',[(L,round(60/(2.70*w*L),3)) for L in [7,8,9]])

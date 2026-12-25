import numpy as np
from model import *

D = {d.name: d for d in detectors()}
for n, d in D.items(): print(f"{n:15s} model/recorded tracks {1/d.eff:5.2f}")

print("\nFlux in the emulsions, /cm2/day/sr, published curve read by eye")
pub = {("NE1", 0.0): [(-0.05, 3.5), (0.55, 4.5)], ("NE1", 0.25): [(0.0, 4.65), (0.55, 4.2)], ("NE1", 0.5): [(0.0, 5.7), (0.55, 4.8)],
       ("NE1", 0.75): [(0.0, 6.3), (0.55, 5.4)], ("NE2", 0.0): [(-0.4, 5.6), (0.1, 3.5)], ("NE2", 0.25): [(-0.4, 5.3), (0.1, 5.0)],
       ("NE2", 0.5): [(-0.4, 5.9), (0.1, 6.2)], ("NE2", 0.75): [(-0.4, 6.4), (0.1, 6.9)]}
for (n, y0), pts in pub.items():
    d = D[n]; row = (d.t >= y0) & (d.t < y0 + 0.25)
    f = (d.n0 / d.omega / 4500 / d.days)[row].mean(0)
    for tx, val in pts:
        print(n, y0, tx, f"model {np.interp(-tx, d.t, f):.2f}  published {val}")

print("\nGrand Gallery relative excess, peak per slice (published simulation)")
v, dv = box((6.2, 8.4), (1.5, 43.3), (21, 52)); v = v[gallery(v[:, 0], v[:, 1], v[:, 2])]
for n, pk in (("NE1", (0.42 / 3.3, 0.6 / 4.5, 0.82 / 5.4, 0.95 / 6.0)), ("NE2", (0.6 / 4.3, 0.75 / 5.0, 1.0 / 6.1, 1.1 / 6.8))):
    d = D[n]; rel = d.signal(v, dv)
    for k, p in enumerate(pk):
        row = (d.t >= 0.25 * k) & (d.t < 0.25 * (k + 1))
        print(n, 0.25 * k, f"model {100 * (rel * d.n0)[row].sum(0).__truediv__(d.n0[row].sum(0)).max():.1f}%  published {100 * p:.1f}%")

print("\nBig Void as a second gallery-sized void, 30 m, level, centred 66 m up")
bv, bdv = box((6.5, 8.1), (3, 33), (62, 70.5))
for n in ("NE1", "NE2", "H1", "H2", "Alhazen 2017", "Brahic 2017"):
    d = D[n]; rel = d.signal(bv, bdv); row = rel.max(1) > 0.3 * rel.max()
    pk = ((rel * d.n0)[row].sum(0) / d.n0[row].sum(0)).max()
    print(f"{n:14s} peak {100 * pk:4.1f}%  counts {(rel * d.n0).sum():7.0f}  statistical {d.score(rel, 0):5.1f}  with 2% {d.score(rel):5.1f}")
print("published: NE1 13.7 and NE2 12.7 sigma; H1 5.2-8.9%, H2 8.9-11%; telescopes 141+-28 and 167+-45 counts")
for n in ("Alhazen 2017", "Brahic 2017"):
    d = D[n]; rel = d.signal(v, dv); print(n, f"Grand Gallery counts {(rel * d.n0).sum():.0f}, published 142+-25 / 163+-27 in one slice; statistical {d.score(rel, 0):.1f}")

print("\nKnown room C2, 9 m2 x 2.5 m, 83 m up, 6 m from the north-east edge")
h = R * (1 - 83 / H); c = h - 6 / np.sqrt(2)
r, rdv = box((c - 3, c), (c - 3, c), (83, 85.5))
for n in ("East pair 2016", "Alhazen 2016"):
    d = D[n]; rel = d.signal(r, rdv); print(f"{n:15s} peak {100 * rel.max():.1f}%  statistical {d.score(rel, 0):.1f}  with 2% {d.score(rel):.1f}  published 6.3 sigma")
d = D["East pair 2016"]
for name, p, seen in (("summit", (0, 0, TOP), (-12, 17)), ("C1", (30, 30, 105), (-6.5, 12.6)), ("C2", (47, 47, 83), (-0.5, 9)), ("N3", (73, 73, 52.5), (16, 2.5))):
    q = d.f @ (np.array(p) - d.pos); print(name, "model image", (60 * q[:2] / q[2]).round(1), "published", seen)

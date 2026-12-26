import json, itertools, os
import numpy as np
from multiprocessing import Pool
import survey as S
from ramp import spiral
from model import *
from data import *
from step1 import highpass, weight
from scatter import mixture

ROT = (15, 30, 45, 60, 75)
D = [d for d in detectors() if d.name in DIV]
FAR = mixture(80, 70, 0.85)
for d in D:
    d.blur = FAR
    d.signal(np.array([[0, 0, 60.0]]), 1.0)


def rooms(d):
    v, dv = box((6.2, 8.4), (1.5, 43.3), (21, 52)); v = v[gallery(v[:, 0], v[:, 1], v[:, 2])]
    k, dk = box((-2.8, 7.8), (-13.7, -8.3), (43, 63.5))
    b, db = box((5.5, 9.1), (0, 36), (60, 74))
    t = d.t; U, V = np.meshgrid(t, t)
    m = np.zeros_like(d.n0, bool)
    for p, q, cut in ((v, dv, .01), (k, dk, .01), (b, db, .01)): m |= d.signal(p, q) > cut
    return m | (abs(U) < 0.03) | (abs(V) < 0.03)


DATA = {d.name: binned(d.name, 2, d.t) for d in D}
LIMIT = {"H1": 9, "H2": 9} if os.environ.get("KEEP_RIM") else {"H1": 0.65, "H2": 0.9}


def view(d):
    U, V = np.meshgrid(d.t, d.t)
    return np.maximum(abs(U), abs(V)) < LIMIT[d.name]


W = {d.name: np.where(rooms(d) | ~view(d), 0, weight(d)) for d in D}
HP = {d.name: highpass(DATA[d.name], W[d.name]) for d in D}


def templates(key):
    size, depth, z0, start, sense = key
    wh = S.SIZES[size]; pts = [S.stretch(f, u, z, depth, wh) for f, u, z in spiral(start, sense, wh, depth, z0, 0.07)]
    dv = pts[0][1]; p = np.concatenate([q[0] for q in pts]); out = []
    for ang in (0,) + ROT:
        c, s = np.cos(np.radians(ang)), np.sin(np.radians(ang))
        q = p @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
        for d in D:
            b = highpass(d.signal(q, dv), W[d.name]); w = W[d.name]
            i = (w * b * b).sum(); out.append((float((w * HP[d.name] * b).sum() / i), float(i)))
    return key, out


if __name__ == "__main__":
    keys = list(itertools.product(S.SIZES, S.DEPTHS, (5.0, 15.0, 25.0, 35.0, 45.0), range(4), (1, -1)))
    with Pool(6) as p: res = p.map(templates, keys, 4)
    json.dump([(list(k), o) for k, o in res], open("step2.json", "w"))
    A = np.array([[x[0] for x in o] for _, o in res]).reshape(len(res), len(ROT) + 1, len(D))
    I = np.array([[x[1] for x in o] for _, o in res]).reshape(A.shape)
    print("bins used", {n: int((w > 0).sum()) for n, w in W.items()})
    for size in S.SIZES:
        for depth in S.DEPTHS:
            m = np.array([k[0] == size and k[1] == depth for k, _ in res])
            ctl = A[m][:, 1:]; sd = np.sqrt((ctl**2).mean((0, 1))); mean = ctl.mean((0, 1)); real = A[m][:, 0]
            wt = 1 / sd**2; comb = (real * wt).sum(1) / wt.sum()
            cc = (ctl * wt).sum(-1) / wt.sum(); csd = np.sqrt((cc**2).mean())
            ul = comb + 2 * csd
            print(f"{size:12s} depth {depth:2d} | counting error {(I[m][:,0]**-.5).mean(0).round(2)} control error {sd.round(2)} control mean {mean.round(2)} | H1 A {real[:,0].min():.2f}..{real[:,0].max():.2f}  H2 A {real[:,1].min():.2f}..{real[:,1].max():.2f} | combined A {comb.min():.2f}..{comb.max():.2f} err {csd:.2f} | upper limit {ul.min():.2f}..{ul.max():.2f} | excluded {(ul < 0.5).sum()}/{m.sum()} | max sig {(comb/csd).max():.1f}")

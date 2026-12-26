"""Exploratory, defined after step 2: fine scan of spirals, and of single straight runs along one face."""
import itertools, json, sys
import numpy as np
from multiprocessing import Pool
import survey as S
import step2 as T
from ramp import spiral
from model import *
from data import *
from step1 import highpass
from stress import points, fit

D, W, HP = T.D, T.W, T.HP
HD = {d.name: d for d in D}


def one(p, dv):
    r = []
    for d in D:
        b = highpass(d.signal(p, dv), W[d.name]); w = W[d.name]; i = float((w * b * b).sum())
        r += [float((w * HP[d.name] * b).sum()), i]
    return r


def spin(p, ang):
    c, s = np.cos(np.radians(ang)), np.sin(np.radians(ang)); return p @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])


def do_spiral(a):
    depth, grade, start, sense, z0, ang = a
    p, dv, _ = points(depth, z0, start, sense, grade, S.SIZES["2.0 x 2.5 m"], ang)
    p = p[p[:, 2] > 50]
    return [*a, *one(p, dv)]


def do_run(a):
    face, z, slope, depth, size, ang = a
    w, h = S.SIZES[size]; half = R * (1 - (z + h) / H) - depth
    if half < 12: return None
    p = []
    for u in np.arange(-half + 5, half - 4.9, 10):
        zz = z + slope * u; out = R * (1 - (zz + h) / H) - depth
        q, dv = box((u - 5, u + 5), (out - w, out), (zz, zz + h), 0.5); p.append(S.turn(q, face))
    p = np.concatenate(p)
    return [*a, *one(spin(p, ang) if ang else p, dv)]


def do_end(a):
    top, start, sense, z0, ang = a
    p, dv, _ = points(10, z0, start, sense, 0.07, S.SIZES["2.0 x 2.5 m"], ang, top)
    p = p[p[:, 2] > 50]
    return [*a, *one(p, dv)] if len(p) else None


def do_part(a):
    face, z, u, depth, ang = a
    wh = S.SIZES["2.0 x 2.5 m"]
    if abs(u) + 20 > R * (1 - (z + wh[1]) / H) - depth + 3: return None
    q = [S.stretch(face, u + o, z, depth, wh) for o in (-10, 10)]; p = np.concatenate([x[0] for x in q])
    return [*a, *one(spin(p, ang) if ang else p, q[0][1])]


if __name__ == "__main__":
    sp = list(itertools.product(range(3, 20, 2), np.arange(0.04, 0.1001, 0.0025).round(4).tolist(), range(4), (1, -1), range(0, 16, 2), (0, 40)))
    sp = [(*q[:4], 30.0 + q[4], q[5]) for q in sp]
    rn = [(f, float(z), round(float(g), 3), d, s, a) for f in "NESW" for z in np.arange(56, 122, 1.5) for g in np.arange(-0.1, 0.101, 0.02) for d in range(3, 20, 2) for s in S.SIZES for a in (0, 30, 60)]
    with Pool(8) as p:
        json.dump([r for r in p.imap_unordered(do_run, rn, 50) if r], open("runs.json", "w")); print("runs", len(rn), flush=True)
        en = list(itertools.product((70, 75, 80, 85, 90, 95, 100, 125), range(4), (1, -1), np.arange(5.0, 65, 2).tolist(), (0, 40)))
        json.dump([r for r in p.map(do_end, en, 20) if r], open("ends.json", "w"))
        pt = list(itertools.product("NESW", np.arange(60, 115, 3.0).tolist(), np.arange(-60, 61, 10.0).tolist(), (5, 10, 15), (0, 30, 60)))
        json.dump([r for r in p.map(do_part, pt, 20) if r], open("parts.json", "w"))
        json.dump(p.map(do_spiral, sp, 20), open("spirals.json", "w")); print("spirals", len(sp), flush=True)

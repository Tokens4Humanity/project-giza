"""Where in a shell behind the faces could an open tunnel still hide?"""
import json, sys
import numpy as np
from multiprocessing import Pool
from model import *

SIZES = {"2.0 x 2.5 m": (2.0, 2.5), "3 x 4 m": (3.0, 4.0)}
DEPTHS = (5, 10, 15)
CAL = {"NE1": 0.5, "NE2": 0.4, "H1": 0.4, "H2": 0.4, "Alhazen 2017": 1.0, "Brahic 2017": 1.0, "East pair 2016": 1.0, "Alhazen 2016": 1.0, "Corridor films 2019": 0.4}
INSIDE = {"NE1", "NE2", "H1", "H2", "Corridor films 2019"}
LEN = 20.0


def turn(p, face):
    x, y = p[:, 0].copy(), p[:, 1].copy()
    c = {"N": (x, y), "E": (y, -x), "S": (-x, -y), "W": (-y, x)}[face]
    return np.stack([*c, p[:, 2]], 1)


def stretch(face, u, z, depth, size):
    w, h = size
    out = R * (1 - (z + h) / H) - depth
    p, dv = box((u - LEN / 2, u + LEN / 2), (out - w, out), (z, z + h), 0.5 if w == 2.0 else 0.5)
    return turn(p, face), dv


def cells(depth, size):
    for face in "NESW":
        for z in np.arange(4, 130, 4.0):
            half = R * (1 - (z + size[1]) / H) - depth
            for u in np.arange(-105, 106, 7.5):
                if abs(u) + LEN / 2 <= half + 3: yield face, float(u), float(z)


def measure(d, p, dv):
    rel = d.signal(p, dv)
    if rel.max() <= 0: return 0.0, 0.0
    hot = rel > 0.5 * rel.max()
    n = d.n0
    return d.score(rel), float((rel * n)[hot].sum() / max(n[hot].sum(), 1e-9))


def grade(name, sig, peak):
    s = sig * CAL.get(name, 0.4 if name.startswith("new inside") else 1.0)
    floor = 0.03 if name in INSIDE or name.startswith("new inside") else 0.015
    return 2 if s >= 5 and peak >= floor else 1 if s >= 3 and peak >= floor / 2 else 0


DETS = None
def job(a):
    name, size, depth = a
    d = DETS[name]; rows = []
    for face, u, z in cells(depth, SIZES[size]):
        p, dv = stretch(face, u, z, depth, SIZES[size])
        s, k = measure(d, p, dv); rows.append((face, u, z, round(s, 3), round(k, 5), grade(name, s, k)))
    return name, size, depth, rows


if __name__ == "__main__":
    DETS = {d.name: d for d in detectors()}
    for d in DETS.values(): d.signal(np.array([[0, 0, 60.0]]), 1.0)
    with Pool(6) as p: res = p.map(job, [(n, s, k) for n in DETS for s in SIZES for k in DEPTHS], 1)
    json.dump(res, open("survey.json", "w"))
    for size in SIZES:
        for depth in DEPTHS:
            sel = {r[0]: r[3] for r in res if r[1] == size and r[2] == depth}
            g = np.array([[c[5] for c in v] for v in sel.values()])
            best = g.max(0); f = [c[0] for c in next(iter(sel.values()))]
            print(size, "depth", depth, "cells", best.size, " ".join(f"{t} {100 * (best == k).mean():.0f}%" for k, t in ((2, "visible"), (1, "marginal"), (0, "hidden"))),
                  "| visible by face", {q: f"{100 * np.mean([b == 2 for b, a in zip(best, f) if a == q]):.0f}%" for q in "NESW"},
                  "| by detector", {n: f"{100 * (g[i] == 2).mean():.0f}/{100 * (g[i] >= 1).mean():.0f}" for i, n in enumerate(sel)})

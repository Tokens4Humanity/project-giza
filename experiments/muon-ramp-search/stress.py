import json, itertools, sys
import numpy as np
from multiprocessing import Pool
import survey as S
import step2 as T
from ramp import spiral
from model import *
from data import *
from step1 import highpass, channel_counts

D, W, HP = T.D, T.W, T.HP
wt = np.array([1 / 0.07**2, 1 / 0.07**2]); wt = wt / wt.sum()


def points(depth, z0, start, sense, grade, wh, ang=0, zmax=125.0):
    seg = spiral(start, sense, wh, depth, z0, grade, top=zmax); pts = [S.stretch(f, u, z, depth, wh) for f, u, z in seg]
    p = np.concatenate([q[0] for q in pts])
    if ang:
        c, s = np.cos(np.radians(ang)), np.sin(np.radians(ang)); p = p @ np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])
    return p, pts[0][1], seg


def fit(p, dv, hp=None):
    out = []
    for d in D:
        b = highpass(d.signal(p, dv), W[d.name]); w = W[d.name]; i = (w * b * b).sum()
        out.append((w * (hp or HP)[d.name] * b).sum() / i)
    return float(np.dot(out, wt)), out


def pseudo(rel, seed):
    """Channel-level Poisson noise, clipped to the published grey scale, then binned."""
    rng = np.random.default_rng(seed); out = {}
    for d in D:
        n = np.maximum(channel_counts(d), 1e-3); k = max(int((BIN * DIV[d.name]) ** 2), 1)
        x = rng.poisson(n * (1 + rel[d.name]), (k,) + n.shape) / n
        out[d.name] = highpass(np.clip(x, 0.8, 1.4).mean(0), W[d.name])
    return out


def scan(a):
    depth, grade, start, z0, sense, size, ang = a
    p, dv, _ = points(depth, z0, start, sense, grade, S.SIZES[size], ang)
    A, two = fit(p, dv); return [*a, A, *map(float, two)]


if __name__ == "__main__":
    wh = S.SIZES["2.0 x 2.5 m"]
    print("1. Injection with counting noise and grey-scale clipping, 2.0 x 2.5 m")
    rng = np.random.default_rng(1); r0, r1 = [], []
    for k in range(20):
        par = (rng.uniform(4, 18), rng.uniform(5, 45), int(rng.integers(4)), int(rng.choice([-1, 1])), 0.07)
        p, dv, _ = points(*par[:2], par[2], par[3], par[4], wh); rel = {d.name: d.signal(p, dv) for d in D}
        r1.append(fit(p, dv, pseudo(rel, k))[0]); r0.append(fit(p, dv, pseudo({n: 0 * v for n, v in rel.items()}, k + 99))[0])
    print(f"   injected A=1 returns {np.mean(r1):.2f} +- {np.std(r1):.2f}; injected 0 returns {np.mean(r0):.2f} +- {np.std(r0):.2f}")
    r = []
    for k in range(20):
        par = (rng.uniform(4, 18), rng.uniform(5, 45), int(rng.integers(4)), int(rng.choice([-1, 1])), 0.07)
        p, dv, _ = points(*par[:2], par[2], par[3], par[4], wh)
        hp = {d.name: highpass(T.DATA[d.name] * (1 + d.signal(p, dv)), W[d.name]) for d in D}; r.append(fit(p, dv, hp)[0] - fit(p, dv)[0])
    print(f"   added to the real image: gain {np.mean(r):.2f} +- {np.std(r):.2f}")

    print("2. Tolerance: tunnel injected at 10 m depth, z0=25, fitted with a shifted template")
    p, dv, seg = points(10, 25, 0, 1, 0.07, wh); inj = {d.name: highpass(1 + d.signal(p, dv), W[d.name]) for d in D}
    for lab, q in [(f"depth {x} m", (x, 25, 0, 1, 0.07)) for x in (8, 9, 11, 12, 15)] + [(f"height +{x} m", (10, 25 + x, 0, 1, 0.07)) for x in (1, 2, 3, 5)] + [(f"grade {g}", (10, 25, 0, 1, g)) for g in (0.065, 0.075)]:
        a, b, _ = points(*q, wh); print(f"   {lab:14s} {fit(a, b, inj)[0]:.2f}", end="")
    print()

    print("3. Where the information comes from, 10 m deep, start 5 m")
    p, dv, seg = points(10, 5, 0, 1, 0.07, wh); tot = {d.name: 0 for d in D}; z = p[:, 2]
    for lo, hi in ((0, 40), (40, 55), (55, 70), (70, 85), (85, 100), (100, 130)):
        m = (z >= lo) & (z < hi)
        print(f"   {lo}-{hi} m:", " ".join(f"{d.name} {np.sqrt((W[d.name]*d.signal(p[m], dv)**2).sum()):.1f}" for d in D))

    print("4. Other scattering models, 40 spirals")
    keep = D[0].blur
    for lab, blur in (("12 mrad", [(1, 0.012)]), ("20 mrad", [(1, 0.02)]), ("30 mrad", [(1, 0.03)]), ("default mixture", keep)):
        for d in D: d.blur = blur
        a = []; c = []
        for z0, st, se in itertools.product((5, 15, 25, 35, 45), range(4), (1, -1)):
            a.append(fit(*points(10, z0, st, se, 0.07, wh)[:2])[0]); c += [fit(*points(10, z0, st, se, 0.07, wh, g)[:2])[0] for g in (15, 30, 60)]
        print(f"   {lab}: A {min(a):.2f}..{max(a):.2f}, control spread {np.std(c):.2f}, worst upper limit {max(a) + 2 * np.std(c):.2f}")

    print("5. Detectors moved, 40 spirals")
    for mv in ((0.7, 0, 0), (-0.7, 0, 0), (0, 0.7, 0), (0, -0.7, 0), (0, 0, 0.7), (0, 0, -0.7)):
        for d in D: d.pos = d.pos + np.array(mv)
        a = [fit(*points(10, z0, st, se, 0.07, wh)[:2])[0] for z0, st, se in itertools.product((5, 15, 25, 35, 45), range(4), (1, -1))]
        for d in D: d.pos = d.pos - np.array(mv)
        print(f"   {mv}: A {min(a):.2f}..{max(a):.2f}")

    print("6. Big Void in panels c, d as a share of a gallery-sized void")
    from scatter import mixture
    b, bdv = box((6.3, 8.3), (3, 33), (62, 70.5)); near = mixture(75, 42, 0.85)
    from step1 import weight
    for d in D:
        d.blur = near; w = np.where(T.view(d) & (abs(d.t)[None] > 0.03) & (abs(d.t)[:, None] > 0.03), weight(d), 0); q = highpass(d.signal(b, bdv), w); d.blur = keep
        print(f"   {d.name}: {(w * highpass(T.DATA[d.name], w) * q).sum() / (w * q * q).sum():.2f}")

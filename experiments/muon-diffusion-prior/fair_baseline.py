"""Reviewer's check: is the 40 of 40 of the baseline on T5 due to not being told that the noise is louder? Prints fair-baseline.out."""
import os, sys, numpy as np
from scipy.ndimage import label
E = os.path.dirname(os.path.abspath(__file__)) + "/"
sys.path.insert(0, E)
import common as C, stress
RAW, A, W = C.operator()
GRAM = (A * W) @ A.T; RATE = 1 / np.linalg.eigvalsh(GRAM)[-1]
def image(grid, seed):
    seen = stress.pseudo(C.split(grid.ravel() @ RAW), seed)
    return np.concatenate([seen[d.name].ravel() for d in C.T.D]).astype(np.float32)
def baseline(y, penalty, widen=1.0, rounds=400):
    b = (A * W) @ y; x = z = np.zeros(len(A), np.float32); t = 1.0
    for _ in range(rounds):
        new = np.clip(z - RATE * (GRAM @ z - b + penalty * widen**2), 0, 1)
        t_new = (1 + np.sqrt(1 + 4 * t * t)) / 2
        z, x, t = new + (t - 1) / t_new * (new - x), new, t_new
    return x.reshape(24, 64)
def tunnels(c):
    m, n = label(np.concatenate([c, c], 1), np.ones((3,3))); seen=set()
    for k in range(1,n+1):
        r, cc = np.nonzero(m==k); cells=frozenset(zip(r.tolist(), (cc%64).tolist()))
        if len(cells)>=4: seen.add(cells)
    return len(seen)
zero = np.zeros((24,64), np.float32)
ys = np.stack([image(zero, 10000 + k) for k in range(40)]) * 1.61
stored = np.load(E + "work-t5-v2.npz")["base"]
mine = np.array([baseline(y, 1.0) for y in ys])
print("replica of stored baseline, max abs diff:", np.abs(mine - stored).max(), "tunnels", sum(tunnels(x > 0.5) > 0 for x in mine), "cells", int((mine > 0.5).sum()))
told = np.array([baseline(y, 1.0, 1.61) for y in ys])
print("baseline told the error is 1.61 wider (weights/1.61^2 == penalty*1.61^2): tunnels in", sum(tunnels(x > 0.5) > 0 for x in told), "of 40; cells", int((told > 0.5).sum()))
y1 = np.stack([image(zero, 7000 + k) for k in range(40)])
print("chi2 per used bin: T1 noise", float(((y1**2) * W).sum() / (40 * (W > 0).sum())), " T5", float(((ys**2) * W).sum() / (40 * (W > 0).sum())))
real = np.concatenate([C.T.HP[d.name].ravel() for d in C.T.D]).astype(np.float32)
print("chi2 per used bin, real images:", float((real**2 * W).sum() / (W > 0).sum()))
for nm, pen in (("t4 real, penalty 1", 1.0), ("t4 real, told", 1.61**2)):
    x = baseline(real, pen) > 0.5; print(nm, "cells", int(x.sum()), "tunnel", tunnels(x) > 0)

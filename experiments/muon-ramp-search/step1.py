import numpy as np
from model import *
import model as M
from data import *

def highpass(a, w, s=6):
    return a - gaussian_filter(a * w, s) / np.maximum(gaussian_filter(w, s), 1e-9)

def channel_counts(d):
    return d.n0 / (BIN * DIV[d.name]) ** 2

def weight(d, rough=0.02):
    n = d.n0; w = n / (1 + rough**2 * n)
    return np.where(channel_counts(d) >= 30, w, 0)

def fit(data, tpl, w):
    a, b = highpass(data, w), highpass(tpl, w)
    return (w * a * b).sum() / (w * b * b).sum()

if __name__ == "__main__":
    none = lambda x, y, z: np.zeros(np.broadcast(x, y, z).shape, bool)
    from scatter import mixture
    near = mixture(75, 28, 0.85)
    for d in detectors():
        if d.name not in DIV: continue
        keep = M.gallery, M.kings
        M.gallery = M.kings = none; solid = d._count(d._path()); M.gallery, M.kings = keep
        full = d._count(d._path())
        sm = lambda q: sum(w * gaussian_filter(q, s / BIN) for w, s in near)
        rel = sm(full) / np.maximum(sm(solid), 1e-9) - 1
        img = binned(d.name, 1, d.t); w = weight(d)
        core = w > 0
        print(d.name, "bins used", core.sum(), "image mean", round(np.average(img, weights=w), 3), "amplitude", round(fit(img, rel, w), 3))
        for sh in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0)):
            print("   shift", sh, round(fit(img, np.roll(rel, sh, (1, 0)), w), 3), end="")
        print("  mirrored", round(fit(img, rel[:, ::-1], w), 3), "flipped", round(fit(img, rel[::-1], w), 3))
        gy = (d.t > 0.3) & (d.t < 0.6)
        print("   slice 0.3-0.6 data ", np.round(np.average(img[gy], axis=0, weights=w[gy] + 1e-9)[d.t.size // 2 - 6:d.t.size // 2 + 14], 2))
        print("   slice 0.3-0.6 model", np.round(1 + np.average(rel[gy], axis=0, weights=w[gy] + 1e-9)[d.t.size // 2 - 6:d.t.size // 2 + 14], 2))

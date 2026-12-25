"""Score of a search along a complete assumed ramp in the existing recordings, calibrated as in survey.py."""
import numpy as np
import survey as S
from model import *

FACES = "NESW"


def spiral(start, sense, size, depth, z0, grade, top=125.0, step=20.0):
    k, z, out = start, z0, []
    while z < top:
        half = R * (1 - (z + size[1]) / H) - depth
        if half < 8: break
        s = -half
        while s < half - step / 2 and z < top:
            c = s + step / 2
            f = FACES[k % 4]
            out.append((f, c * sense, z)); s += step; z += grade * step
            half = R * (1 - (z + size[1]) / H) - depth
        k += sense
    return out


def template(d, seg, size, depth):
    rel = np.zeros_like(d.n0)
    for f, u, z in seg:
        p, dv = S.stretch(f, u, z, depth, size); rel += d.signal(p, dv)
    return rel


def line_score(d, rel, rough=0.02, smooth=6):
    """Remove what a broad modelling error could imitate, then score."""
    w = d.n0 / np.maximum(d.n0 + (rough * d.n0) ** 2, 1e-9)
    good = d.n0 > 20
    a = gaussian_filter(np.where(good, rel, 0), smooth); b = gaussian_filter(good.astype(float), smooth)
    r = np.where(good, rel - a / np.maximum(b, 1e-6), 0)
    return np.sqrt((r**2 * d.n0 * w).sum())


if __name__ == "__main__":
    D = detectors()
    for size in S.SIZES:
        for z0 in (5.0, 43.0):
            for depth in (5, 10, 15):
                rows = []
                for start in range(4):
                    for sense in (1, -1):
                        seg = spiral(start, sense, S.SIZES[size], depth, z0, 0.07)
                        rows.append([S.CAL[d.name] * line_score(d, template(d, seg, S.SIZES[size], depth)) for d in D])
                rows = np.array(rows)
                best = rows.max(0)
                print(f"{size:12s} from {z0:2.0f} m, {depth:2d} m deep | strongest single detector {rows.max(1).min():4.1f}-{rows.max(1).max():4.1f} | all combined {np.sqrt((rows**2).sum(1)).min():4.1f}-{np.sqrt((rows**2).sum(1)).max():4.1f} |",
                      " ".join(f"{d.name}:{rows[:, i].min():.1f}-{rows[:, i].max():.1f}" for i, d in enumerate(D)))

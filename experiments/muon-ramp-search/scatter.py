"""Angular blur of the extra muons that a void lets through: energy loss traced backwards, Highland scattering."""
import numpy as np
from model import RHO, LOSS_A, LOSS_B, _guan

X0 = 26.5
DETECTOR, BAR = 1.2, 0.01


def mixture(rock, distance, cosine, parts=6, step=0.25):
    """Gaussian widths (tangent) and weights for a void `distance` m away under `rock` m of stone."""
    arrive = np.r_[0.02, 0.1, 0.3, np.geomspace(0.6, 400, 220)]
    e, var, dx = arrive.copy(), np.zeros(arrive.size), step * 100 * RHO
    for s in np.arange(step / 2, rock, step):
        mid = e + (LOSS_A + LOSS_B * e) * dx / 2
        if s < distance:
            beta = 1 / np.sqrt(1 + (0.1057 / mid) ** 2)
            var += (0.0136 / (beta * mid)) ** 2 * dx / X0 * (1 - s / distance) ** 2 * (1 + 0.038 * np.log(rock * 100 * RHO / X0)) ** 2
        e = e + (LOSS_A + LOSS_B * mid) * dx
    w = np.clip(-np.gradient(_guan(e, cosine), e), 0, None) * np.gradient(e)
    extra = (DETECTOR / np.sqrt(12) / distance) ** 2 + (BAR / np.sqrt(6)) ** 2
    o = np.argsort(var); var, w = var[o], w[o] / w.sum(); c = np.cumsum(w)
    out = []
    for k in range(parts):
        m = (c > k / parts) & (c <= (k + 1) / parts)
        if m.any(): out.append((float(w[m].sum()), float(np.sqrt(np.average(var[m], weights=w[m]) + extra))))
    t = sum(a for a, _ in out)
    return [(a / t, s) for a, s in out]


if __name__ == "__main__":
    for lab, a in (("tunnel near a face", (80, 70, 0.85)), ("tunnel, deep path", (100, 85, 0.8)), ("Grand Gallery", (75, 28, 0.85))):
        print(f"{lab:20s}", [f"{100 * w:.0f}% at {1000 * s:.0f} mrad" for w, s in mixture(*a)])

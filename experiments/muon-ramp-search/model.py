"""Muon visibility model of Khufu's pyramid. Axes: x east, y north, z up, metres, origin at the base centre.

Straight rays through an ideal pyramid, Guan (2015) surface flux, mean energy loss in standard rock,
angular blur for scattering (scatter.py for the chamber detectors). No detector noise.
"""
import numpy as np
from scipy.ndimage import gaussian_filter

H, R = 146.6, 115.15
TOP = 138.7
RHO = 2.2
BIN = 0.025
STEP = 0.25
LOSS_A, LOSS_B = 2.27e-3, 3.3e-6

_E = np.logspace(-0.6, 4.5, 3000)
_C = np.linspace(0.02, 1, 99)


def _guan(e, c):
    p = (0.102573, -0.068287, 0.958633, 0.0407253, 0.817285)
    cs = np.sqrt((c**2 + p[0] ** 2 + p[1] * c ** p[2] + p[3] * c ** p[4]) / (1 + p[0] ** 2 + p[1] + p[3]))
    return 0.14 * (e * (1 + 3.64 / (e * cs**1.29))) ** -2.7 * (1 / (1 + 1.1 * e * cs / 115) + 0.054 / (1 + 1.1 * e * cs / 850))


def _table():
    rows = []
    for c in _C:
        f = _guan(_E, c)
        seg = 0.5 * (f[1:] + f[:-1]) * np.diff(_E)
        rows.append(np.append(np.cumsum(seg[::-1])[::-1], 1e-30))
    return np.log(np.maximum(np.array(rows), 1e-30))


_T = _table()


def flux(op, c):
    """Muons per cm2 s sr able to cross an opacity op in g/cm2 at zenith cosine c."""
    emin = np.maximum(LOSS_A / LOSS_B * np.expm1(LOSS_B * op), 0.3)
    i = np.clip((c - _C[0]) / (_C[1] - _C[0]), 0, _C.size - 1.001)
    j = np.clip(np.interp(np.log(emin), np.log(_E), np.arange(_E.size)), 0, _E.size - 2.001)
    k, m = i.astype(int), j.astype(int)
    a, b = i - k, j - m
    lo = _T[k, m] * (1 - b) + _T[k, m + 1] * b
    hi = _T[k + 1, m] * (1 - b) + _T[k + 1, m + 1] * b
    return np.exp(lo * (1 - a) + hi * a)


def gallery(x, y, z):
    s = z - (21.7 + (42.9 - 21.7) * (43.2 - y) / (43.2 - 1.55))
    width = np.where(s < 1.8, 2.06, 2.06 - (2.06 - 1.04) * np.clip((s - 1.8) / 6.8, 0, 1))
    return (y > 1.55) & (y < 43.2) & (s > 0) & (s < 8.6) & (abs(x - 7.3) < width / 2)


def kings(x, y, z):
    return (abs(x - 2.5) < 5.24) & (abs(y + 11.0) < 2.62) & (z > 43.0) & (z < 48.84)


def queens(x, y, z):
    return (abs(x - 4.4) < 2.88) & (abs(y) < 2.62) & (z > 21.2) & (z < 21.2 + 5.4)


def inside(x, y, z):
    return (z > 0) & (z < TOP) & (np.maximum(abs(x), abs(y)) < R * (1 - z / H))


class Detector:
    """A detector with an axis. For flat films the axis is vertical."""

    blur = None

    def __init__(self, name, pos, area, days, tracks, tmax, axis=(0, 0, 1), gap=None, side=None, smear=0.012):
        self.name, self.pos, self.days, self.tracks = name, np.array(pos, float), days, tracks
        w = np.array(axis, float); w /= np.linalg.norm(w)
        if abs(w[2]) > 0.999: u, v = np.array([1.0, 0, 0]), np.array([0, 1.0, 0])
        else:
            u = np.cross(w, [0, 0, 1.0]); u /= np.linalg.norm(u); v = np.cross(u, w)
        self.f = np.array([u, v, w]); self.smear = smear
        n = int(round(2 * tmax / BIN)); self.t = (np.arange(n) + 0.5) * BIN - tmax; self.tmax = tmax
        tu, tv = np.meshgrid(self.t, self.t)
        ca = 1 / np.sqrt(1 + tu**2 + tv**2)
        d = (tu[..., None] * u + tv[..., None] * v + w) * ca[..., None]
        self.cz = d[..., 2]; self.d = d; self.omega = BIN**2 * ca**3
        self.a = area * ca if gap is None else np.clip(side - gap * abs(tu), 0, None) * np.clip(side - gap * abs(tv), 0, None) * ca
        self.path = self._path()
        self.n0 = self._count(self.path)
        self.eff = 0.5 if tracks is None else tracks / self.n0.sum()
        self.n0 = self.n0 * self.eff

    def _path(self, extra=None):
        s = np.arange(STEP / 2, 330, STEP)
        out = np.zeros(self.cz.shape)
        for row in range(self.cz.shape[0]):
            p = self.pos + self.d[row][:, None, :] * s[None, :, None]
            x, y, z = p[..., 0], p[..., 1], p[..., 2]
            m = inside(x, y, z) & ~gallery(x, y, z) & ~kings(x, y, z) & ~queens(x, y, z)
            if extra is not None: m &= ~extra(x, y, z)
            out[row] = m.sum(-1) * STEP
        return out

    def _count(self, path):
        ok = self.cz > 0.02
        return np.where(ok, flux(path * 100 * RHO, np.clip(self.cz, 0.02, 1)), 0) * self.a * self.omega * self.days * 86400

    def slope(self):
        """Relative gain in muons per metre of rock removed."""
        h = 0.5
        a, b = self._count(np.maximum(self.path - h, 0)), self._count(self.path)
        return np.where((b > 0) & (self.path > 2 * h), np.log(np.maximum(a, 1e-300) / np.maximum(b, 1e-300)) / h, 0)

    def excess(self, voxels, dv):
        """Mean metres of void per bin for voxels of volume dv, smeared."""
        q = (voxels - self.pos) @ self.f.T
        r2 = (q**2).sum(1); ok = q[:, 2] > 0
        u, v = q[ok, 0] / q[ok, 2], q[ok, 1] / q[ok, 2]
        m, _, _ = np.histogram2d(v, u, bins=(self.t.size,) * 2, range=[[-self.tmax, self.tmax]] * 2, weights=dv / r2[ok])
        return sum(w * gaussian_filter(m / self.omega, s / BIN, mode="constant") for w, s in (self.blur or [(1, self.smear)]))

    def signal(self, voxels, dv, drop=1.0):
        if not hasattr(self, "_s"): self._s = self.slope()
        return self.excess(voxels, dv) * self._s * drop

    def score(self, rel, rough=0.02):
        n = self.n0
        return np.sqrt((rel**2 * n**2 / np.maximum(n + (rough * n) ** 2, 1e-9)).sum())


def telescope(name, pos, toward, elevation, days, tracks, area_side=50, gap=60):
    """Aimed at the horizontal bearing of a point, at a given elevation in degrees."""
    q = np.array(toward, float) - np.array(pos, float)[:2]
    e = np.radians(elevation); q = q / np.hypot(*q) * np.cos(e)
    return Detector(name, pos, None, days, tracks, 0.825, axis=(*q, np.sin(e)), gap=gap, side=area_side, smear=0.02)


def box(x, y, z, step=0.25):
    ax = [np.arange(a + step / 2, b, step) for a, b in (x, y, z)]
    g = np.meshgrid(*ax, indexing="ij")
    return np.stack([k.ravel() for k in g], 1), step**3


def detectors():
    return [
        Detector("NE1", (13.1, -0.6, 21.7), 4500, 98, 4.4e6, 1.0),
        Detector("NE2", (2.8, -1.7, 21.7), 4500, 140, 6.2e6, 1.0),
        Detector("H1", (6.3, -1.5, 22.2), None, 150, 4.8e6, 0.8, gap=150, side=120),
        Detector("H2", (3.4, -1.5, 22.2), None, 250, 12.9e6, 1.2, gap=100, side=120),
        telescope("Alhazen 2017", (7, R + 17, 0), (12, 0), 26, 60, 6.9e6),
        telescope("Brahic 2017", (7, R + 23, 0), (12, 0), 26, 60, 6.0e6),
        telescope("East pair 2016", (R + 37, 25, 0), (47, 47), 28, 90, 0.42 * 42.9e6),
        telescope("Alhazen 2016", (25, R + 37, 0), (47, 47), 28, 90, 0.42 * 29.0e6),
        Detector("Corridor films 2019", (7.3, 90, 11), 2250, 211, 9.4e7, 1.0),
    ]

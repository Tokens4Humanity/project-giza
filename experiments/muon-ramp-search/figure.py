import json
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
import step2 as T, survey as S
from model import *
from stress import points
from summary import solve, comb, infl

INK, MUTED = "#0b0b0b", "#52514e"
plt.rcParams.update({"font.family": "DejaVu Sans", "text.color": INK, "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": MUTED, "axes.edgecolor": "#c3c2b7", "font.size": 10})
div = LinearSegmentedColormap.from_list("d", ["#2a78d6", "#f0efec", "#e34948"]); seq = LinearSegmentedColormap.from_list("s", ["#f0efec", "#86b6ef", "#184f95"])
d = [x for x in T.D if x.name == "H2"][0]; w = T.W["H2"]
def smooth(a): return np.where(w > 0, gaussian_filter(np.where(w > 0, a, 0) * w, 1.2) / np.maximum(gaussian_filter(w, 1.2), 1e-9), np.nan)
p, dv, _ = points(10, 25, 0, 1, 0.07, S.SIZES["3 x 4 m"]); rel = d.signal(p, dv)
from step1 import highpass
fig, ax = plt.subplots(1, 3, figsize=(16.5, 6.1), gridspec_kw={"width_ratios": [1, 1, 1.05], "wspace": 0.24}, facecolor="#fcfcfb")
for a, m, t in ((ax[0], T.HP["H2"], "Published image, detector H2, filtered"), (ax[1], highpass(T.DATA["H2"] * (1 + rel), w), "Same image with a 3 × 4 m spiral added")):
    im = a.imshow(100 * smooth(m), origin="lower", extent=[-d.tmax, d.tmax] * 2, cmap=div, vmin=-8, vmax=8); a.set(xlim=(-.92, .92), ylim=(-.92, .92), xlabel="west ← viewing direction (tangent) → east"); a.set_title(t, loc="left", fontsize=12, color=INK); a.set_facecolor("#e1e0d9")
ax[0].set_ylabel("south ← tangent → north")
cb = fig.colorbar(im, ax=ax[:2], orientation="horizontal", fraction=.045, pad=.13, aspect=45); cb.set_label("Muons above or below expected, %  ·  grey areas: known rooms, detector axes and rim, not used"); cb.outline.set_visible(False)
rn = json.load(open("runs.json")); f = infl(rn, 6, 5); r = [x for x in rn if x[5] == 0 and x[4] == "2.0 x 2.5 m"]
a_, e_ = solve(*comb(r, 6), f); ok = a_ + 2 * e_ < .5; z = np.array([x[1] for x in r]); fc = np.array([x[0] for x in r])
edges = [56, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 116]; M = np.array([[100 * ok[(z >= lo) & (z < hi) & (fc == q)].mean() for q in "NESW"] for lo, hi in zip(edges, edges[1:])])
g = ax[2]; g.imshow(M, origin="lower", cmap=seq, vmin=0, vmax=100, aspect="auto")
for i in range(M.shape[0]):
    for j in range(4): g.text(j, i, f"{M[i, j]:.0f}", ha="center", va="center", color="#ffffff" if M[i, j] > 62 else INK, fontsize=10)
g.set_xticks(range(4), ["North", "East", "South", "West"]); g.set_yticks(range(len(edges) - 1), [f"{lo}–{hi}" for lo, hi in zip(edges, edges[1:])]); g.set_ylabel("height above the base, m"); g.tick_params(length=0)
for i in range(1, 4): g.axvline(i - .5, color="#fcfcfb", lw=2)
for i in range(1, M.shape[0]): g.axhline(i - .5, color="#fcfcfb", lw=2)
for s in g.spines.values(): s.set_visible(False)
g.set_title("Single 2 × 2.5 m tunnel along a whole face: ruled out, %", loc="left", fontsize=12, color=INK); g.set_xlabel("face the tunnel runs along")
fig.suptitle("Published scan images show no sign of a long open spiral reaching about 90 m or higher", x=.075, y=.985, ha="left", fontsize=16, fontweight="bold", color=INK)
fig.savefig("img/result.png", dpi=110, bbox_inches="tight", facecolor=fig.get_facecolor())
print(M.round(0))

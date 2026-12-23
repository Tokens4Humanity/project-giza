#!/usr/bin/env python3
"""Performance figure. Search-log summary, NOT reproduced by this package:
round/generation etas are the T=8 s search-window values embedded from the
logs; the PR candidate bar/annotation show the corrected whole-cycle eta."""
import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
HERE = Path(__file__).parent
TRACTION = 1 / 3

# Nominal eta / v per round (r=0.8, T=8)
rounds = ["incumbent\n(first basin)", "round 2", "round 3", "round 4",
          "rejected\n6/8 fresh", "seed-99\ncorrected", "re-search\ncorrected eval."]
eta = [0.346, 0.525, 0.588, 0.572, 0.514, 0.479, 0.537]  # last bars: corrected whole-cycle eta
vel = [0.123, 0.241, 0.273, 0.269, 0.248, 0.243, 0.289]

# Corrected-evaluator re-search generations (eta_nom, worst core margin), seed 20261224.
gens = [(0.479, 0.000), (0.479, 0.000), (0.479, 0.000), (0.441, 0.013),
        (0.471, 0.037), (0.471, 0.038), (0.484, 0.049), (0.504, 0.063),
        (0.506, 0.064), (0.503, 0.061), (0.525, 0.080), (0.524, 0.080),
        (0.526, 0.081), (0.518, 0.074), (0.518, 0.074), (0.512, 0.070),
        (0.518, 0.074), (0.519, 0.075), (0.527, 0.083), (0.537, 0.089)]

g = np.arange(len(gens)); eta_g = np.array([x[0] for x in gens]); marg = np.array([x[1] for x in gens])
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.2), dpi=200); fig.patch.set_facecolor("white")
colors = ["#999999", "#74c476", "#238b45", "#41ab5d", "#bdbdbd", "#74c476", "#005a32"]
bars = ax1.bar(rounds, eta, color=colors, edgecolor="white", zorder=3)
ax1.axhline(TRACTION, color="#444444", ls="--", lw=1.5, label="human traction  eta = 0.333")
for b, e, v in zip(bars, eta, vel):
    ax1.text(b.get_x() + b.get_width()/2, e+0.015, f"{e:.3f}\nv={v:.3f} m/s", ha="center", fontsize=9.5)
ax1.annotate("honesty tax, then re-search under\ncorrected evaluator: margin x2",
             (6, 0.537), (3.1, 0.68), fontsize=9.5, arrowprops=dict(arrowstyle="->", color="#005a32"))
ax1.set_ylabel("nominal efficiency  eta  (r = 0.8)"); ax1.set_title("A. Improvement per round, then honesty tax", fontsize=12, loc="left")
ax1.set_ylim(0, 0.78); ax1.grid(axis="y", alpha=0.25); ax1.legend(fontsize=9, loc="upper left")
plt.setp(ax1.get_xticklabels(), fontsize=9)

ax2.bar(g, marg, color=np.where(marg >= 0, "#74c476", "#d73027"), alpha=0.55,
        label="worst-case margin over traction (per generation)")
ax2.plot(g, eta_g, "o-", color="#005a32", lw=2, ms=5, label="nominal eta (per generation)")
ax2.plot(g, np.maximum.accumulate(eta_g), color="#005a32", lw=1, ls=":", label="best-so-far eta")
ax2.axhline(TRACTION, color="#444444", ls="--", lw=1.5, label="human traction  0.333")
ax2.axhline(0, color="#444444", lw=0.8)
ax2.annotate("selected (gen 19): eta 0.537,\nworst combined margin +0.089", (19, 0.537), (9.0, 0.36),
             fontsize=10, arrowprops=dict(arrowstyle="->", color="#005a32"))
ax2.annotate("seeded from seed-99 candidate:\nmargin 0.000 -> +0.089", (2, 0.000), (3.2, 0.10),
             fontsize=9.5, arrowprops=dict(arrowstyle="->", color="#d73027"))
ax2.set_xlabel("generation (corrected-evaluator re-search, seed 20261224)"); ax2.set_ylabel("eta / margin")
ax2.set_title("B. Final search: margin is what was optimised", fontsize=12, loc="left"); ax2.set_ylim(-0.18, 0.72); ax2.grid(alpha=0.25); ax2.legend(fontsize=8.5, loc="upper left")

fig.suptitle("Stick-slip feeder performance: faster, more efficient, then robust", fontsize=15,
             fontweight="bold", x=0.02, ha="left")
fig.text(0.02, 0.015,
         "Simulated only, conditional on declared premises (see README). Rounds used progressively harder objectives; nominal eta across rounds is not one fixed metric.\n"
         "Generation etas are search-log values, not reproduced here; whole-cycle eta of the selected candidate is 0.537 (script reproduces it). 2,500 kg, 10% grade, mu = 0.20, r = 0.8.", fontsize=8.5, color="#555555")
fig.tight_layout(rect=[0, 0.05, 1, 0.92])
fig.savefig(HERE / "performance.png", facecolor="white"); fig.savefig(HERE / "performance.svg", facecolor="white")
print("wrote performance.png/.svg (images hosted outside the PR diff)")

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
          "rejected\n6/8 fresh", "PR candidate\n7/8 + 39/40"]
eta = [0.346, 0.525, 0.588, 0.572, 0.514, 0.479]  # last bar: corrected whole-cycle eta
vel = [0.123, 0.241, 0.273, 0.269, 0.248, 0.243]

# Final combined re-evolution: (eta_nom, worst margin) per generation, seed 99.
gens = [(0.447, -0.002), (0.425, -0.017), (0.349, -0.087), (0.397, -0.038),
        (0.436, -0.021), (0.383, -0.039), (0.411, -0.033), (0.431, 0.004),
        (0.450, 0.011), (0.436, 0.007), (0.434, -0.007), (0.480, 0.053),
        (0.451, 0.020), (0.472, 0.033), (0.464, 0.031), (0.470, 0.044),
        (0.483, 0.051), (0.488, 0.060), (0.490, 0.057), (0.469, 0.031),
        (0.486, 0.053), (0.494, 0.060), (0.501, 0.060)]
g = np.arange(len(gens)); eta_g = np.array([x[0] for x in gens]); marg = np.array([x[1] for x in gens])

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.2), dpi=200); fig.patch.set_facecolor("white")
colors = ["#999999", "#74c476", "#238b45", "#41ab5d", "#bdbdbd", "#005a32"]
bars = ax1.bar(rounds, eta, color=colors, edgecolor="white", zorder=3)
ax1.axhline(TRACTION, color="#444444", ls="--", lw=1.5, label="human traction  eta = 0.333")
for b, e, v in zip(bars, eta, vel):
    ax1.text(b.get_x() + b.get_width()/2, e+0.015, f"{e:.3f}\nv={v:.3f} m/s", ha="center", fontsize=9.5)
ax1.annotate("eta falls on purpose: harder objective,\nthen fresh-perturbation honesty tax",
             (5, 0.479), (2.2, 0.66), fontsize=9.5, arrowprops=dict(arrowstyle="->", color="#005a32"))
ax1.set_ylabel("nominal efficiency  eta  (r = 0.8)"); ax1.set_title("A. Improvement per round, then honesty tax", fontsize=12, loc="left")
ax1.set_ylim(0, 0.78); ax1.grid(axis="y", alpha=0.25); ax1.legend(fontsize=9, loc="upper left")
plt.setp(ax1.get_xticklabels(), fontsize=9)

ax2.bar(g, marg, color=np.where(marg >= 0, "#74c476", "#d73027"), alpha=0.55,
        label="worst-case margin over traction (per generation)")
ax2.plot(g, eta_g, "o-", color="#005a32", lw=2, ms=5, label="nominal eta (per generation)")
ax2.plot(g, np.maximum.accumulate(eta_g), color="#005a32", lw=1, ls=":", label="best-so-far eta")
ax2.axhline(TRACTION, color="#444444", ls="--", lw=1.5, label="human traction  0.333")
ax2.axhline(0, color="#444444", lw=0.8)
ax2.annotate("selected (gen 21, composite score):\ncorrected eta 0.479, worst margin +0.044", (21, 0.494), (10.0, 0.36),
             fontsize=10, arrowprops=dict(arrowstyle="->", color="#005a32"))
ax2.annotate("early generations die under\ncombined scenarios (margin < 0)", (2, -0.087), (3.2, 0.10),
             fontsize=9.5, arrowprops=dict(arrowstyle="->", color="#d73027"))
ax2.set_xlabel("generation (final combined re-evolution, seed 99)"); ax2.set_ylabel("eta / margin")
ax2.set_title("B. Final search: margin is what was optimised", fontsize=12, loc="left"); ax2.set_ylim(-0.18, 0.72); ax2.grid(alpha=0.25); ax2.legend(fontsize=8.5, loc="upper left")

fig.suptitle("Stick-slip feeder performance: faster, more efficient, then robust", fontsize=15,
             fontweight="bold", x=0.02, ha="left")
fig.text(0.02, 0.015,
         "Simulated only, conditional on declared premises (see README). Rounds used progressively harder objectives; nominal eta across rounds is not one fixed metric.\n"
         "Generation etas are search-log (T=8 s window) values, not reproduced here; corrected whole-cycle eta of the selected candidate is 0.479. 2,500 kg, 10% grade, mu = 0.20, r = 0.8.", fontsize=8.5, color="#555555")
fig.tight_layout(rect=[0, 0.05, 1, 0.92])
fig.savefig(HERE / "performance.png", facecolor="white"); fig.savefig(HERE / "performance.svg", facecolor="white")
print("wrote performance.png/.svg (images hosted outside the PR diff)")

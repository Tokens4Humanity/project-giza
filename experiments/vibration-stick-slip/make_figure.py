#!/usr/bin/env python3
"""Figure for the vibration stick-slip experiment. Data: results.csv (robust candidate)."""
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path

HERE = Path(__file__).parent
# Nominal robust candidate, results.csv: P+ = 2103.9 W, P- = -1131.6 W, eta(r=0.8) = 0.4936
P_POS, P_NEG = 2103.8764, 1131.5843
P_POT = 0.4936 * (P_POS - 0.8 * P_NEG)          # 592 W, checks: eta(0)=0.281, eta(1)=0.609
ETA_TRACTION = 1 / 3                            # mu=0.20, grade=0.10

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.2), dpi=200)
fig.patch.set_facecolor("white")

# --- A: efficiency vs energy recovery ---
r = np.linspace(0, 1, 400)
eta = P_POT / (P_POS - r * P_NEG)
ax1.fill_between(r, ETA_TRACTION, eta, where=eta > ETA_TRACTION, color="#1a9850", alpha=0.15)
ax1.fill_between(r, ETA_TRACTION, eta, where=eta <= ETA_TRACTION, color="#d73027", alpha=0.12)
ax1.plot(r, eta, color="#1a9850", lw=2.5, label="stick-slip candidate")
ax1.axhline(ETA_TRACTION, color="#444444", ls="--", lw=1.5, label="human traction  eta = 0.333")
for rr, ee in [(0, 0.281), (0.291, 0.333), (0.5, 0.385), (0.8, 0.494), (1.0, 0.609)]:
    ax1.plot(rr, ee, "o", color="#1a9850", ms=6, zorder=5)
ax1.annotate("ties traction\nr* = 0.29", (0.291, 0.333), (0.06, 0.42),
             arrowprops=dict(arrowstyle="->", color="#444444"), fontsize=10)
ax1.annotate("headline: eta = 0.494\nat r = 0.8, v = 0.242 m/s", (0.8, 0.494), (0.48, 0.585),
             arrowprops=dict(arrowstyle="->", color="#1a9850"), fontsize=10)
ax1.text(0.03, 0.20, "traction wins", color="#d73027", fontsize=10, style="italic")
ax1.text(0.62, 0.37, "vibration wins", color="#1a9850", fontsize=10, style="italic")
ax1.set_xlabel("energy recovery fraction  r  (returned power the drive reuses)")
ax1.set_ylabel("efficiency  eta = P_potential / P_in(r)")
ax1.set_title("A. The actuator circulates 2,104 W out, 1,132 W back", fontsize=12, loc="left")
ax1.set_xlim(0, 1); ax1.set_ylim(0.15, 0.70); ax1.grid(alpha=0.25); ax1.legend(fontsize=9, loc="upper left")

# --- B: the friction cliff ---
mu = np.linspace(0.08, 0.24, 400)
ax2.plot(mu, 1 / (1 + mu / 0.10), color="#444444", ls="--", lw=1.5,
         label="human traction  1/(1+mu/grade)")
pts_mu = [0.12, 0.14, 0.20]; pts_eta = [-0.048, 0.441, 0.494]
ax2.plot(pts_mu, pts_eta, "o-", color="#1a9850", lw=2, ms=7, label="stick-slip candidate (simulated)")
ax2.axvspan(0.08, 0.12, color="#d73027", alpha=0.12)
ax2.text(0.083, 0.56, "dies:\nmu <= 0.12\n(mu=0.10: stone\ndescends, v=-0.54)", color="#d73027", fontsize=9)
ax2.annotate("barely wins\nmu=0.14: 0.441 vs 0.417", (0.14, 0.441), (0.145, 0.30),
             arrowprops=dict(arrowstyle="->", color="#444444"), fontsize=10)
ax2.annotate("repo anchor mu=0.20\n0.494 vs 0.333", (0.20, 0.494), (0.185, 0.585),
             arrowprops=dict(arrowstyle="->", color="#1a9850"), fontsize=10)
ax2.set_xlabel("friction coefficient  mu  (10% grade)")
ax2.set_ylabel("efficiency  eta")
ax2.set_title("B. Friction is the enemy and the only handle", fontsize=12, loc="left")
ax2.set_xlim(0.08, 0.24); ax2.set_ylim(-0.15, 0.70); ax2.axhline(0, color="#444444", lw=0.8); ax2.grid(alpha=0.25); ax2.legend(fontsize=9, loc="lower right")

fig.suptitle("Vibration stick-slip feeder: where it wins, where it dies",
             fontsize=15, fontweight="bold", x=0.02, ha="left")
fig.text(0.02, 0.015,
         "Simulated only, conditional on declared premises (invented contact stiffness/damping, ideal PD actuator, exact waveform; see README).\n"
         "2,500 kg stone, 10% grade, coupled substrate, closed balance. No historical inference.",
         fontsize=8.5, color="#555555")
fig.tight_layout(rect=[0, 0.05, 1, 0.92])
for ext in ("png", "svg"):
    fig.savefig(HERE / f"figure.{ext}", facecolor="white")
print("wrote figure.png / figure.svg")

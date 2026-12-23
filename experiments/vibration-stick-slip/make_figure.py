#!/usr/bin/env python3
"""Figure: where it wins, where it dies. Data: robust candidate (script output)."""
import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
HERE = Path(__file__).parent
P_POS, P_NEG = 2353.3221, 1299.7996  # nominal P+ / |P-| W, whole-cycle window, eta(r=0.8)=0.5370
P_POT = 705.3847
ETA_TRACTION = 1 / 3  # mu=0.20, grade=0.10

fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5.2), dpi=200); fig.patch.set_facecolor("white")

# A: efficiency vs energy recovery
r = np.linspace(0, 1, 400)
eta = P_POT / (P_POS - r * P_NEG)
ax1.fill_between(r, ETA_TRACTION, eta, where=eta > ETA_TRACTION, color="#1a9850", alpha=0.15)
ax1.fill_between(r, ETA_TRACTION, eta, where=eta <= ETA_TRACTION, color="#d73027", alpha=0.12)
ax1.plot(r, eta, color="#1a9850", lw=2.5, label="stick-slip candidate")
ax1.axhline(ETA_TRACTION, color="#444444", ls="--", lw=1.5, label="human traction  eta = 0.333")
for rr, ee in [(0, 0.300), (0.182, 0.333), (0.5, 0.414), (0.8, 0.537), (1.0, 0.670)]:
    ax1.plot(rr, ee, "o", color="#1a9850", ms=6, zorder=5)
ax1.annotate("ties traction\nr* = 0.18", (0.182, 0.333), (0.06, 0.42), fontsize=10,
             arrowprops=dict(arrowstyle="->", color="#444444"))
ax1.annotate("headline: eta = 0.537\nat r = 0.8, v = 0.289 m/s", (0.8, 0.537), (0.48, 0.62),
             fontsize=10, arrowprops=dict(arrowstyle="->", color="#1a9850"))
ax1.text(0.03, 0.20, "traction wins", color="#d73027", fontsize=10, style="italic")
ax1.text(0.62, 0.37, "vibration wins", color="#1a9850", fontsize=10, style="italic")
ax1.set_xlabel("energy recovery fraction  r  (returned power the drive reuses)"); ax1.set_ylabel("efficiency  eta = P_potential / P_in(r)"); ax1.set_title(
    "A. The actuator circulates 2,353 W out, 1,300 W back", fontsize=12, loc="left")
ax1.set_xlim(0, 1); ax1.set_ylim(0.15, 0.75); ax1.grid(alpha=0.25); ax1.legend(fontsize=9, loc="upper left")

# B: the friction cliff
mu = np.linspace(0.08, 0.24, 400)
ax2.plot(mu, 1 / (1 + mu / 0.10), color="#444444", ls="--", lw=1.5, label="human traction  1/(1+mu/grade)")
pts_mu = [0.11, 0.12, 0.125, 0.13, 0.135, 0.14, 0.20]; pts_eta = [-0.362, 0.185, 0.356, 0.472, 0.542, 0.553, 0.537]  # simulated points, whole-cycle window
ax2.plot(pts_mu, pts_eta, "o-", color="#1a9850", lw=2, ms=7, label="stick-slip candidate (simulated)")
ax2.axvspan(0.08, 0.11, color="#d73027", alpha=0.12)
ax2.text(0.083, 0.56, "dies:\nmu <= 0.11\n(mu=0.10: stone\ndescends, v=-0.52)", color="#d73027", fontsize=9)
ax2.annotate("crosses traction mu~0.129\nmu=0.13: 0.472 vs 0.435", (0.13, 0.472), (0.145, 0.28), fontsize=10,
             arrowprops=dict(arrowstyle="->", color="#444444"))
ax2.annotate("repo anchor mu=0.20\n0.537 vs 0.333", (0.20, 0.537), (0.185, 0.62), fontsize=10,
             arrowprops=dict(arrowstyle="->", color="#1a9850"))
ax2.set_xlabel("friction coefficient  mu  (10% grade)"); ax2.set_ylabel("efficiency  eta")
ax2.set_title("B. Friction is the enemy and the only handle", fontsize=12, loc="left"); ax2.set_xlim(0.08, 0.24); ax2.set_ylim(-0.15, 0.75); ax2.axhline(0, color="#444444", lw=0.8); ax2.grid(alpha=0.25); ax2.legend(fontsize=9, loc="lower right")

fig.suptitle("Vibration stick-slip feeder: where it wins, where it dies", fontsize=15,
             fontweight="bold", x=0.02, ha="left")
fig.text(0.02, 0.015, "Simulated only, conditional on declared premises (invented contact stiffness/damping, "
         "ideal PD actuator, exact waveform; see README).\n2,500 kg stone, 10% grade, coupled substrate, "
         "closed balance, whole-cycle measurement window. No historical inference.", fontsize=8.5, color="#555555")
fig.tight_layout(rect=[0, 0.05, 1, 0.92])
fig.savefig(HERE / "figure.png", facecolor="white"); fig.savefig(HERE / "figure.svg", facecolor="white")
print("wrote figure.png/.svg (images hosted outside the PR diff)")

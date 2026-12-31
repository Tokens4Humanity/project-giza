"""Draws img/result.png from results.json, results-base-0.5.json and results-base-2.json."""
import json, os
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt

import layout as L

INK, MUTED, PAPER, RULE = "#0b0b0b", "#52514e", "#fcfcfb", "#c3c2b7"
BLUE, RED, GREY, PALE = "#184f95", "#e34948", "#8d8c85", "#86b6ef"
plt.rcParams.update({"font.family": "DejaVu Sans", "text.color": INK, "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": MUTED, "axes.edgecolor": RULE, "font.size": 10})
ROUNDS = (("", "Crews leave the base at once (flawed round)", "the plan: model asked for 55 loads"), ("-base-0.5", "Half a minute at the base", "second round: model asked for the best it saw"), ("-base-2", "Two minutes at the base", "second round: model asked for the best it saw"))
SERIES = (("equal spacing", GREY, "D", lambda r: r["equal spacing"]), ("random search", PALE, "o", lambda r: float(np.median(r["random"]))),
          ("cross-entropy search", BLUE, "s", lambda r: float(np.median(r["cross-entropy"]))), ("diffusion model", RED, "^", lambda r: float(np.median(r["diffusion"]))))
fig, axes = plt.subplots(1, 3, figsize=(16.5, 7.4), facecolor=PAPER, sharey=True, gridspec_kw={"wspace": 0.06, "left": 0.115, "right": 0.985, "top": 0.8, "bottom": 0.1})
for ax, (tag, title, note) in zip(axes, ROUNDS):
    rows = json.load(open(os.path.join(L.HERE, "results%s.json" % tag)))
    ax.set_facecolor(PAPER)
    for i, row in enumerate(rows):
        y = len(rows) - 1 - i
        values = [value(row) for _, _, _, value in SERIES]
        shown = [v for v in values if v > 0]
        ax.plot([min(shown), max(shown)], [y, y], color=RULE, lw=2.5, zorder=1, solid_capstyle="round")
        for j, ((name, colour, mark, _), v) in enumerate(zip(SERIES, values)):
            if v > 0:
                ax.scatter([v], [y + (1.5 - j) * 0.13], s=120, marker=mark, color=colour, zorder=3 if name != "equal spacing" else 2, edgecolor=PAPER, linewidth=1.3, label=name if i == 0 else None)
            else:
                ax.text(22.5, y - 0.33, "diffusion: no valid layout", fontsize=8.5, color=RED, va="center")
        if i % 2 == 1 and i < len(rows) - 1:
            ax.axhline(y - 0.5, color=RULE, lw=0.6)
    ax.set(xlim=(22, 53), ylim=(-0.7, len(rows) - 0.4))
    ax.set_title(title, loc="left", fontsize=13, color=INK, pad=22)
    ax.text(0, 1.012, note, transform=ax.transAxes, fontsize=9.5, color=MUTED)
    ax.tick_params(length=0); ax.grid(axis="x", color=RULE, lw=0.5, alpha=0.6); ax.set_axisbelow(True)
    for side in ("top", "right", "left"): ax.spines[side].set_visible(False)
    ax.set_xlabel("best score among 400 layouts, median of 3 seeds")
rows = json.load(open(os.path.join(L.HERE, "results.json")))
axes[0].set_yticks(range(len(rows)), ["%d bays · %s" % (r["bays"], "loaded first" if r["rule"] == "loaded-priority" else "alternate") for r in rows][::-1])
handles, labels = axes[1].get_legend_handles_labels()
fig.legend(handles, labels, loc="upper left", bbox_to_anchor=(0.11, 0.905), ncol=4, frameon=False, fontsize=10.5, handletextpad=0.2, columnspacing=1.8)
fig.suptitle("With a turnaround at the base, a diffusion model places passing bays about as well as a plain search, never clearly better", x=0.02, y=0.975, ha="left", fontsize=15, fontweight="bold", color=INK)
fig.text(0.02, 0.925, "One hauling lane to 73.3 m, one shift, 8 crews, a load every 8 minutes (issue 14). Score: fewest loads delivered in four runs, most possible 55. Simulated only.", fontsize=11.5, color=MUTED)
fig.savefig(os.path.join(L.HERE, "img/result.png"), dpi=110, bbox_inches="tight", facecolor=fig.get_facecolor())

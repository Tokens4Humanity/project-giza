"""Draws img/result.png from the result and work files of tests.py. The counts are those of the second version and the third step (PROTOCOL-v2.md, PROTOCOL-v3.md)."""
import json, os, re
import numpy as np
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap

import common as C

INK, MUTED, PAPER, RULE = "#0b0b0b", "#52514e", "#fcfcfb", "#c3c2b7"
BLUE, RED = "#184f95", "#e34948"
plt.rcParams.update({"font.family": "DejaVu Sans", "text.color": INK, "axes.labelcolor": MUTED, "xtick.color": MUTED, "ytick.color": MUTED, "axes.edgecolor": RULE, "font.size": 10})
seq = LinearSegmentedColormap.from_list("s", ["#f0efec", "#86b6ef", BLUE])
warm = LinearSegmentedColormap.from_list("w", ["#f0efec", "#f0a3a2", RED])
ink = LinearSegmentedColormap.from_list("k", ["#f0efec", INK])
_, A, W = C.operator()
visible = np.sqrt((A * A * W).sum(1)).reshape(C.ROWS, C.COLS)
load = lambda n: np.load(os.path.join(C.HERE, "work-%s.npz" % n))
result = lambda n: json.load(open(os.path.join(C.HERE, "result-%s.json" % n)))["images"]
cut = json.load(open(os.path.join(C.HERE, "tuning.json")))["chosen"]["cut"]
t0, t1, t2, t5, t6, t4 = (result(n) for n in ("t0-v2", "t1-v2", "t2-v2", "t5-v2", "t6-v2", "t4-v2"))


def total(rows, who, key):
    return sum(r[who][key] for r in rows)


def found(rows, who):
    return 100 * total(rows, who, "found of those") / total(rows, who, "true cells with signal")


def false(rows, who):
    return 100 * total(rows, who, "claimed and false") / total(rows, who, "claimed")


def strip(ax, grid, cmap, top=1.0, faces=False):
    ax.imshow(grid, origin="lower", cmap=cmap, vmin=0, vmax=top, aspect="auto", extent=[0, C.COLS, C.Z0, C.Z0 + C.DZ * C.ROWS], interpolation="nearest")
    for k in range(1, 4): ax.axvline(k * C.PER_FACE, color=PAPER, lw=2.5)
    ax.set_xticks([8, 24, 40, 56], ["North", "East", "South", "West"] if faces else [""] * 4); ax.set_yticks([50, 80, 110]); ax.tick_params(length=0, labelsize=8.5)
    for side in ax.spines.values(): side.set_visible(False)


def bars(ax, title, groups, top, foot):
    """Groups of bars. groups: (name, [(value, colour, text, hollow), ...])."""
    ax.set_title(title, loc="left", fontsize=10.5, color=INK); ax.set_facecolor("none")
    y, ticks = 0.0, []
    for name, rows in groups:
        start = y
        for value, colour, text, hollow in rows:
            ax.barh(y, value, 0.36, color="none" if hollow else colour, edgecolor=colour, lw=1)
            ax.plot([0, 0], [y - 0.18, y + 0.18], color=colour, lw=2.5, solid_capstyle="butt")
            ax.text(value + 0.02 * top, y, text, va="center", fontsize=9, color=colour)
            y -= 0.42
        ax.text(-0.02 * top, (start + y + 0.42) / 2, name, va="center", ha="right", fontsize=9.5, color=INK, linespacing=1.3)
        y -= 0.42
    ax.set_xlim(0, top * 1.65); ax.set_ylim(y + 0.5, 0.35); ax.set_xticks([]); ax.set_yticks([])
    for side in ax.spines.values(): side.set_visible(False)
    ax.text(0, -0.03, foot, transform=ax.transAxes, va="top", fontsize=9, color=MUTED, linespacing=1.4)


def middle(rows):
    """The image whose share of true cells found is the median of its test."""
    share = [r["diffusion"]["found of those"] / max(r["diffusion"]["true cells with signal"], 1) for r in rows]
    return int(np.argsort(share)[len(share) // 2])


def worst(rows):
    """The noise image with the most single samples that hold a tunnel."""
    return int(np.argmax([r["samples with a claimed tunnel"] for r in rows]))


def single(rows):
    return "%d of %d" % (sum(r["samples with a claimed tunnel"] for r in rows), sum(r["samples"] for r in rows))


mean_cells = lambda rows: total(rows, "baseline", "claimed") / len(rows)
# The reviewer's rerun of the baseline, told that the error is 1.61 times wider (fair_baseline.py).
fair = open(os.path.join(C.HERE, "fair-baseline.out")).read()
told_tunnels, told_cells = map(int, re.search(r"tunnels in (\d+) of 40; cells (\d+)", fair).groups())
told_real = int(re.search(r"t4 real, told cells (\d+)", fair).group(1))
UNTOLD = "no learned prior, not told that the error is wider: cells claimed"
examples = [
    ("t0-v2", "A tunnel of a kind it was trained on, simulated noise", middle(t0), "no learned prior: cells claimed"),
    ("t6-v2", "A tunnel of a trained kind, noise as loud as the real images: failed, %.0f%% found" % found(t6, "diffusion"), middle(t6), UNTOLD),
    ("t2-v2", "A switchback, a kind it never saw: failed, %.0f%% found" % found(t2, "diffusion"), middle(t2), "no learned prior: cells claimed"),
    ("t1-v2", "No tunnel, noise only (the image with most single samples that hold a tunnel)", worst(t1), "no learned prior: cells claimed"),
    ("t5-v2", "No tunnel, noise as loud as the real images (same choice of image)", worst(t5), UNTOLD),
    ("t4-v2", "The published images, rim removed", 0, "no learned prior, not told: %d cells here, %.0f on such noise. Told: %d and %.0f" % (t4[0]["baseline"]["claimed"], mean_cells(t5), told_real, told_cells / len(t5))),
]
ratios = [1.55] + [1] * len(examples)
fig = plt.figure(figsize=(16.5, 2.2 + 2.0 * sum(ratios)), facecolor=PAPER)
box = dict(hspace=0.78, top=1 - 1.45 / fig.get_figheight(), bottom=0.035, height_ratios=ratios)
grid = fig.add_gridspec(len(ratios), 3, wspace=0.07, left=0.045, right=0.985, **box)
ax = fig.add_subplot(grid[0, 0]); strip(ax, visible, ink, 4.0, True)
ax.set_title("What the two detectors can see: signal of one cell of tunnel, in errors (white 0, black 4)", loc="left", fontsize=10.5, color=INK); ax.set_ylabel("height, m")
top = fig.add_gridspec(len(ratios), 2, wspace=0.42, left=0.445, right=0.985, **box)
truth = load("t0-v2")
whole = 100 * ((truth["truth"] > 0.5) & (truth["share"] > 0.5)).sum() / (truth["truth"] > 0.5).sum()
pair = lambda model, base, text, other="no learned prior": [(model, BLUE, "%s   diffusion model" % text(model), False), (base, RED, "%s   %s" % (text(base), other), False)]
pct = lambda v: "%.0f%%" % v
bars(fig.add_subplot(top[0, 0]), "Simulated tunnels of the trained kinds, %d new images each" % len(t0), [
    ("simulated noise:\ncells found", pair(found(t0, "diffusion"), found(t0, "baseline"), pct)),
    ("claimed cells\nthat are false", pair(false(t0, "diffusion"), false(t0, "baseline"), pct)),
    ("loud noise: cells\nfound (rule: 50%)", pair(found(t6, "diffusion"), found(t6, "baseline"), pct, "no learned prior, told")),
    ("claimed cells\nthat are false", pair(false(t6, "diffusion"), false(t6, "baseline"), pct, "no learned prior, told")),
], 100, "Found: of the true cells the detectors see at 1 error or more. Of all\ntrue cells the model finds %.0f%% under simulated noise. Loud: as loud\nas the real images. Told: told that the error is 1.61 times wider." % whole)
count = lambda rows, key: sum(bool(r[key]) for r in rows)
of = lambda v: "%d of %d" % (v, len(t1))
bars(fig.add_subplot(top[0, 1]), "Noise only: answers with an invented tunnel, of %d images" % len(t1), [
    ("simulated\nnoise", pair(count(t1, "answer claims a tunnel"), count(t1, "baseline claims a tunnel"), of)),
    ("noise as loud as\nthe real images", pair(count(t5, "answer claims a tunnel"), told_tunnels, of, "no learned prior, told")
     + [(count(t5, "baseline claims a tunnel"), RED, "%s   not told" % of(count(t5, "baseline claims a tunnel")), True)]),
], len(t1), "Single samples of the model do hold invented tunnels: %s and\n%s. The answer is the cells that more than half of the 16 samples\nof an image claim. Samples drawn with no image would pass this too." % (single(t1), single(t5)))
for i, (name, title, k, base_label) in enumerate(examples, 1):
    work = load(name); real = name.startswith("t4")
    panels = [(work["truth"][k], ink, "what is there"), (work["share"][k], seq, "diffusion model: share of %d samples that claim each cell" % result(name)[k]["samples"]), ((work["base"][k] > cut).astype(float), warm, base_label)]
    for j, (g, cmap, label) in enumerate(panels):
        ax = fig.add_subplot(grid[i, j]); strip(ax, g, cmap, 1.0, i == len(examples))
        if real and j == 0:
            ax.clear(); ax.axis("off")
            ax.text(0.0, 0.5, "Nobody knows what is there. Answer of the model: %d cells above half,\nno tunnel (a tunnel is 4 or more joined cells). %d of %d single samples\nhold one. Under noise this loud the model found under half of a true\ntunnel, so this empty answer says nothing about what is there." % (
                t4[0]["diffusion"]["claimed"], t4[0]["samples with a claimed tunnel"], t4[0]["samples"]), transform=ax.transAxes, va="center", fontsize=10, color=MUTED, linespacing=1.5)
        if j == 0:
            ax.set_title(title, loc="left", fontsize=10.5, color=INK, fontweight="bold", pad=17)
            if not real: ax.text(0, 1.035, label, transform=ax.transAxes, fontsize=9.5, color=MUTED, va="bottom")
        else:
            ax.set_title(label, loc="left", fontsize=9.5, color=MUTED); ax.set_yticklabels([])
edge = 1 / fig.get_figheight()
fig.suptitle("No invented tunnel in 80 noise images, but under half of a true tunnel found under loud noise (42%) and of an unseen kind (47%): both tests failed", x=0.045, y=1 - 0.3 * edge, ha="left", fontsize=13, fontweight="bold", color=INK)
fig.text(0.045, 1 - 0.7 * edge, "So its empty answer on the published images is not informative. The first version read single samples and failed its own test; the rule of agreement was written after that result.", fontsize=11, color=MUTED)
fig.text(0.045, 1 - 0.95 * edge, "Cells 10 m behind the four faces of Khufu's pyramid, 50 to 110 m high, unrolled. Simulated tunnels and noise, except the last row. Not evidence for or against any real void.", fontsize=11, color=MUTED)
fig.savefig(os.path.join(C.HERE, "img/result.png"), dpi=110, bbox_inches="tight", facecolor=fig.get_facecolor())

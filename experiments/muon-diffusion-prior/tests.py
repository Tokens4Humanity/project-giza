"""The tuning run and the five tests of PROTOCOL.md. Usage: python tests.py tune | t0 | t1 | t2 | t3 | t4 | prior

`python tests.py tune 10 30` tries further step sizes on the tuning set and keeps the best of all tried.
"""
import json, os, sys
import numpy as np
import torch
from scipy.ndimage import label

import common as C
import diffusion as D
import stress

RAW, A, W = C.operator()
VISIBLE = np.sqrt((A * A * W).sum(1)).reshape(C.ROWS, C.COLS)
GRAM = (A * W) @ A.T
RATE = 1 / np.linalg.eigvalsh(GRAM)[-1]
TA, TW = torch.tensor(A), torch.tensor(W)
SAMPLES, IMAGES, WIDEN = 16, 40, 1.55
# Second version (PROTOCOL-v2.md): new seeds, the real-image error widened to match the real scatter.
V2 = bool(os.environ.get("V2"))
SHIFT, TAG, REAL = (4000, "-v2", 1.61) if V2 else (0, "", WIDEN)
STEPS = (0.1, 0.3, 1.0, 3.0)
PENALTIES, CUTS = (0.3, 1.0, 3.0, 10.0), (0.1, 0.3, 0.5)


def size(grid):
    """Size of the image of an interior, in errors."""
    return float(np.sqrt((((grid.ravel() @ A) ** 2) * W).sum()))


def image(grid, seed):
    """The image of an interior with counting noise and grey-scale clipping, as a row of bins."""
    seen = stress.pseudo(C.split(grid.ravel() @ RAW), seed)
    return np.concatenate([seen[d.name].ravel() for d in C.T.D]).astype(np.float32)


def draw(kind, seed):
    """One interior for a test. The generator is run until the interior meets the rule of its test."""
    rng = np.random.default_rng(seed)
    while True:
        grid = C.switchback(rng) if kind == "switchback" else C.interior(rng)
        big = size(grid)
        if (kind == "hidden" and 0 < big < 1 and grid.max() > 0.5) or (kind != "hidden" and big >= 8):
            return grid


def tunnels(claimed):
    """Number of connected groups of 4 or more claimed cells, around the pyramid."""
    marks, count = label(np.concatenate([claimed, claimed], 1), np.ones((3, 3)))
    seen = set()
    for k in range(1, count + 1):
        rows, cols = np.nonzero(marks == k)
        cells = frozenset(zip(rows.tolist(), (cols % C.COLS).tolist()))
        if len(cells) >= 4:
            seen.add(cells)
    return len({min(c) for c in seen})


def near(truth):
    """True cells and their neighbours, around the pyramid."""
    out = truth.copy()
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            moved = np.roll(truth, dc, 1)
            if dr:
                moved = np.roll(moved, dr, 0)
                moved[0 if dr > 0 else -1] = False
            out |= moved
    return out


def judge(share, grid):
    """Scores one answer. share: for each cell, the share of samples that claim it, or 0 and 1 for the baseline."""
    truth, found = grid > 0.5, share > 0.5
    signal = truth & (VISIBLE >= 1)
    return {
        "true cells with signal": int(signal.sum()),
        "found of those": int((found & signal).sum()),
        "claimed": int(found.sum()),
        "claimed and false": int((found & ~truth).sum()),
        "claimed and not next to a true cell": int((found & ~near(truth)).sum()),
    }


def posterior(net, grids, ys, step, widen=1.0, samples=SAMPLES, chunk=160, keep=None):
    """Samples for each image. Returns images x samples x rows x columns. With `keep`, finished chunks are kept on disk, so a stopped run resumes."""
    ys = torch.tensor(np.repeat(ys, samples, 0))
    out = []
    for at in range(0, len(ys), chunk):
        path = os.path.join(C.HERE, "part-%s-%d.npy" % (keep, at))
        if keep and os.path.exists(path):
            out.append(np.load(path))
            continue
        out.append(D.sample(net, len(ys[at:at + chunk]), 7 + at, TA, TW / widen**2, ys[at:at + chunk], step))
        if keep:
            np.save(path, out[-1])
            print(keep, "samples done:", at + len(out[-1]), flush=True)
    return np.concatenate(out).reshape(len(grids), samples, C.ROWS, C.COLS)


def baseline(y, penalty, rounds=400):
    """Non-negative least squares with a sparsity penalty, by accelerated projected gradient. No learned prior."""
    b = (A * W) @ y
    x = z = np.zeros(len(A), np.float32)
    t = 1.0
    for _ in range(rounds):
        new = np.clip(z - RATE * (GRAM @ z - b + penalty), 0, 1)
        t_new = (1 + np.sqrt(1 + 4 * t * t)) / 2
        z, x, t = new + (t - 1) / t_new * (new - x), new, t_new
    return x.reshape(C.ROWS, C.COLS)


def score(rows):
    """Share of true cells found minus share of claimed cells that are false."""
    found = sum(r["found of those"] for r in rows) / max(sum(r["true cells with signal"] for r in rows), 1)
    false = sum(r["claimed and false"] for r in rows) / max(sum(r["claimed"] for r in rows), 1)
    return found - false, found, false


def chosen():
    return json.load(open(os.path.join(C.HERE, "tuning.json")))["chosen"]


def run(name):
    net = D.load()
    if name == "prior":
        g = np.concatenate([D.sample(net, 160, 50 + k) for k in range(4)])
        out = {"samples": len(g), "with a claimed tunnel": int(sum(tunnels(x > 0.5) > 0 for x in g)), "claimed cells per sample": float((g > 0.5).sum((1, 2)).mean()),
               "share of samples that claim a cell, by row": (g > 0.5).mean((0, 2)).round(4).tolist(), "by face": [(g[:, :, f * 16:(f + 1) * 16] > 0.5).mean().round(4).item() for f in range(4)]}
    elif name == "tune":
        grids = [draw("trained", 1000 + k) for k in range(20)]
        ys = np.stack([image(g, 1000 + k) for k, g in enumerate(grids)])
        out = {"diffusion": {}, "baseline": {}}
        extra = [float(v) for v in sys.argv[2:]]
        if extra:
            out = json.load(open(os.path.join(C.HERE, "tuning.json")))
        for step in extra or STEPS:
            post = posterior(net, grids, ys, step, samples=8)
            out["diffusion"][str(step)] = score([judge((p > 0.5).mean(0), g) for p, g in zip(post, grids)])
            print("step", step, out["diffusion"][str(step)], flush=True)
        for penalty in () if extra else PENALTIES:
            xs = [baseline(y, penalty) for y in ys]
            for cut in CUTS:
                out["baseline"]["%s %s" % (penalty, cut)] = score([judge((x > cut).astype(float), g) for x, g in zip(xs, grids)])
        best = max(out["diffusion"], key=lambda k: out["diffusion"][k][0])
        base = max(out["baseline"], key=lambda k: out["baseline"][k][0])
        out["chosen"] = {"step": float(best), "penalty": float(base.split()[0]), "cut": float(base.split()[1])}
    else:
        pick = chosen()
        if name == "t4":
            grids = [np.zeros((C.ROWS, C.COLS), np.float32)]
            ys = np.concatenate([C.T.HP[d.name].ravel() for d in C.T.D]).astype(np.float32)[None]
            post = posterior(net, grids, ys, pick["step"], REAL, samples=64, keep=("t4-rim" if os.environ.get("KEEP_RIM") else "t4") + TAG)
        else:
            kind, base_seed = {"t0": ("trained", 2000), "t1": ("empty", 3000), "t2": ("switchback", 4000), "t3": ("hidden", 5000), "t5": ("empty", 6000), "t6": ("trained", 7000)}[name]
            base_seed += SHIFT
            loud = REAL if name in ("t5", "t6") else 1.0  # t5: noise only, at the scatter of the real images; t6: tunnels under that noise
            grids = [np.zeros((C.ROWS, C.COLS), np.float32) if kind == "empty" else draw(kind, base_seed + k) for k in range(IMAGES)]
            ys = np.stack([image(g, base_seed + k) for k, g in enumerate(grids)]) * loud
            if name == "t6":  # PROTOCOL-v3.md: a second, independent draw of noise brings the scatter to 1.61
                zero = np.zeros((C.ROWS, C.COLS), np.float32)
                ys = np.stack([image(g, base_seed + k) + np.sqrt(REAL ** 2 - 1) * image(zero, base_seed + 500 + k) for k, g in enumerate(grids)]).astype(np.float32)
            post = posterior(net, grids, ys, pick["step"], loud, keep=name + TAG)
        out = {"images": []}
        for g, y, p in zip(grids, ys, post):
            share = (p > 0.5).mean(0)
            answer = share > 0.5
            x = baseline(y, pick["penalty"] * (REAL ** 2 if name == "t6" else 1.0)) > pick["cut"]  # t6: the baseline is told the wider error
            out["images"].append({
                "size of the image in errors": size(g),
                "diffusion": judge(share, g), "baseline": judge(x.astype(float), g),
                "samples with a claimed tunnel": int(sum(tunnels(s > 0.5) > 0 for s in p)), "samples": len(p),
                "baseline claims a tunnel": bool(tunnels(x) > 0),
                "answer claims a tunnel": bool(tunnels(answer) > 0), "largest share on a cell": float(share.max()),
                "claimed cells by face, diffusion": [int((share[:, f * 16:(f + 1) * 16] > 0.5).sum()) for f in range(4)],
            })
        np.savez_compressed(os.path.join(C.HERE, "work-%s%s%s.npz" % (name, "-rim" if os.environ.get("KEEP_RIM") else "", TAG)), truth=np.array(grids), share=(post > 0.5).mean(1), base=np.array([baseline(y, pick["penalty"]) for y in ys]))
    path = os.path.join(C.HERE, "%s%s%s.json" % ("tuning" if name == "tune" else "result-" + name, "-rim" if os.environ.get("KEEP_RIM") else "", TAG if name != "tune" else ""))
    json.dump(out, open(path, "w"), indent=1)
    print(name, "written", flush=True)


if __name__ == "__main__":
    torch.manual_seed(0)
    run(sys.argv[1])

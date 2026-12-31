"""Exploratory, written after the tests were opened: why T2 is missed on the north face, and how T6 depends on signal.

python by_face.py > by-face.out   reads work-*.npz and result-*.json, seconds
python by_face.py rerun           samples the first-version T2 images again with the noise scaled so that
                                  the two faces swap their signal strength; needs model.pt, writes work-t2-swap.npz
"""
import json, os, sys
import numpy as np

import common as C

HERE = C.HERE
QUIET = 0.67  # north image size / east image size, 10.4 / 15.5 errors
A, W = C.operator()[1:]
VISIBLE = np.sqrt((A * A * W).sum(1)).reshape(C.ROWS, C.COLS)
SEEN = VISIBLE >= 1
EDGES = (1, 1.5, 2, 2.5, 3, 9)


def load(name):
    pack = np.load(os.path.join(HERE, "work-%s.npz" % name))
    rows = json.load(open(os.path.join(HERE, "result-%s.json" % name)))["images"]
    return pack["truth"] > 0.5, pack["share"], pack["base"] > json.load(open(os.path.join(HERE, "tuning.json")))["chosen"]["cut"], rows


def face_of(truth):
    return int(np.argmax([truth[:, f * 16:(f + 1) * 16].sum() for f in range(4)]))


def pct(a, b):
    return "%5.1f%% (%d of %d)" % (100 * a / b, a, b) if b else "    none"


def cells(names):
    """One row for each true cell with signal: test, image, face, strength in errors, share of samples, found by the answer, found by the baseline, image size."""
    out = []
    for name in names:
        truth, share, base, rows = load(name)
        for i, t in enumerate(truth):
            for r, c in zip(*np.nonzero(t & SEEN)):
                out.append((names.index(name), i, c // 16, VISIBLE[r, c], share[i, r, c], share[i, r, c] > 0.5, base[i, r, c], rows[i]["size of the image in errors"]))
    return np.array(out, float)


def by_strength(table, faces, col):
    for lo, hi in zip(EDGES, EDGES[1:]):
        line = "    cell signal %.1f to %.1f errors:" % (lo, hi)
        for f in faces:
            pick = (table[:, 2] == f) & (table[:, 3] >= lo) & (table[:, 3] < hi)
            line += "  %s %s" % (C.FACES[f], pct(table[pick, col].sum(), pick.sum()))
        print(line)


def matched(table, col):
    """North found share if each north cell were found as often as east cells of the same strength (bins of 0.25 errors)."""
    north, east = table[table[:, 2] == 0], table[table[:, 2] == 1]
    total = used = 0
    for lo in np.arange(1, 5, 0.25):
        n = ((north[:, 3] >= lo) & (north[:, 3] < lo + 0.25)).sum()
        e = east[(east[:, 3] >= lo) & (east[:, 3] < lo + 0.25), col]
        if n and len(e):
            total, used = total + n * e.mean(), used + n
    return total / used, used, len(north)


def t2():
    print("T2, switchbacks, both versions together (80 images). Exploratory: done after the tests were opened.\n")
    names = ["t2", "t2-v2"]
    table = cells(names)
    print("1. Share of true cells with signal that are found, by face")
    for which, label in ((None, "both versions"), (0, "first version"), (1, "second version")):
        for f in (0, 1):
            pick = (table[:, 2] == f) & ((table[:, 0] == which) if which is not None else True)
            images = len({(a, b) for a, b in table[pick, :2]})
            print("  %-14s %s, %d images: diffusion %s, baseline %s" % (label, C.FACES[f], images, pct(table[pick, 5].sum(), pick.sum()), pct(table[pick, 6].sum(), pick.sum())))
    print("\n2. What differs between the faces")
    info = {0: [], 1: []}
    for name in names:
        truth, share, base, rows = load(name)
        for t, s, b, r in zip(truth, share, base, rows):
            info[face_of(t)].append((t.sum(), (t & SEEN).sum(), r["size of the image in errors"], np.nonzero(t)[0].mean(), (s > 0.5).sum(), ((s > 0.5) & ~t).sum(), b.sum(), (b & ~t).sum()))
    for f in (0, 1):
        v = np.array(info[f], float)
        print("  %s: true cells an image %.1f, of them with signal %.1f (%.0f%%); mean row of the tunnel %.1f; image size %.1f errors (%.1f to %.1f); mean signal of a visible true cell %.2f errors" % (
            C.FACES[f], v[:, 0].mean(), v[:, 1].mean(), 100 * v[:, 1].sum() / v[:, 0].sum(), v[:, 3].mean(), v[:, 2].mean(), v[:, 2].min(), v[:, 2].max(), table[table[:, 2] == f, 3].mean()))
        print("     claimed cells false: diffusion %s, baseline %s; a single sample holds %.1f%% of the visible true cells" % (pct(v[:, 5].sum(), v[:, 4].sum()), pct(v[:, 7].sum(), v[:, 6].sum()), 100 * table[table[:, 2] == f, 4].mean()))
    print("  cells of the grid with signal, by face N E S W: %s; their mean signal in errors: %s" % (
        [round(float(SEEN[:, f * 16:(f + 1) * 16].mean()), 2) for f in range(4)], [round(float(VISIBLE[:, f * 16:(f + 1) * 16][SEEN[:, f * 16:(f + 1) * 16]].mean()), 2) for f in range(4)]))
    print("  cells with signal in columns 9 to 11 of the 16 of a face, rows 9 to 23: north %d of 45, east %d of 45" % (SEEN[9:, 9:12].sum(), SEEN[9:, 25:28].sum()))
    rng, grid = np.random.default_rng(0), np.zeros((C.ROWS, C.COLS))
    for _ in range(20000):
        grid += C.interior(rng) > 0.5
    print("  training: tunnel cells by face N E S W in the first 20,000 layouts of the training stream: %s" % [round(float(grid[:, f * 16:(f + 1) * 16].sum() / grid.sum()), 3) for f in range(4)])
    print("  samples with no image: share of cells claimed by face N E S W: %s (result-prior.json)" % json.load(open(os.path.join(HERE, "result-prior.json")))["by face"])

    print("\n3. Found share by the signal of the cell")
    print("  diffusion:")
    by_strength(table, (0, 1), 5)
    print("  baseline:")
    by_strength(table, (0, 1), 6)
    for col, who in ((5, "diffusion"), (6, "baseline")):
        north, east = (table[table[:, 2] == f, col].mean() for f in (0, 1))
        want, used, of = matched(table, col)
        print("  %s: north %.1f%%, east %.1f%%. North cells found as often as east cells of the same signal would give %.1f%% (%d of %d north cells have east cells of their signal): the signal of the cells accounts for %.0f of the %.0f points" % (
            who, 100 * north, 100 * east, 100 * want, used, of, 100 * (east - want), 100 * (east - north)))

    print("\n4. Found share by the size of the image, within each face (thirds)")
    for f in (0, 1):
        sizes = sorted({(a, b, s) for a, b, s in table[table[:, 2] == f][:, [0, 1, 7]]}, key=lambda v: v[2])
        for third in np.array_split(np.arange(len(sizes)), 3):
            keys = {sizes[k][:2] for k in third}
            pick = np.array([(a, b) in keys for a, b in table[:, :2]]) & (table[:, 2] == f)
            print("  %s %d images of %.1f to %.1f errors: diffusion %s, baseline %s" % (C.FACES[f], len(third), sizes[third[0]][2], sizes[third[-1]][2], pct(table[pick, 5].sum(), pick.sum()), pct(table[pick, 6].sum(), pick.sum())))

    print("\n5. The trained kinds (T0, both versions): is the north face itself hard?")
    zero = cells(["t0", "t0-v2"])
    for f in range(4):
        pick = zero[:, 2] == f
        print("  %s: diffusion %s, baseline %s" % (C.FACES[f], pct(zero[pick, 5].sum(), pick.sum()), pct(zero[pick, 6].sum(), pick.sum())))
    print("  diffusion, by the signal of the cell:")
    by_strength(zero, (0, 1), 5)
    faint = zero[zero[:, 7] <= max(table[table[:, 2] == 0, 7])]
    print("  T0 images no larger than the largest north switchback (%.1f errors): %d images, diffusion %s" % (max(table[table[:, 2] == 0, 7]), len({(a, b) for a, b in faint[:, :2]}), pct(faint[:, 5].sum(), len(faint))))

    path = os.path.join(HERE, "work-t2-swap.npz")
    if os.path.exists(path):
        pack = np.load(path)
        truth, share, base, rows = load("t2")
        print("\n6. First-version T2 images sampled again with the noise scaled (by_face.py rerun). Same interiors and noise draws, other sampler seeds.")
        print("   North with noise times %.2f has the image size of the east; east with noise times %.2f that of the north. Both methods are told." % (QUIET, 1 / QUIET))
        for f, scale in ((0, QUIET), (1, 1 / QUIET)):
            mine = [i for i, t in enumerate(truth) if face_of(t) == f]
            sig = truth[mine] & SEEN
            size = np.mean([rows[i]["size of the image in errors"] for i in mine])
            print("  %s, %d images: image size %.1f -> %.1f errors; diffusion %s -> %s; baseline %s -> %s; diffusion claimed cells false %s -> %s" % (
                C.FACES[f], len(mine), size, size / scale, pct(((share[mine] > 0.5) & sig).sum(), sig.sum()), pct(((pack["share"][mine] > 0.5) & sig).sum(), sig.sum()),
                pct((base[mine] & sig).sum(), sig.sum()), pct((pack["base"][mine] & sig).sum(), sig.sum()),
                pct(((share[mine] > 0.5) & ~truth[mine]).sum(), (share[mine] > 0.5).sum()), pct(((pack["share"][mine] > 0.5) & ~truth[mine]).sum(), (pack["share"][mine] > 0.5).sum())))
        if "control" in pack.files:
            mine = pack["control_images"]
            sig = truth[mine] & SEEN
            print("  control, the first %d north images with the noise unchanged and the new sampler seed: diffusion %s -> %s" % (len(mine), pct(((share[mine] > 0.5) & sig).sum(), sig.sum()), pct(((pack["control"] > 0.5) & sig).sum(), sig.sum())))


def t6():
    truth, share, base, rows = load("t6-v2")
    print("\n\nT6, tunnels under noise 1.61 times wider. Exploratory.\n")
    print("A cell 'has signal' at 1 error of the simulated noise. Under the T6 noise that is %.2f of an error." % (1 / 1.61))
    order = np.argsort([r["size of the image in errors"] for r in rows])
    for label, pick in (("ten faintest images", order[:10]), ("twenty in between", order[10:30]), ("ten strongest images", order[-10:])):
        sizes = [rows[i]["size of the image in errors"] for i in pick]
        print("  %-21s %.1f to %.1f errors: diffusion %s, told baseline %s; empty answers %d" % (label, min(sizes), max(sizes),
              pct(sum(rows[i]["diffusion"]["found of those"] for i in pick), sum(rows[i]["diffusion"]["true cells with signal"] for i in pick)),
              pct(sum(rows[i]["baseline"]["found of those"] for i in pick), sum(rows[i]["baseline"]["true cells with signal"] for i in pick)), sum(rows[i]["diffusion"]["claimed"] == 0 for i in pick)))
    for cut in (1.0, 1.61):
        sig = truth & (VISIBLE >= cut)
        each = [(f & s).sum() / s.sum() for f, s in zip(share > 0.5, sig) if s.sum()]
        print("  'signal' from %.2f simulated errors: diffusion %s over all images together, %.1f%% as the mean of %d images" % (cut, pct(((share > 0.5) & sig).sum(), sig.sum()), 100 * np.mean(each), len(each)))
    print("  summary.py asks for both numbers at one half or more. The verdict of T6 stands as written; the second line is not a rule of any protocol.")


def rerun():
    import torch
    import tests as T
    torch.set_num_threads(int(os.environ.get("THREADS", 4)))
    torch.manual_seed(0)
    net, pick = T.D.load(), T.chosen()
    grids = [T.draw("switchback", 4000 + k) for k in range(T.IMAGES)]
    ys = np.stack([T.image(g, 4000 + k) for k, g in enumerate(grids)])
    assert np.array_equal(np.array(grids) > 0.5, load("t2")[0])
    clean = np.stack([g.ravel() @ A for g in grids])
    share, base = np.zeros((T.IMAGES, C.ROWS, C.COLS)), np.zeros((T.IMAGES, C.ROWS, C.COLS), bool)
    north = [i for i, g in enumerate(grids) if face_of(g > 0.5) == 0]

    def sample(mine, scale, seed):
        y = (clean[mine] + scale * (ys[mine] - clean[mine])).astype(np.float32)
        out = []
        for at in range(0, len(mine), 5):  # finished parts are kept on disk, so a stopped run resumes
            path = os.path.join(HERE, "part-swap-%d.npy" % (seed + at))
            if not os.path.exists(path):
                part = torch.tensor(np.repeat(y[at:at + 5], T.SAMPLES, 0))
                np.save(path, T.D.sample(net, len(part), seed + at, T.TA, T.TW / scale ** 2, part, pick["step"]))
                print("scale %.2f: %d of %d images" % (scale, at + 5, len(mine)), flush=True)
            out.append(np.load(path).reshape(-1, T.SAMPLES, C.ROWS, C.COLS))
        return (np.concatenate(out) > 0.5).mean(1), np.array([T.baseline(v, pick["penalty"] * scale ** 2) > pick["cut"] for v in y])

    control = sample(north[:10], 1.0, 300)[0]
    for f, scale in ((0, QUIET), (1, 1 / QUIET)):
        mine = [i for i, g in enumerate(grids) if face_of(g > 0.5) == f]
        share[mine], base[mine] = sample(mine, scale, 100 + 100 * f)
    np.savez_compressed(os.path.join(HERE, "work-t2-swap.npz"), share=share, base=base, control=control, control_images=np.array(north[:10]))


if __name__ == "__main__":
    if sys.argv[1:] == ["rerun"]:
        rerun()
    else:
        t2()
        t6()

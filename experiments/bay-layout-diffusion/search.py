"""Random search, cross-entropy search and a diffusion model on the same layout problem. See PROTOCOL.md.

Usage: python search.py train   (scores the 20,000 training layouts)
       python search.py run     (the three methods, 8 cases, 3 seeds)
       python search.py searches (after review: the two plain searches again with the tie rule, positions saved)
       python search.py more    (not in the plan: other requests to the model, and the best layouts)
"""
import json, math, os, sys
from multiprocessing import Pool

import numpy as np

import layout as L

BUDGET, SEEDS, TRAIN = 400, 3, 5000
STEPS = 100
# Tie rule of the cross-entropy search: among layouts with the same score, the one drawn first in its round is kept.
# NumPy's default sort leaves that order to the CPU it runs on. ELITE_SORT=quicksort gives the old behaviour back.
ELITE_SORT = os.environ.get("ELITE_SORT", "stable")


def random_layouts(rng, k, count):
    out = []
    while len(out) < count:
        bays = np.sort(rng.uniform(L.APART, L.LENGTH - L.APART, k))
        if L.valid(bays.tolist()):
            out.append(bays)
    return np.array(out)


def scores(pool, layouts, rule):
    return np.array(pool.map(L.job, [(b.tolist(), rule) for b in layouts], 16))


def random_search(pool, rng, k, rule):
    lay = random_layouts(rng, k, BUDGET)
    return lay, scores(pool, lay, rule)


def cross_entropy(pool, rng, k, rule):
    lay = random_layouts(rng, k, 50)
    got = scores(pool, lay, rule)
    all_lay, all_got = [lay], [got]
    for _ in range(BUDGET // 50 - 1):
        best = lay[np.argsort(-got, kind=ELITE_SORT)[:10]]
        mean, spread = best.mean(0), np.maximum(best.std(0), 5.0)
        lay = []
        while len(lay) < 50:
            bays = np.sort(rng.normal(mean, spread))
            if L.valid(bays.tolist()):
                lay.append(bays)
        lay = np.array(lay)
        got = scores(pool, lay, rule)
        all_lay.append(lay); all_got.append(got)
    return np.concatenate(all_lay), np.concatenate(all_got)


def plain(pool, k, j, seed):
    """Random search, then the cross-entropy search on the same random stream, as in the plan."""
    rng = np.random.default_rng(1000 * k + 10 * j + seed)
    return random_search(pool, rng, k, L.RULES[j]), cross_entropy(pool, rng, k, L.RULES[j])


def first_best(lay, got):
    """The first layout drawn that has the best score, at full precision."""
    return lay[got.argmax()].astype(float).tolist()


def schedule():
    import torch
    t = torch.linspace(0, 1, STEPS + 1)
    bar = torch.cos((t + 0.008) / 1.008 * math.pi / 2) ** 2
    beta = (1 - bar[1:] / bar[:-1]).clamp(max=0.999)
    return beta, torch.cumprod(1 - beta, 0)


def network(k):
    import torch.nn as nn
    return nn.Sequential(nn.Linear(k + 4, 128), nn.SiLU(), nn.Linear(128, 128), nn.SiLU(), nn.Linear(128, 128), nn.SiLU(), nn.Linear(128, k))


def feed(net, x, t, rule, target, keep):
    """Noise predicted for layouts x at step t. rule: 0 or 1. target: score over 55. keep: 0 hides the target."""
    import torch
    return net(torch.cat([x, (t.float() / STEPS)[:, None], rule[:, None], (target * keep)[:, None], keep[:, None]], 1))


def train_model(k, lay, rule, got, seed):
    import torch
    torch.manual_seed(seed)
    beta, bar = schedule()
    net = network(k)
    opt = torch.optim.Adam(net.parameters(), 1e-3)
    x0 = torch.tensor(lay / L.LENGTH * 2 - 1, dtype=torch.float32)
    r, s = torch.tensor(rule, dtype=torch.float32), torch.tensor(got / 55, dtype=torch.float32)
    for _ in range(4000):
        i = torch.randint(0, len(x0), (256,))
        t = torch.randint(0, STEPS, (256,))
        noise = torch.randn(256, k)
        keep = (torch.rand(256) > 0.1).float()
        noisy = bar[t].sqrt()[:, None] * x0[i] + (1 - bar[t]).sqrt()[:, None] * noise
        loss = ((feed(net, noisy, t, r[i], s[i], keep) - noise) ** 2).mean()
        opt.zero_grad(); loss.backward(); opt.step()
    return net


def sample_model(net, k, rule, count, seed, target=1.0, guide=2.0):
    """Layouts asked to score `target` x 55, with classifier-free guidance."""
    import torch
    gen = torch.Generator().manual_seed(seed)
    beta, bar = schedule()
    x = torch.randn(count, k, generator=gen)
    r, s, one, zero = torch.full((count,), float(rule)), torch.full((count,), target), torch.ones(count), torch.zeros(count)
    with torch.no_grad():
        for i in reversed(range(STEPS)):
            t = torch.full((count,), i)
            eps = (1 + guide) * feed(net, x, t, r, s, one) - guide * feed(net, x, t, r, s, zero)
            prev = bar[i - 1] if i else torch.tensor(1.0)
            clean = ((x - (1 - bar[i]).sqrt() * eps) / bar[i].sqrt()).clamp(-1, 1)
            mean = (prev.sqrt() * beta[i] / (1 - bar[i])) * clean + ((1 - beta[i]).sqrt() * (1 - prev) / (1 - bar[i])) * x
            x = mean + ((beta[i] * (1 - prev) / (1 - bar[i])).sqrt() * torch.randn(count, k, generator=gen) if i else 0)
    return np.sort((x.numpy() + 1) / 2 * L.LENGTH, 1)


def training_set(pool):
    out = {}
    for k in (3, 4, 5, 6):
        rng = np.random.default_rng(100 + k)
        lay = random_layouts(rng, k, TRAIN)
        rule = np.arange(TRAIN) % 2
        got = np.zeros(TRAIN)
        for j in (0, 1):
            got[rule == j] = scores(pool, lay[rule == j], L.RULES[j])
        out[k] = (lay, rule, got)
        print("training layouts scored, K = %d: mean %.1f, best %d and %d" % (k, got.mean(), got[rule == 0].max(), got[rule == 1].max()), flush=True)
    np.savez_compressed(os.path.join(L.HERE, "training%s.npz" % L.TAG), **{"%s%d" % (n, k): v for k, t in out.items() for n, v in zip(("lay", "rule", "got"), t)})


def run(pool):
    data = np.load(os.path.join(L.HERE, "training%s.npz" % L.TAG))
    out = os.path.join(L.HERE, "results%s.json" % L.TAG)
    rows = json.load(open(out)) if L.TAG and os.path.exists(out) else []  # a stopped second-round run resumes
    for k in (3, 4, 5, 6):
        lay, rule, got = data["lay%d" % k], data["rule%d" % k], data["got%d" % k]
        if all(any(r["bays"] == k and r["rule"] == name for r in rows) for name in L.RULES):
            continue
        nets = [train_model(k, lay, rule, got, seed) for seed in range(SEEDS)]
        for j, name in enumerate(L.RULES):
            if any(r["bays"] == k and r["rule"] == name for r in rows):
                continue
            row = {"bays": k, "rule": name, "equal spacing": int(L.score(L.equal(k), name)), "best in the training set": int(got[rule == j].max()),
                   "random": [], "cross-entropy": [], "diffusion": [], "diffusion, mean of samples": [], "random, mean": [], "diffusion, share valid": [],
                   "best layouts, m": {"random": [], "cross-entropy": [], "diffusion": []}}
            for seed in range(SEEDS):
                (lay_a, a), (lay_b, b) = plain(pool, k, j, seed)
                lay_c = sample_model(nets[seed], k, j, BUDGET, seed, got[rule == j].max() / 55, 0.5 if L.TAG else 2.0) if L.TAG else sample_model(nets[seed], k, j, BUDGET, seed)
                c = scores(pool, lay_c, name)
                row["random"].append(int(a.max())); row["cross-entropy"].append(int(b.max())); row["diffusion"].append(int(c.max()))
                row["diffusion, mean of samples"].append(float(c.mean())); row["random, mean"].append(float(a.mean())); row["diffusion, share valid"].append(float((c > 0).mean()))
                for label, cand, s in (("random", lay_a, a), ("cross-entropy", lay_b, b), ("diffusion", lay_c, c)):
                    row["best layouts, m"][label].append(first_best(cand, s))
            rows.append(row)
            print(json.dumps(row), flush=True)
            json.dump(rows, open(out, "w"), indent=1)


def searches(pool):
    """After review. Runs the two plain searches again with the tie rule and saves the best layouts at full precision.
    The diffusion numbers stay as stored: the model is not trained again. A stopped run resumes."""
    out = os.path.join(L.HERE, "results%s.json" % L.TAG)
    rows = json.load(open(out))
    for row in rows:
        if "best layouts, m" in row:
            continue
        k, j = row["bays"], L.RULES.index(row["rule"])
        old, new, kept = row["cross-entropy"], [], {"random": [], "cross-entropy": []}
        for seed in range(SEEDS):
            (lay_a, a), (lay_b, b) = plain(pool, k, j, seed)
            assert int(a.max()) == row["random"][seed] and float(a.mean()) == row["random, mean"][seed], "the random search did not repeat"
            new.append(int(b.max()))
            kept["random"].append(first_best(lay_a, a)); kept["cross-entropy"].append(first_best(lay_b, b))
        row["cross-entropy"], row["cross-entropy, as submitted before the tie rule"], row["best layouts, m"] = new, old, kept
        print(k, row["rule"], "cross-entropy", old, "->", new, flush=True)
        with open(out, "w", newline="\n") as f:
            json.dump(rows, f, indent=1)


def fresh(item):
    """Loads delivered by a layout in 23 runs that no search saw: 20 new seeds of varied travel times and 3 other closures."""
    import bisect
    bays, rule = item
    middle = bisect.bisect_right(bays, L.LENGTH / 2)
    runs = [dict(vary_move=0.1, seed=s) for s in range(11, 31)] + [dict(closures=((middle, m, 15),)) for m in (60, 240, 360)]
    return [L.delivered(bays, rule, **r) for r in runs]


def more(pool):
    """Not in the plan. Asks the model for the best score of its training set, and with weaker guidance. Keeps the best layouts."""
    data = np.load(os.path.join(L.HERE, "training.npz"))
    out, part = os.path.join(L.HERE, "more.json"), os.path.join(L.HERE, "more.part.json")
    rows = json.load(open(part)) if os.path.exists(part) else []  # a stopped run resumes
    for k in (3, 4, 5, 6):
        lay, rule, got = data["lay%d" % k], data["rule%d" % k], data["got%d" % k]
        if sum(r["bays"] == k for r in rows) == len(L.RULES):
            continue
        nets = [train_model(k, lay, rule, got, seed) for seed in range(SEEDS)]
        for j, name in enumerate(L.RULES):
            if any(r["bays"] == k and r["rule"] == name for r in rows):
                continue
            top = got[rule == j].max()
            row = {"bays": k, "rule": name, "equal spacing": int(L.score(L.equal(k), name)), "best in the training set": int(top)}
            best = {"training set": (int(top), lay[rule == j][got[rule == j].argmax()])}
            for label, target, guide in (("asked for the best seen, guidance 2", top / 55, 2.0), ("asked for the best seen, guidance 0.5", top / 55, 0.5), ("asked for 55, guidance 0.5", 1.0, 0.5)):
                got_best, means, ok = [], [], []
                for seed in range(SEEDS):
                    cand = sample_model(nets[seed], k, j, BUDGET, seed, target, guide)
                    c = scores(pool, cand, name)
                    got_best.append(int(c.max())); means.append(float(c.mean())); ok.append(float((c > 0).mean()))
                    if c.max() > best.get("diffusion", (-1,))[0]:
                        best["diffusion"] = (int(c.max()), cand[c.argmax()])
                row[label] = {"best": got_best, "mean": means, "share valid": ok}
            for seed in range(SEEDS):
                for label, (cand, c) in zip(("random", "cross-entropy"), plain(pool, k, j, seed)):
                    if c.max() > best.get(label, (-1,))[0]:
                        best[label] = (int(c.max()), cand[c.argmax()])
            best["equal spacing"] = (row["equal spacing"], np.array(L.equal(k)))
            labels = list(best)
            unseen = pool.map(fresh, [(best[label][1].tolist(), name) for label in labels])
            row["best layouts"] = {label: {"score": best[label][0], "bays at m": best[label][1].astype(float).tolist(),
                                           "fresh runs, mean": float(np.mean(u)), "fresh runs, fewest": int(min(u))} for label, u in zip(labels, unseen)}
            rows.append(row)
            print(json.dumps(row), flush=True)
            with open(part, "w", newline="\n") as f:
                json.dump(rows, f, indent=1)
    os.replace(part, out)


if __name__ == "__main__":
    with Pool(4) as pool:
        {"train": training_set, "run": run, "searches": searches, "more": more}[sys.argv[1]](pool)

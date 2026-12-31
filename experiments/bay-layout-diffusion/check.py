"""Recomputes every stored number that depends on a saved layout, from the saved positions alone. One process, no pool.

Usage: python check.py   (exits with an error if any number differs)
"""
import json, os, sys

import layout as L
from search import fresh

bad = total = 0


def same(what, stored, again):
    global bad, total
    total += 1
    if stored != again:
        bad += 1
        print("DIFFERS", what, "stored", stored, "recomputed", again)


# more.json, first round: the score and the two follow-up summaries of each best layout.
L.BASE_MIN = 0.0
for row in json.load(open(os.path.join(L.HERE, "more.json"))):
    for label, best in row["best layouts"].items():
        what = "more.json %d bays %s %s" % (row["bays"], row["rule"], label)
        runs = fresh((best["bays at m"], row["rule"]))
        same(what + ", score", best["score"], L.score(best["bays at m"], row["rule"]))
        same(what + ", fresh runs, mean", best["fresh runs, mean"], sum(runs) / len(runs))
        same(what + ", fresh runs, fewest", best["fresh runs, fewest"], min(runs))
print("more.json: %d numbers checked, %d differ" % (total, bad))

# The three result files: the best score of each search and seed, from its saved layout.
for tag, minutes in (("", 0.0), ("-base-0.5", 0.5), ("-base-2", 2.0)):
    L.BASE_MIN, before = minutes, (total, bad)
    for row in json.load(open(os.path.join(L.HERE, "results%s.json" % tag))):
        for label, layouts in row["best layouts, m"].items():
            for seed, bays in enumerate(layouts):
                same("results%s.json %d bays %s %s seed %d" % (tag, row["bays"], row["rule"], label, seed), row[label][seed], L.score(bays, row["rule"]))
    print("results%s.json: %d numbers checked, %d differ" % (tag, total - before[0], bad - before[1]))

# fresh.json: the loads of each found layout and of equal spacing on the first and last fresh seed.
if os.path.exists(os.path.join(L.HERE, "fresh.json")):
    before = (total, bad)
    for r in json.load(open(os.path.join(L.HERE, "fresh.json"))):
        tag = "%g" % r["minutes at the base"]
        row = next(x for x in json.load(open(os.path.join(L.HERE, "results-base-%s.json" % tag))) if (x["bays"], x["rule"]) == (r["bays"], r["rule"]))
        for name, bays, loads in [("equal", L.equal(r["bays"]), r["loads, equal spacing"])] + [("found %d" % i, b, r["loads, found"][i]) for i, b in enumerate(row["best layouts, m"]["cross-entropy"])]:
            for at, seed in ((0, 1001), (-1, 1200)):
                same("fresh.json %s min %d bays %s %s seed %d" % (tag, r["bays"], r["rule"], name, seed), loads[at], L.delivered(bays, r["rule"], base_min=r["minutes at the base"], vary_move=0.1, seed=seed))
    print("fresh.json: %d numbers checked, %d differ" % (total - before[0], bad - before[1]))
sys.exit(1 if bad else 0)

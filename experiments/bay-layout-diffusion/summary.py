"""Prints the tables and the counts of the report from the three result files.

Usage: python summary.py
"""
import json, os
from statistics import median

import layout as L

OLD = "cross-entropy, as submitted before the tie rule"
second = []
for tag, title in (("-base-0.5", "Half a minute at the base"), ("-base-2", "Two minutes at the base"), ("", "First round, zero minutes at the base")):
    rows = json.load(open(os.path.join(L.HERE, "results%s.json" % tag)))
    print("\n### %s\n" % title)
    print("| Bays | Rule | Equal spacing | Random | Cross-entropy search | Diffusion | Best in its training set |")
    print("|---:|---|---:|---:|---:|---:|---:|")
    for r in rows:
        r["R"], r["C"], r["D"], r["C old"] = (median(r[x]) for x in ("random", "cross-entropy", "diffusion", OLD))
        print("| %d | %s | %d | %d | %d | %d | %d |" % (r["bays"], "Loaded first" if r["rule"] == L.RULES[0] else "Alternate", r["equal spacing"], r["R"], r["C"], r["D"], r["best in the training set"]))
    for name, key in (("with the tie rule", "C"), ("as submitted", "C old")):
        print("%s: diffusion above both searches in %d of 8; above, level with, below the cross-entropy search in %d, %d, %d" % (
            name, sum(r["D"] > max(r["R"], r[key]) for r in rows), sum(r["D"] > r[key] for r in rows), sum(r["D"] == r[key] for r in rows), sum(r["D"] < r[key] for r in rows)))
    print("cross-entropy median, submitted -> tie rule:", ", ".join("%d %s %d->%d" % (r["bays"], r["rule"][:3], r["C old"], r["C"]) for r in rows if r["C old"] != r["C"]) or "none changed")
    print("cross-entropy seeds changed: %d of 24" % sum(a != b for r in rows for a, b in zip(r["cross-entropy"], r[OLD])))
    best = [max(r["R"], r["C"], r["D"]) - r["equal spacing"] for r in rows]
    print("best method minus equal spacing, in table order:", best, "; above equal spacing in %d of 8" % sum(b > 0 for b in best))
    print("cross-entropy minus equal spacing, in table order:", [int(r["C"] - r["equal spacing"]) for r in rows])
    print("diffusion samples above random layouts on average (median of seeds) in %d of 8" % sum(median(r["diffusion, mean of samples"]) > median(r["random, mean"]) for r in rows))
    print("a diffusion seed above the best of its training set in %d of 8; by the median in %d of 8" % (sum(max(r["diffusion"]) > r["best in the training set"] for r in rows), sum(r["D"] > r["best in the training set"] for r in rows)))
    if tag:
        second += rows
for name, key in (("with the tie rule", "C"), ("as submitted", "C old")):
    print("\nSecond round, 16 cases, %s: diffusion above, level with, below the cross-entropy search in %d, %d, %d; differences %s" % (
        name, sum(r["D"] > r[key] for r in second), sum(r["D"] == r[key] for r in second), sum(r["D"] < r[key] for r in second), sorted(set(int(r["D"] - r[key]) for r in second))))

"""The found layouts against equal spacing on runs no search saw. See PROTOCOL-fresh.md.

Usage: python fresh.py   (writes fresh.json and prints the table of the report; a stopped run resumes)
"""
import json, os
from multiprocessing import Pool

import numpy as np

import layout as L

SEEDS = range(1001, 1201)
OUT = os.path.join(L.HERE, "fresh.json")


def job(item):
    bays, rule, minutes, seed = item
    return L.delivered(bays, rule, base_min=minutes, vary_move=0.1, seed=seed)


def case(pool, row, minutes):
    layouts = [L.equal(row["bays"]), *row["best layouts, m"]["cross-entropy"]]
    got = np.array(pool.map(job, [(b, row["rule"], minutes, s) for b in layouts for s in SEEDS], 16)).reshape(len(layouts), len(SEEDS))
    gain = got[1:].mean(0) - got[0]
    rng = np.random.default_rng(0)
    low, high = np.percentile(gain[rng.integers(0, len(gain), (10000, len(gain)))].mean(1), (2.5, 97.5))
    return {"minutes at the base": minutes, "bays": row["bays"], "rule": row["rule"],
            "score in the search, equal spacing": row["equal spacing"], "score in the search, found": row["cross-entropy"],
            "equal spacing, mean": float(got[0].mean()), "found, mean": float(got[1:].mean()), "gain, mean": float(gain.mean()),
            "gain, 95% interval": [float(low), float(high)], "share of pairs with found worse": float((got[1:] < got[0]).mean()),
            "share of pairs with found equal": float((got[1:] == got[0]).mean()),
            "verdict": "holds" if low > 0 else "worse" if high < 0 else "not settled",
            "loads, equal spacing": got[0].tolist(), "loads, found": got[1:].tolist()}


if __name__ == "__main__":
    rows = json.load(open(OUT)) if os.path.exists(OUT) else []
    with Pool(4) as pool:
        for tag in ("0.5", "2"):
            for row in json.load(open(os.path.join(L.HERE, "results-base-%s.json" % tag))):
                if not any((r["minutes at the base"], r["bays"], r["rule"]) == (float(tag), row["bays"], row["rule"]) for r in rows):
                    rows.append(case(pool, row, float(tag)))
                    with open(OUT, "w", newline="\n") as f:
                        json.dump(rows, f)
    print("| Minutes at the base | Bays | Rule | Equal spacing | Found | Mean gain | 95% interval | Found is worse | Verdict |")
    print("|---:|---:|---|---:|---:|---:|---|---:|---|")
    for r in rows:
        print("| %s | %d | %s | %.1f | %.1f | %+.1f | %+.1f to %+.1f | %.0f%% | %s |" % (
            "%g" % r["minutes at the base"], r["bays"], "Loaded first" if r["rule"] == L.RULES[0] else "Alternate", r["equal spacing, mean"], r["found, mean"],
            r["gain, mean"], *r["gain, 95% interval"], 100 * r["share of pairs with found worse"], r["verdict"].capitalize()))
    for name in ("holds", "not settled", "worse"):
        print("%s: %d of %d; by bays %s" % (name, sum(r["verdict"] == name for r in rows), len(rows),
                                             {k: sum(r["verdict"] == name for r in rows if r["bays"] == k) for k in (3, 4, 5, 6)}))

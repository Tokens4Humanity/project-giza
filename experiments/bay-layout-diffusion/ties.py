"""After review: the six cases the maintainer could not repeat (3 bays, loaded crews first, seeds 3000 to 3002).

Usage: BASE_MIN=0.5 ELITE_SORT=quicksort python ties.py   (the sort as submitted)
       BASE_MIN=0.5 python ties.py                        (the tie rule)
NPY_DISABLE_CPU_FEATURES=X86_V3 makes NumPy sort as on a CPU without those instructions.
"""
import os
from multiprocessing import Pool

import numpy as np

import layout as L
import search as S

if __name__ == "__main__":
    with Pool(4) as pool:
        tied, best_r, best_c = 0, [], []
        for seed in range(S.SEEDS):
            rng = np.random.default_rng(3000 + seed)
            _, a = S.random_search(pool, rng, 3, L.RULES[0])
            _, b = S.cross_entropy(pool, rng, 3, L.RULES[0])
            best_r.append(int(a.max())); best_c.append(int(b.max()))
            # Rounds in which the 10th and 11th best layouts have the same score, so the sort decides who is kept.
            for got in b.reshape(-1, 50)[:-1]:
                ranked = np.sort(got)[::-1]
                tied += int(ranked[9] == ranked[10])
        print("BASE_MIN=%s sort=%s numpy=%s disabled=%s" % (os.environ.get("BASE_MIN", "0"), S.ELITE_SORT, np.__version__, os.environ.get("NPY_DISABLE_CPU_FEATURES", "none")))
        print("  random %s  cross-entropy %s  rounds with a tie at the cut: %d of %d" % (best_r, best_c, tied, 7 * S.SEEDS))

import json
import numpy as np
def comb(r, k):
    b1, i1, b2, i2 = (np.array([x[k + j] for x in r]) for j in range(4))
    return b1, i1, b2, i2
def solve(b1, i1, b2, i2, f):
    v1, v2 = f[0]**2 / np.maximum(i1, 1e-9), f[1]**2 / np.maximum(i2, 1e-9)
    w1, w2 = 1 / v1, 1 / v2
    a = (b1 / np.maximum(i1, 1e-9) * w1 + b2 / np.maximum(i2, 1e-9) * w2) / (w1 + w2)
    return a, 1 / np.sqrt(w1 + w2)
def infl(r, k, ang):
    c = [x for x in r if x[ang] != 0]; b1, i1, b2, i2 = comb(c, k); g1, g2 = i1 > 1, i2 > 1
    return np.std(b1[g1] / np.sqrt(i1[g1])), np.std(b2[g2] / np.sqrt(i2[g2]))


if __name__ == "__main__":
    sp = json.load(open("spirals.json")); rn = json.load(open("runs.json"))
    f = infl(sp, 6, 5); print("spiral controls: errors exceed counting by", np.round(f, 2))
    for lab, on in (("real", True), ("control", False)):
        r = [x for x in sp if (x[5] == 0) == on]; a, e = solve(*comb(r, 6), f)
        ul = a + 2 * e; s = a / e; o = np.argsort(-s)[:4]
        print(f"{lab:8s} n {len(r)} err {np.median(e):.3f} max err {e.max():.3f} | sig max {s.max():.1f} min {s.min():.1f} | upper limit max {ul.max():.2f}, below 0.5: {100 * (ul < .5).mean():.2f}%", [(r[i][:5], round(a[i], 2), round(s[i], 1)) for i in o])
    f = infl(rn, 6, 5); print("\nrun controls: errors exceed counting by", np.round(f, 2))
    for size in ("2.0 x 2.5 m", "3 x 4 m"):
        for lab, on in (("real", True), ("control", False)):
            r = [x for x in rn if (x[5] == 0) == on and x[4] == size]; a, e = solve(*comb(r, 6), f); s = a / e; ul = a + 2 * e; z = np.array([x[1] for x in r])
            o = np.argsort(-s)[:3]
            print(f"{size} {lab:8s} n {len(r)} sig {s.min():.1f}..{s.max():.1f}", [(r[i][:4], round(a[i], 2), round(s[i], 1)) for i in o])
            for lo, hi in ((56, 70), (70, 75), (75, 85), (85, 95), (95, 105), (105, 122)):
                m = (z >= lo) & (z < hi)
                if m.any(): print(f"     {lo}-{hi} m: median error {np.median(e[m]):.2f}  excluded " + (" ".join(f"{q} {100 * (ul[m & np.array([x[0] == q for x in r])] < .5).mean():.0f}%" for q in "NESW")))

#!/usr/bin/env python3
"""Bedrock hill vs makespan (issue #21): 30 preregistered stress cycles.

Couples the traced bedrock profile (bedrock.py) to the repository
sprint model (sprint/schedule.py) and asks which resource the hill
actually discounts. Conditional simulation only; no historical claim.
Run: python3 experiments/bedrock-makespan/bedrock_makespan.py
Dependencies: numpy, scipy. AI assistance was used."""
import hashlib, importlib.util, json, math, time
from pathlib import Path
import numpy as np
HERE = Path(__file__).resolve().parent
PREREG_SHA = "37ee18915b6af99a331e73f265f9b468fdf123b53a2dd592c693bf2aa5eed17a"
def load(name, path):
    s = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
bed = load("bed", HERE.parent.parent / "bedrock.py")
sch = load("sch", HERE.parent.parent / "sprint" / "schedule.py")
B, H, NB, MB, G = bed.B, bed.H, sch.N, sch.M, sch.G
A0, V, VB = B * B, B * B * H / 3, B * B * H / 3 / NB
CON = sorted(bed.fractions.items())
V_PYR, V_Q, V_CAS = 2.59e6, 2.76e6, 67_390.0

def segments(kind, fscale=1.0):
    (e65, f65), (e70, f70), (e75, f75) = [(e, min(f * fscale, 1.0)) for e, f in CON]
    pairs = {"trace_lin": [(f65, f65), (f65, f70), (f70, f75)],
             "trace_lo": [(f65, f65), (f70, f70), (f75, f75)],
             "trace_hi": [(1.0, 1.0), (f65, f65), (f70, f70)]}
    if kind == "trace_lin_tail":
        return segments("trace_lin", fscale) + [(e75, f75, None, f75)]
    return [(a, f0, b, f1) for a, b, (f0, f1)
            in zip([None, e65, e70], [e65, e70, e75], pairs[kind])]

def rock_cum(Z, kind, datum=62.0, fscale=1.0):
    Z, datum = np.asarray(Z, float), np.asarray(datum, float)
    if kind == "full":
        return V * (1 - (1 - np.minimum(Z, 12.5) / H) ** 3)
    total = np.zeros(np.broadcast(Z, datum).shape)
    for e0, f0, e1, f1 in segments(kind, fscale):
        z0 = np.zeros_like(datum) if e0 is None else e0 - datum
        z1 = np.full_like(datum, 20.0) if e1 is None else e1 - datum
        t = np.clip(Z - z0, 0.0, z1 - z0)
        total = total + A0 * (f0 * t + (f1 - f0) * t**2 / (2 * (z1 - z0)))
    return total

def bands(n):
    i = np.arange(n); a, b = 1 - i / n, 1 - (i + 1) / n
    blocks = NB * (a**3 - b**3)
    hh = H * (1 - .75 * (a**4 - b**4) / (a**3 - b**3))
    return blocks, hh, np.linspace(0, H, n + 1)

def work_hours(z, case, mu, grade, qscale, mass=MB):
    _, _, _, quarry, setting, speed, power, _, _ = sch.CASES[case]
    ratio = np.sqrt(1 + 1 / grade**2); sin, cos = 1 / ratio, np.sqrt(1 - 1 / ratio**2)
    force = mass * G * (sin + mu * cos); gang = np.ceil(force / 200)
    level = math.ceil(mass * G * .20 / 200) * 500 * (1 / speed + 1) / 3600
    path = ratio * z
    ascent = np.maximum(force * path / (power * 3600),
                        gang * path / (speed * 3600)) + gang * path / 3600
    return quarry * qscale + setting + level + ascent + np.ceil(z * 10 / 100) * 2

def lanes(z, shift=1.0):
    return np.where(z < H * .5 * shift, 8, np.where(z < H * .75 * shift, 4,
                    np.where(z < H * .9375 * shift, 2, 1))).astype(float)

def sprint(kind="trace_lin", case="base", minutes=8, datum=62.0, dress_h=0.0,
           dress_flow=0.0, mu=0.20, grade=0.10, quarry_scale=1.0,
           obstruct_low=1.0, infra=1.0, infra_decay=13.0, nonlocal_=False,
           nb=200, pool_scale=1.0, annual_scale=1.0, temp_scale=1.0,
           mass=MB, lane_shift=1.0, fscale=1.0, detail=False):
    workers, avail, direct, _, _, _, _, temp, hm = sch.CASES[case]
    annual, pool = 3000 * avail * annual_scale, workers * direct * pool_scale
    blocks, hh, edges = bands(nb)
    wh = work_hours(hh, case, mu, grade, quarry_scale, mass)
    rock = (np.zeros_like(blocks) if kind is None else
            np.diff(rock_cum(edges, kind, datum, fscale)) / VB)
    # Physical cap: rock per band <= blocks per band (uncapped profile
    # corners put rock > pyramid in whole bands; 6,620 excess blocks).
    rock = np.minimum(rock, blocks)
    left, peak = blocks - rock, 75.0 - datum
    assert (left >= 0).all()
    cap = lanes(hh, lane_shift)
    if nonlocal_:
        cap = cap * obstruct_low
        cap = np.where(hh >= 12.5, cap * infra, cap)
    else:
        cap = np.where(hh < peak, cap * obstruct_low, cap)
        decay = 1 + (infra - 1) * np.exp(-np.maximum(hh - peak, 0) / infra_decay)
        cap = np.where(hh >= peak, cap * decay, cap)
    labor = (left * wh + rock * dress_h) / (pool * annual)
    flow = (left + dress_flow * rock) / (cap * 60 / (minutes * hm) * annual)
    temp_y = 300_000 * temp * temp_scale / (annual * pool)
    years = temp_y + float(np.maximum(flow, labor).sum())
    if detail:
        return dict(years=years, flow=float(flow.sum()), labor=float(labor.sum()),
                    temp=temp_y, resource=temp_y + max(flow.sum(), labor.sum()),
                    pipeline=temp_y + float(np.max(np.cumsum(labor) +
                                            np.cumsum(flow[::-1])[::-1])))
    return years

HILL = ("datum", "dress_h", "dress_flow", "obstruct_low", "infra",
        "infra_decay", "fscale")
def S(**kw):
    base = {k: v for k, v in kw.items() if k not in HILL and k != "kind"}
    return 1 - sprint(**kw) / sprint(kind=None, **base)

def interface(datum=62.0, depth=1.27, pscale=1.0):
    per = {z: pscale * sum(math.hypot((x2 - x1) * B / 233, (y2 - y1) * B / 217)
           for (x1, y1), (x2, y2) in zip(p, p[1:] + p[:1]))
           for z, p in bed.trace.items()}
    zs = [0.0] + [e - datum for e in sorted(per)]
    ps = [per[65]] + [per[e] for e in sorted(per)]
    lateral = sum((z1 - z0) * (p0 + p1) / 2
                  for z0, z1, p0, p1 in zip(zs, zs[1:], ps, ps[1:]))
    area = lateral + bed.fractions[75] * A0
    rock = float(rock_cum(H, "trace_lin", datum))
    return dict(perimeters={int(k): round(v, 1) for k, v in per.items()},
                area_m2=area, shell_frac=lateral * depth / rock, rock_vol=rock)

def implied_yield(hill, mortar=0.05, quarry=V_Q, casing=V_CAS, vpyr=V_PYR):
    return (vpyr * (1 - mortar) - casing - hill) / quarry

def channel_yield(block=1.27, channel=0.30, mode="grid"):
    r = block / (block + channel)
    return r * r if mode == "grid" else r

GENES = dict(mu=(0.05, 0.35), grade=(0.05, 0.20), quarry_scale=(0.25, 2.0),
             dress_h=(0, 160), datum=(60, 63), dress_flow=(0, 0.05),
             obstruct_low=(0.85, 1.0), infra=(1.0, 1.10), infra_decay=(5, 30))
def adversarial(genes, budget, seed):
    """DE min/max + random, budget exato contado por braco."""
    from scipy.optimize import differential_evolution
    names = list(genes); lo = np.array([genes[n][0] for n in names], float)
    hi = np.array([genes[n][1] for n in names], float); out = {}
    for sign, label in ((1, "min"), (-1, "max")):
        count = [0]
        def f(x):
            count[0] += 1
            return sign * S(**dict(zip(names, x)))
        pop = 80 // len(names) * len(names)
        r = differential_evolution(f, list(zip(lo, hi)), seed=seed,
            maxiter=budget // pop - 1, popsize=80 // len(names), polish=False,
            updating="immediate", mutation=(0.3, 1.0), recombination=0.9,
            tol=0, atol=0)
        rng = np.random.default_rng(seed + 1)
        while count[0] < budget:
            x = lo + rng.random(len(names)) * (hi - lo); v = f(x)
            if v < r.fun: r.x, r.fun = x, v
        assert count[0] == budget
        out[label] = dict(S=float(sign * r.fun), evals=count[0],
                          x={n: round(float(v), 4) for n, v in zip(names, r.x)})
    return out

def pct(x): return round(100 * x, 3)
CYCLES = []
def cycle(n, name, kill, fact, ok, change):
    CYCLES.append(dict(cycle=n, name=name, kill_bar=kill, fact=fact,
                       passed=bool(ok), change=change))
    print(f"{n:02d} {'PASS' if ok else 'FAIL'} {name}: {fact} -> {change}")


# --- Corrections after adversarial review (profile-varying box) --------
# Scenarios, NOT verified anchors: dress 96 h/block (Burgos-scale),
# quarry 2.76M m3, casing 67,390 m3. Envelope is EMPIRICAL (sign grid
# + DE), conditional on its box and dress <= 160.05 h; not a bound.
# VOI groups measured jointly; reductions never summed across groups.
F65, F70, F75 = (bed.fractions[z] for z in (65, 70, 75))
def _seg_int(Z, z0, z1, f0, f1, kappa):
    if z1 <= 0 or z1 <= z0:
        return np.zeros_like(Z)
    u = np.clip((np.minimum(Z, z1) - z0) / (z1 - z0), 0, 1)
    u0 = np.clip((0 - z0) / (z1 - z0), 0, 1)
    g = lambda u: f0 * u + (f1 - f0) * u ** (kappa + 1) / (kappa + 1)
    return A0 * (z1 - z0) * np.maximum(g(u) - g(np.full_like(Z, u0)), 0)
def rock_cum_kappa(Z, datum=62., kappa=1., f_below=None, tail_f=0.):
    Z = np.asarray(Z, float)
    fb = F65 if f_below is None else f_below
    z = [65 - datum, 70 - datum, 75 - datum]
    segs = [(0., z[0], fb, fb), (z[0], z[1], F65, F70),
            (z[1], z[2], F70, F75), (z[2], max(20., z[2]), tail_f, tail_f)]
    return sum(_seg_int(Z, *seg, kappa) for seg in segs)
def sprint_kappa(datum=62., dress=0., obstruct=1., infra=1., decay=13.,
                 nb=200, hill=True, **rock_kw):
    blocks, hh, edges = bands(nb)
    workers, avail, direct, *_, temp, hm = sch.CASES["base"]
    annual, pool = 3000 * avail, workers * direct
    rock = np.diff(rock_cum_kappa(edges, datum=datum, **rock_kw)) / VB \
        if hill else np.zeros_like(blocks)
    excess = float(np.maximum(rock - blocks, 0).sum())
    rock = np.minimum(rock, blocks)  # physical cap, as in sprint()
    left = blocks - rock
    assert (left >= 0).all()
    peak = 75 - datum
    cap = lanes(hh)
    cap = np.where(hh < peak, cap * obstruct, cap)
    cap = np.where(hh >= peak, cap * (1 + (infra - 1) *
                   np.exp(-np.maximum(hh - peak, 0) / decay)), cap)
    labor = (left * work_hours(hh, "base", .20, .10, 1.) + rock * dress) / (pool * annual)
    flow = left / (cap * 60 / (8 * hm) * annual)
    years = 300_000 * temp / (annual * pool) + float(np.maximum(flow, labor).sum())
    return years, excess
def S_kappa(**kw):
    return 1 - sprint_kappa(**kw)[0] / sprint_kappa(hill=False)[0]
def _bisect(fn, lo, hi, target=0.):
    flo = fn(lo) - target
    for _ in range(80):
        mid = (lo + hi) / 2
        if (fn(mid) - target) * flo <= 0:
            hi = mid
        else:
            lo, flo = mid, fn(mid) - target
    return (lo + hi) / 2
def corrections():
    R = {}
    # No-hill baseline must reproduce the repo model sch.estimate itself.
    repo_years = sch.estimate((8, 8, math.sqrt(101), .20, 300_000, 10, 2), 8, policy="phased")
    assert abs(repo_years - sprint(kind=None)) < 1e-9, "model diverged from repo"
    R["repo_equivalence_years"] = repo_years
    # Geometry: cycles 21/23 failed on unrealistic ranges (casing x0-x2,
    # volume +-5%); geometric ranges move yield far less (small terms).
    slant = math.hypot(B / 2, H)
    def casing(t):
        k = 1 - t * slant / ((B / 2) * H)
        return V * (1 - k ** 3)
    Vlo, Vhi = (B - .5) ** 2 * (H - .5) / 3, (B + .5) ** 2 * (H + .5) / 3
    R["geometry"] = dict(B=B, V=V, area_lat=2 * B * slant,
        t_eff_exact=_bisect(casing, 0., 3., V_CAS),
        casing_dyield_t05_15=(casing(1.5) - casing(.5)) / V_Q,
        casing_dyield_t03_20=(casing(2.) - casing(.3)) / V_Q,
        volume_dyield_BH_half_m=.95 * (Vhi - Vlo) / V_Q,
        volume_dyield_BH_pm1_m=.95 * (((B + 1) ** 2 * (H + 1) - (B - 1) ** 2 * (H - 1)) / 3) / V_Q)
    hills = {k: float(rock_cum(H, k)) for k in ("trace_lo", "trace_lin", "trace_hi")}
    def yld(hill, mortar=.05, cas=V_CAS, vpyr=V, vq=V_Q):
        return (vpyr * (1 - mortar) - cas - hill) / vq
    yc = (yld(hills["trace_hi"], .10, casing(1.5), Vlo, 1.1 * V_Q),
          yld(hills["trace_lo"], 0., casing(.5), Vhi, .9 * V_Q))
    R["balance"] = dict(hills=hills, yield_center=yld(hills["trace_lin"]),
        yield_interval=list(yc),
        fairplay_hill_required_center=V * .95 - V_CAS - .70 * V_Q,
        note="hill fixed at datum62; datum outside balance, width understated")
    wh_min = float(work_hours(np.linspace(0, H, 2001), "base", .20, .10, 1.).min())
    shell = interface()["shell_frac"]
    R["dress"] = dict(burgos_h_scenario=96, wh_min=wh_min, shell_frac=shell,
        S_base=pct(S_kappa()), S_96_all_rock=pct(S_kappa(dress=96)), S_160=pct(S_kappa(dress=160)),
        S_96_interface_only=pct(S_kappa(dress=96 * shell)),
        note="dress<=wh_min => per-band labour does not grow with rock; 0->160 h = 3.25 pp, not ~7")
    box_s = dict(kappa=(.05, 20., 1.), f_below=(F65, 1., (F65 + 1) / 2),
                 tail_f=(0., F75, F75 / 2), datum=(60., 63., 61.5),
                 dress=(0., 96., 48.), obstruct=(.85, 1., .925),
                 infra=(1., 1.1, 1.05), decay=(5., 30., 17.5))
    up = {"kappa", "f_below", "tail_f", "obstruct", "infra", "decay"}
    signs = {}
    for var, vals, sgn in [("kappa", [.05, .5, 1, 4, 20], 1), ("f_below", [F65, .85, 1.], 1),
                           ("tail_f", [0, F75 / 2, F75], 1), ("datum", [60, 61.5, 63], -1),
                           ("dress", [0, 48, 96], -1), ("obstruct", [.85, .925, 1.], 1),
                           ("infra", [1., 1.05, 1.1], 1), ("decay", [5, 17.5, 30], 1)]:
        v = [S_kappa(**{var: x}) for x in vals]
        signs[var] = bool(all(sgn * (b - a) >= -1e-12 for a, b in zip(v, v[1:])))
    def corners(fix=None, dress_cap=96.):
        box = dict(box_s); box["dress"] = (0., dress_cap, dress_cap / 2)
        lo = {k: (v[0] if k in up else v[1]) for k, v in box.items()}
        hi = {k: (v[1] if k in up else v[0]) for k, v in box.items()}
        for k, v in (fix or {}).items():
            lo[k] = hi[k] = v
        return (S_kappa(**lo), S_kappa(**hi)), sprint_kappa(**hi)[1]
    (sc96, excess_hi), (sc160, _) = corners(), corners(dress_cap=160.)
    R["envelope_empirical"] = dict(signs_grid=signs,
        box_dress96=[pct(x) for x in sc96], box_dress160=[pct(x) for x in sc160],
        excess_blocks_capped_at_hi_corner=excess_hi,
        label="empirical (sign grid + DE), conditional on box and dress<=160.05; not a bound")
    groups = {"profile(3 vars)": ["kappa", "f_below", "tail_f"], "datum": ["datum"],
              "dress": ["dress"], "obstruct": ["obstruct"], "infra_decay": ["infra", "decay"],
              "profile+datum(joint)": ["kappa", "f_below", "tail_f", "datum"]}
    width = sc96[1] - sc96[0]
    R["voi"] = {}
    for g, ks in groups.items():
        c, _ = corners({k: box_s[k][2] for k in ks})
        R["voi"][g] = dict(interval=[pct(x) for x in c],
                           width_reduction_pct=round(100 * (1 - (c[1] - c[0]) / width), 1))
    # Adversarial harness, profile-varying box: fixed seeds, exact budgets.
    from scipy.optimize import differential_evolution
    genes = ["logk", "f_below", "tail_f", "datum", "dress", "obstruct", "infra", "decay"]
    boxes = {"declared": [(-1.301, 1.301), (F65, 1), (0, F75), (60, 63), (0, 96), (.85, 1), (1, 1.1), (5, 30)],
             "wide": [(-2, 2), (.5, 1), (0, .2), (59, 64), (0, 360), (.3, 1), (1, 1.2), (2, 60)]}
    def eval_s(x):
        d = dict(zip(genes, x)); d["kappa"] = 10 ** d.pop("logk")
        return S_kappa(nb=100, **d)
    def arm(box, sign, method, seed, budget=4000):
        count, best = [0], [-1e9, None]
        def f(x):
            count[0] += 1
            v = sign * eval_s(x)
            if v > best[0]:
                best[0], best[1] = v, np.array(x)
            return -v
        rng = np.random.default_rng(seed)
        if method == "random":
            for _ in range(budget):
                f([rng.uniform(a, b) for a, b in box])
        else:
            differential_evolution(f, box, seed=seed, popsize=10, maxiter=49, polish=False,
                                   tol=0, mutation=(.3, 1.2), recombination=.9)
            while count[0] < budget:
                f([rng.uniform(a, b) for a, b in box])
        assert count[0] == budget
        return dict(S_pct=pct(sign * best[0]), evals=count[0],
                    x={g: round(float(v), 4) for g, v in zip(genes, best[1])})
    R["harness"] = {}
    seed = 20261223
    for bn, box in boxes.items():
        R["harness"][bn] = {}
        for dn, sign in [("min", -1), ("max", 1)]:
            R["harness"][bn][dn] = {m: arm(box, sign, m, seed + i)
                                    for i, m in enumerate(("random", "DE"))}
            seed += 10
    R["intervals"] = {bn: [min(R["harness"][bn]["min"][m]["S_pct"] for m in ("random", "DE")),
                           max(R["harness"][bn]["max"][m]["S_pct"] for m in ("random", "DE"))] for bn in boxes}
    R["breakevens"] = dict(obstruct=_bisect(lambda o: S_kappa(obstruct=o), .1, 1.),
        dress_h=_bisect(lambda d: S_kappa(dress=d), 0, 2000.),
        obstruct_at_dress96=_bisect(lambda o: S_kappa(obstruct=o, dress=96), .1, 1.),
        dress_at_obstruct85=_bisect(lambda d: S_kappa(dress=d, obstruct=.85), 0, 2000.),
        S_obstruct_05=pct(S_kappa(obstruct=.5)), S_obstruct_03=pct(S_kappa(obstruct=.3)))
    rng = np.random.default_rng(3)
    viol, by_var = 0, {}
    by_dress = {"dress<=160": 0, "dress>160": 0}
    for _ in range(300):
        x = np.array([rng.uniform(a, b) for a, b in boxes["wide"]])
        s0 = eval_s(x)
        for i, sgn in [(0, 1), (1, 1), (5, 1), (6, 1), (3, -1), (4, -1)]:
            y = x.copy()
            y[i] = min(boxes["wide"][i][1], y[i] + .05 * (boxes["wide"][i][1] - boxes["wide"][i][0]))
            if sgn * (eval_s(y) - s0) < -1e-9:
                viol += 1
                by_var[genes[i]] = by_var.get(genes[i], 0) + 1
                by_dress["dress>160" if x[4] > 160 else "dress<=160"] += 1
    R["monotonicity_wide"] = dict(checks=1800, violations=viol, by_var=by_var, by_dress=by_dress)
    checks = {
        "S_base_10.646": abs(R["dress"]["S_base"] - 10.646) < .01,
        "S_dress96_9.33": abs(R["dress"]["S_96_all_rock"] - 9.33) < .05,
        "envelope_lo_4.60": abs(R["envelope_empirical"]["box_dress96"][0] - 4.60) < .05,
        "envelope_hi_capped_21.57": abs(R["envelope_empirical"]["box_dress96"][1] - 21.57) < .05,
        "breakeven_obstruct_0.499": abs(R["breakevens"]["obstruct"] - .499) < .01,
        "breakeven_dress_362.6": abs(R["breakevens"]["dress_h"] - 362.6) < 2,
        "declared_min_positive": R["intervals"]["declared"][0] > 0,
        "wide_min_negative": R["intervals"]["wide"][0] < 0,
        "voi_profile_top": R["voi"]["profile(3 vars)"]["width_reduction_pct"]
                           >= max(v["width_reduction_pct"] for k, v in R["voi"].items() if "joint" not in k)}
    R["equivalence_checks"] = checks
    assert all(checks.values()), checks
    return R
def main():
    t0 = time.perf_counter()
    digest = hashlib.sha256((HERE / "preregistration.json").read_bytes()).hexdigest()
    assert digest == PREREG_SHA, "preregistro mudou"
    hills = {k: float(rock_cum(H, k)) for k in
             ("trace_lo", "trace_lin", "trace_hi", "trace_lin_tail", "full")}
    base = S()
    cycle(1, "replicacao", "|diff|<1e-6", f"S={pct(base)}% ref=10.6458",
          abs(base - 0.10645848608862996) < 1e-9, "base replicada sem gargalo_min")
    ss = {n: S(nb=n) for n in (50, 100, 200, 400, 800, 1600)}
    cycle(2, "bandas", "|S1600-S200|<0.05pp",
          " ".join(f"{n}:{pct(v)}" for n, v in ss.items()),
          abs(ss[1600] - ss[200]) < 0.0005, "aliasing morto, nb=200 fica")
    ds = [S(datum=d) for d in (59, 60, 61, 62, 63, 64)]
    cycle(3, "datum", "monotono", " ".join(f"{pct(v)}" for v in ds),
          all(a > b for a, b in zip(ds, ds[1:])), "datum driver confirmado")
    dr = [S(dress_h=d) for d in (0, 80, 160, 320, 640)]
    cycle(4, "dress", "S(320)>0", " ".join(f"{pct(v)}" for v in dr),
          dr[3] > 0, "dress-labor nao inverte nem 2x cap")
    cycle(5, "obstruct", "local>0 nao-local<0",
          f"local0.70={pct(S(obstruct_low=0.70))} nonlocal0.85={pct(S(obstruct_low=0.85, nonlocal_=True))}",
          S(obstruct_low=0.70) > 0 > S(obstruct_low=0.85, nonlocal_=True),
          "sinal negativo=artefato nao-localidade, robusto")
    inf = [S(infra=1.1, infra_decay=d) for d in (2, 5, 13, 30, 60)]
    cycle(6, "infra", "base<S<nao-local", " ".join(f"{pct(v)}" for v in inf),
          all(base < v < S(infra=1.1, nonlocal_=True) for v in inf),
          "infra local precificada por decay")
    shell = interface()["shell_frac"]
    df = [S(dress_flow=shell * k) for k in (0, 1, 2, 4)]
    cycle(7, "dress_flow", "S(casca)>8%", f"casca={pct(shell)}% " +
          " ".join(f"{pct(v)}" for v in df), df[1] > 0.08,
          "flow de interface nao mata desconto")
    sh = [interface(pscale=p)["shell_frac"] for p in (0.8, 1.0, 1.2)]
    cycle(8, "perimetro", "shell<5%", " ".join(f"{pct(v)}" for v in sh),
          max(sh) < 0.05, "erro de trace +-20% nao muda bound")
    ks = [S(kind=k) for k in ("trace_lo", "trace_lin", "trace_lin_tail", "trace_hi", "full")]
    cycle(9, "kinds", "ordem estrita", " ".join(f"{pct(v)}" for v in ks),
          all(a < b for a, b in zip(ks, ks[1:])), "perfil=incerteza dominante")
    fs = [S(fscale=f) for f in (0.9, 1.0, 1.1)]
    cycle(10, "fracoes", "mudanca<3pp", " ".join(f"{pct(v)}" for v in fs),
          fs[2] - fs[0] < 0.03, "erro correlacionado de contorno limitado")
    cm = [S(case=c, minutes=m) for c in sch.CASES for m in (8, 15)]
    cycle(11, "cases/minutes", "spread<1pp",
          f"min={pct(min(cm))} max={pct(max(cm))}", max(cm) - min(cm) < 0.01,
          "cenario do repo nao decide S")
    ex = [S(mu=mu, grade=g, quarry_scale=q) for mu in (0.05, 0.35)
          for g in (0.05, 0.20) for q in (0.25, 2.0)]
    cycle(12, "mu/grade/quarry", "S>5% cantos", f"min={pct(min(ex))} max={pct(max(ex))}",
          min(ex) > 0.05, "fisica de haul nao e driver")
    pool = [S(pool_scale=p) for p in (0.5, 1.0, 2.0)]
    cycle(13, "pool", "S>0", " ".join(f"{pct(v)}" for v in pool),
          all(v > 0 for v in pool), "escala de mao-de-obra nao inverte")
    ann = [S(annual_scale=a) for a in (0.5, 1.0, 2.0)]
    cycle(14, "horas", "cancela", " ".join(f"{pct(v)}" for v in ann),
          max(ann) - min(ann) < 1e-12, "calendario fora da razao")
    tmp = [S(temp_scale=t) for t in (0, 1, 3, 6)]
    cycle(15, "temporary", "S(x3)>5%", " ".join(f"{pct(v)}" for v in tmp),
          tmp[2] > 0.05, "obras temporarias diluem, nao matam")
    mass = [S(mass=MB * k) for k in (0.5, 1.0, 2.0)]
    cycle(16, "massa bloco", "S>5%", " ".join(f"{pct(v)}" for v in mass),
          all(v > 0.05 for v in mass), "massa nao decide")
    lane = [S(lane_shift=k) for k in (0.8, 1.0, 1.2)]
    cycle(17, "lanes", "S>5%", " ".join(f"{pct(v)}" for v in lane),
          all(v > 0.05 for v in lane), "schedule de lanes nao decide")
    d = sprint(detail=True)
    cycle(18, "pipeline", "resource<=pipeline",
          f"seq={d['years']:.2f} pipe={d['pipeline']:.2f} res={d['resource']:.2f}",
          d["resource"] <= d["pipeline"] <= d["temp"] + d["flow"] + d["labor"],
          "sequencial vs pipeline precificado, ordem valida")
    # fiada: curso puro, fracao de rocha parcial nao fecha fiada (eps)
    eps_s = []
    for eps in (0.0, 0.01, 0.05, 0.2):
        z = np.arange(0.025, H, 0.05); ag = A0 * (1 - z / H)**2
        edges = np.arange(0, H + 0.05, 0.05)
        f = np.minimum(1, np.diff(rock_cum(edges, "trace_lin")) / (ag * 0.05))
        r = 1 - f
        t = lambda rr: (ag * (rr / (rr + eps) if eps else (rr > 0))).sum()
        eps_s.append(1 - t(r) / t(np.ones_like(r)))
    cycle(19, "fiada eps", "eps0=0<eps>0", " ".join(f"{pct(v)}" for v in eps_s),
          eps_s[0] == 0.0 < eps_s[1] < eps_s[2], "S=0 era descontinuidade")
    ys = [implied_yield(hills["trace_hi"], m) for m in (0, 0.05, 0.10, 0.15)]
    cycle(20, "mortar", "yield>0.60", " ".join(f"{v:.3f}" for v in ys),
          min(ys) > 0.60, "mortar nao dissolve tensao")
    yc = [implied_yield(hills["trace_lin"], casing=V_CAS * k) for k in (0, 1, 2)]
    cycle(21, "casing", "mudanca<0.03", " ".join(f"{v:.3f}" for v in yc),
          yc[0] - yc[2] < 0.03, "FAIL no range x0-x2; geometria (correcoes) da termo pequeno")
    yq = [implied_yield(hills["trace_hi"], 0.10, quarry=V_Q * k) for k in (0.8, 1.0, 1.2)]
    cycle(22, "quarry", "K3 inverte so +20%", " ".join(f"{v:.3f}" for v in yq),
          yq[1] > 0.65 > yq[2], "escape=quarry subcontada precificado")
    yv = [implied_yield(hills["trace_lin"], vpyr=V_PYR * k) for k in (0.95, 1.0, 1.05)]
    cycle(23, "volume piramide", "mudanca<0.05", " ".join(f"{v:.3f}" for v in yv),
          yv[2] - yv[0] < 0.05, "FAIL no range +-5%; geometria (correcoes) da termo pequeno")
    cy = [channel_yield(b, c) for b in (1.0, 1.27) for c in (0.30, 0.457)]
    cycle(24, "canal grade", "yield<=0.70", " ".join(f"{v:.3f}" for v in cy),
          max(cy) <= 0.70, "grade de canais incompativel c/ trace")
    y_imp = implied_yield(hills["trace_lin"])
    q_need = (V_PYR * 0.95 - V_CAS - hills["trace_lin"]) / 0.65
    under, reuse = q_need / V_Q - 1, (y_imp - 0.65) / 0.35
    cycle(25, "escapes", "<50%", f"undercount={pct(under)}% reuso={pct(reuse)}%",
          under < 0.5 and reuse < 0.5, "escapes plausiveis, nomeados")
    hill_req = V_PYR * 0.95 - V_CAS - 0.70 * V_Q
    cycle(26, "Fairplay", "exigida>trace_hi",
          f"exigida={hill_req:,.0f} trace_hi={hills['trace_hi']:,.0f}",
          hill_req > hills["trace_hi"], "tres fontes moles nao fecham juntas")
    adv3 = adversarial({k: GENES[k] for k in ("datum", "dress_h", "obstruct_low")},
                       20000, 777)
    cycle(27, "adversarial 3 genes", "min>0 DE20k",
          f"min={pct(adv3['min']['S'])} max={pct(adv3['max']['S'])} x={adv3['min']['x']}",
          adv3["min"]["S"] > 0, "canto dress+datum+obstruct nao inverte")
    adv = adversarial(GENES, 4000, 20261223)
    # random arm, same exact budget per direction
    names = list(GENES); lo = np.array([GENES[n][0] for n in names], float)
    hi = np.array([GENES[n][1] for n in names], float)
    rng = np.random.default_rng(4242)
    X = lo + rng.random((4000, len(names))) * (hi - lo)
    vals = np.array([S(**dict(zip(names, x))) for x in X])
    s_min = min(adv["min"]["S"], vals.min())
    s_max = max(adv["max"]["S"], vals.max())
    cycle(28, "adversarial local", "0<min, max<17%",
          f"DE {pct(adv['min']['S'])}/{pct(adv['max']['S'])} random "
          f"{pct(vals.min())}/{pct(vals.max())} "
          f"interval=[{pct(s_min)},{pct(s_max)}]",
          0 < s_min and s_max < 0.17, "local interval survives DE+random")
    x0 = np.array([adv["min"]["x"][n] for n in names], float)
    pert = [S(**dict(zip(names, np.clip(x0 * (1 + rng.normal(0, 0.02, len(names))),
                                        lo, hi)))) for _ in range(1000)]
    cycle(29, "perturbacao min", "mediana>0 regime",
          f"mediana={pct(float(np.median(pert)))} p5={pct(float(np.percentile(pert,5)))}",
          np.median(pert) > 0, "minimo e regime, nao pico")
    lines = len(Path(__file__).read_text().splitlines())
    cycle(30, "menos linhas", "<504 + equivalencia",
          f"arquivo={lines} linhas vs 504; S={pct(base)} shell={pct(shell)} "
          f"yield_min={ys[2]:.3f}",
          lines < 504 and abs(base - 0.10645848608862996) < 1e-9,
          "replicacao enxuta provada")
    corr = corrections()
    print(f"corrections: envelope {corr['envelope_empirical']['box_dress96']} "
          f"declared {corr['intervals']['declared']} breakevens "
          f"obstruct={corr['breakevens']['obstruct']:.3f} dress={corr['breakevens']['dress_h']:.1f}h "
          f"VOI joint {corr['voi']['profile+datum(joint)']['width_reduction_pct']}% "
          f"checks {sum(corr['equivalence_checks'].values())}/{len(corr['equivalence_checks'])} PASS")
    wall = time.perf_counter() - t0
    passed = sum(c["passed"] for c in CYCLES)
    print(f"\n{passed}/30 cycles PASS; wall {wall:.1f}s local CPU, no GPU")
    print("no extra compute needed" if wall < 600 else "wall >10min")
    (HERE / "results.json").write_text(json.dumps(
        dict(prereg_sha=digest, cycles=CYCLES, passed=passed, wall_secs=round(wall, 1),
             S_base=base, interval_local=[s_min, s_max], shell_frac=shell,
             hills=hills, lines=lines, corrections=corr),
             indent=1, default=float))

if __name__ == "__main__":
    main()

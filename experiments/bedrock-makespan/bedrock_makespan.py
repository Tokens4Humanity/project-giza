#!/usr/bin/env python3
"""Bedrock hill vs makespan (issue #21): 30 stress cycles.

Couples the traced bedrock profile (bedrock.py) to the repository
sprint model (sprint/schedule.py) and asks which resource the hill
actually discounts. Conditional simulation only; no historical claim.
Stress suite, not preregistration theatre: the cycle list and its
hash ship in the same commit as the results.
Run: python3 experiments/bedrock-makespan/bedrock_makespan.py
Dependencies: numpy, scipy. AI assistance was used."""
import hashlib, importlib.util, json, math, time
from pathlib import Path
import numpy as np
from scipy.optimize import differential_evolution
HERE = Path(__file__).resolve().parent
PREREG_SHA = "eda0a90487e477433c85a45f4c0e1abbd592aeff2e69a79e10f468dfe2ea40ad"
def load(name, path):
    s = importlib.util.spec_from_file_location(name, path)
    m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
bed = load("bed", HERE.parent.parent / "bedrock.py")
sch = load("sch", HERE.parent.parent / "sprint" / "schedule.py")
B, H, NB, MB, G = bed.B, bed.H, sch.N, sch.M, sch.G
A0, V, VB = B * B, B * B * H / 3, B * B * H / 3 / NB
CON = sorted(bed.fractions.items())
F65, F70, F75 = (bed.fractions[z] for z in (65, 70, 75))
V_Q, V_CAS = 2.76e6, 67_390.0  # scenarios, not verified anchors

def _seg_int(Z, z0, z1, f0, f1, kappa):
    if z1 <= 0 or z1 <= z0:
        return np.zeros_like(Z)
    u = np.clip((np.minimum(Z, z1) - z0) / (z1 - z0), 0, 1)
    u0 = np.clip((0 - z0) / (z1 - z0), 0, 1)
    g = lambda u: f0 * u + (f1 - f0) * u ** (kappa + 1) / (kappa + 1)
    return A0 * (z1 - z0) * np.maximum(g(u) - g(np.full_like(Z, u0)), 0)

def rock_cum(Z, kind, datum=62.0, fscale=1.0):
    Z = np.asarray(Z, float)
    if kind == "full":
        return V * (1 - (1 - np.minimum(Z, 12.5) / H) ** 3)
    (e65, f65), (e70, f70), (e75, f75) = [(e - datum, min(f * fscale, 1.0))
                                          for e, f in CON]
    pairs = {"trace_lin": [(f65, f65), (f65, f70), (f70, f75)],
             "trace_lo": [(f65, f65), (f70, f70), (f75, f75)],
             "trace_hi": [(1.0, 1.0), (f65, f65), (f70, f70)]}
    segs = [(a, b, f0, f1) for a, b, (f0, f1) in
            zip([0., e65, e70], [e65, e70, e75], pairs[kind.replace("_tail", "")])]
    if kind == "trace_lin_tail":
        segs.append((e75, 20.0, f75, f75))
    return sum(_seg_int(Z, *seg, 1.) for seg in segs)

def rock_cum_kappa(Z, datum=62., kappa=1., f_below=None, tail_f=0.):
    # kappa=1, f_below=F65, tail_f=0 is exactly trace_lin (diff ~5e-11 blocks)
    Z = np.asarray(Z, float)
    fb = F65 if f_below is None else f_below
    z = [65 - datum, 70 - datum, 75 - datum]
    segs = [(0., z[0], fb, fb), (z[0], z[1], F65, F70),
            (z[1], z[2], F70, F75), (z[2], max(20., z[2]), tail_f, tail_f)]
    return sum(_seg_int(Z, *seg, kappa) for seg in segs)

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
    ascent = np.maximum(force * path / (power * 3600), gang * path / (speed * 3600)) + gang * path / 3600
    return quarry * qscale + setting + level + ascent + np.ceil(z * 10 / 100) * 2

def lanes(z, shift=1.0):
    return np.where(z < H * .5 * shift, 8, np.where(z < H * .75 * shift, 4,
                    np.where(z < H * .9375 * shift, 2, 1))).astype(float)

def sprint_core(rock, blocks, hh, peak, case="base", minutes=8, dress_h=0.0,
                dress_flow=0.0, mu=0.20, grade=0.10, quarry_scale=1.0,
                obstruct_low=1.0, infra=1.0, infra_decay=13.0, nonlocal_=False,
                pool_scale=1.0, annual_scale=1.0, temp_scale=1.0,
                mass=MB, lane_shift=1.0, detail=False):
    workers, avail, direct, _, _, _, _, temp, hm = sch.CASES[case]
    annual, pool = 3000 * avail * annual_scale, workers * direct * pool_scale
    wh = work_hours(hh, case, mu, grade, quarry_scale, mass)
    # Physical cap: rock per band <= blocks per band (uncapped profile
    # corners put rock > pyramid in whole bands; 6,620 excess blocks).
    rock = np.minimum(rock, blocks)
    left = blocks - rock
    assert (left >= 0).all()
    cap = lanes(hh, lane_shift)
    if nonlocal_:
        cap = np.where(hh >= 12.5, cap * obstruct_low * infra, cap * obstruct_low)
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
                    pipeline=temp_y + float(np.max(np.cumsum(labor) + np.cumsum(flow[::-1])[::-1])))
    return years

def sprint(kind="trace_lin", datum=62.0, nb=200, fscale=1.0, **kw):
    blocks, hh, edges = bands(nb)
    rock = (np.zeros_like(blocks) if kind is None else
            np.diff(rock_cum(edges, kind, datum, fscale)) / VB)
    return sprint_core(rock, blocks, hh, 75.0 - datum, **kw)

def sprint_kappa(datum=62., dress=0., obstruct=1., infra=1., decay=13., nb=200, hill=True, **rock_kw):
    blocks, hh, edges = bands(nb)
    rock = np.diff(rock_cum_kappa(edges, datum=datum, **rock_kw)) / VB \
        if hill else np.zeros_like(blocks)
    excess = float(np.maximum(rock - blocks, 0).sum())
    years = sprint_core(rock, blocks, hh, 75 - datum, dress_h=dress,
                        obstruct_low=obstruct, infra=infra, infra_decay=decay)
    return years, excess

HILL = ("datum", "dress_h", "dress_flow", "obstruct_low", "infra", "infra_decay", "fscale")
def S(**kw):
    base = {k: v for k, v in kw.items() if k not in HILL and k != "kind"}
    return 1 - sprint(**kw) / sprint(kind=None, **base)
def S_kappa(**kw):
    return 1 - sprint_kappa(**kw)[0] / sprint_kappa(hill=False)[0]

def interface(datum=62.0, depth=1.27, pscale=1.0):
    per = {z: pscale * sum(math.hypot((x2 - x1) * B / 233, (y2 - y1) * B / 217)  # 233x217 = trace crop box in bedrock.py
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

def implied_yield(hill, mortar=0.05, quarry=V_Q, casing=V_CAS, vpyr=V):
    return (vpyr * (1 - mortar) - casing - hill) / quarry
def channel_yield(block=1.27, channel=0.30):
    return (block / (block + channel)) ** 2

def arm(fn, box, sign, method, seed, budget, popsize, mutation, fill_seed=None):
    """One harness arm: maximise sign*fn, exact counted budget."""
    count, best = [0], [-1e9, None]
    def f(x):
        count[0] += 1
        v = sign * fn(x)
        if v > best[0]:
            best[0], best[1] = v, np.array(x, float)
        return -v
    if method == "DE":
        differential_evolution(f, box, seed=seed, popsize=popsize,
            maxiter=budget // (popsize * len(box)) - 1, polish=False,
            updating="immediate", mutation=mutation, recombination=0.9,
            tol=0, atol=0)
    rng = np.random.default_rng(seed if fill_seed is None else fill_seed)
    lo = np.array([a for a, _ in box]); hi = np.array([b for _, b in box])
    while count[0] < budget:
        f(lo + rng.random(len(box)) * (hi - lo))
    assert count[0] == budget
    return best[0], best[1], count[0]

GENES = dict(mu=(0.05, 0.35), grade=(0.05, 0.20), quarry_scale=(0.25, 2.0),
             dress_h=(0, 160), datum=(60, 63), dress_flow=(0, 0.05),
             obstruct_low=(0.85, 1.0), infra=(1.0, 1.10), infra_decay=(5, 30))
def adversarial(genes, budget, seed):
    names = list(genes); box = [genes[n] for n in names]
    out = {}
    for sign, label in ((-1, "min"), (1, "max")):
        v, x, n = arm(lambda x: S(**dict(zip(names, x))), box, sign, "DE",
                      seed, budget, popsize=80 // len(names),
                      mutation=(0.3, 1.0), fill_seed=seed + 1)
        out[label] = dict(S=float(sign * v), evals=n, x={nm: round(float(t), 4) for nm, t in zip(names, x)})
    return out

def pct(x): return round(100 * x, 3)
CYCLES = []
def cycle(n, name, kill, fact, ok, change):
    CYCLES.append(dict(cycle=n, name=name, kill_bar=kill, fact=fact, passed=bool(ok), change=change))
    print(f"{n:02d} {'PASS' if ok else 'FAIL'} {name}: {fact} -> {change}")
def sweep(n, name, kill, vals, ok, change, fmt=lambda v: str(pct(v))):
    cycle(n, name, kill, " ".join(fmt(v) for v in vals), ok, change)
def _bisect(fn, lo, hi, target=0.):
    flo = fn(lo) - target
    for _ in range(60):
        mid = (lo + hi) / 2
        if (fn(mid) - target) * flo <= 0:
            hi = mid
        else:
            lo, flo = mid, fn(mid) - target
    return (lo + hi) / 2

def corrections():
    R = {}
    repo_years = sch.estimate((8, 8, math.sqrt(101), .20, 300_000, 10, 2), 8, policy="phased")
    assert abs(repo_years - sprint(kind=None)) < 1e-9, "model diverged from repo"
    R["repo_equivalence_years"] = repo_years
    slant = math.hypot(B / 2, H)
    def casing(t):
        k = 1 - t * slant / ((B / 2) * H)
        return V * (1 - k ** 3)
    Vlo, Vhi = (B - .5) ** 2 * (H - .5) / 3, (B + .5) ** 2 * (H + .5) / 3
    R["geometry"] = dict(B=B, V=V, area_lat=2 * B * slant, t_eff_exact=_bisect(casing, 0., 3., V_CAS),
        casing_dyield_t05_15=(casing(1.5) - casing(.5)) / V_Q,
        casing_dyield_t03_20=(casing(2.) - casing(.3)) / V_Q,
        volume_dyield_BH_half_m=.95 * (Vhi - Vlo) / V_Q,
        volume_dyield_BH_pm1_m=.95 * (((B + 1) ** 2 * (H + 1)
                                       - (B - 1) ** 2 * (H - 1)) / 3) / V_Q)
    hills = {k: float(rock_cum(H, k)) for k in ("trace_lo", "trace_lin", "trace_hi")}
    def yld(hill, mortar=.05, cas=V_CAS, vpyr=V, vq=V_Q):
        return (vpyr * (1 - mortar) - cas - hill) / vq
    yc = (yld(hills["trace_hi"], .10, casing(1.5), Vlo, 1.1 * V_Q),
          yld(hills["trace_lo"], 0., casing(.5), Vhi, .9 * V_Q))
    R["balance"] = dict(hills=hills, yield_center=yld(hills["trace_lin"]), yield_interval=list(yc),
        fairplay_hill_required_center=V * .95 - V_CAS - .70 * V_Q,
        note="hill fixed at datum62; datum outside balance, width understated")
    wh_min = float(work_hours(np.linspace(0, H, 2001), "base", .20, .10, 1.).min())
    shell = interface()["shell_frac"]
    R["dress"] = dict(burgos_h_scenario=96, wh_min=wh_min, shell_frac=shell,
        S_base=pct(S_kappa()), S_96_all_rock=pct(S_kappa(dress=96)),
        S_160=pct(S_kappa(dress=160)),
        S_96_interface_only=pct(S_kappa(dress=96 * shell)),
        note="dress<=wh_min => per-band labour does not grow with rock; "
             "0->160 h = 3.25 pp, not ~7")
    box_s = dict(kappa=(.05, 20., 1.), f_below=(F65, 1., (F65 + 1) / 2),
                 tail_f=(0., F75, F75 / 2), datum=(60., 63., 61.5),
                 dress=(0., 96., 48.), obstruct=(.85, 1., .925),
                 infra=(1., 1.1, 1.05), decay=(5., 30., 17.5))
    up = {"kappa", "f_below", "tail_f", "obstruct", "infra", "decay"}
    signs = {}
    for var, (lo_, hi_, mid) in box_s.items():
        vals = [.05, .5, 1, 4, 20] if var == "kappa" else [lo_, mid, hi_]
        if var == "f_below":
            vals = [F65, .85, 1.]
        v = [S_kappa(**{var: x}) for x in vals]
        sgn = 1 if var in up else -1
        signs[var] = bool(all(sgn * (b - a) >= -1e-12 for a, b in zip(v, v[1:])))
    def corners(fix=None, dress_cap=96.):
        box = dict(box_s); box["dress"] = (0., dress_cap, dress_cap / 2)
        lo = {k: (v[0] if k in up else v[1]) for k, v in box.items()}
        hi = {k: (v[1] if k in up else v[0]) for k, v in box.items()}
        for k, v in (fix or {}).items():
            lo[k] = hi[k] = v
        return (S_kappa(**lo), S_kappa(**hi)), sprint_kappa(**hi)[1]
    (sc96, excess_hi), (sc160, _) = corners(), corners(dress_cap=160.)
    R["envelope_empirical"] = dict(signs_grid=signs, box_dress96=[pct(x) for x in sc96],
        box_dress160=[pct(x) for x in sc160],
        excess_blocks_capped_at_hi_corner=excess_hi,
        label="empirical (sign grid + DE), conditional on box and "
              "dress<=160.05; not a bound")
    groups = {"profile(3 vars)": ["kappa", "f_below", "tail_f"], "datum": ["datum"], "dress": ["dress"],
              "obstruct": ["obstruct"], "infra_decay": ["infra", "decay"],
              "profile+datum(joint)": ["kappa", "f_below", "tail_f", "datum"]}
    width = sc96[1] - sc96[0]
    R["voi"] = {}
    for g, ks in groups.items():
        c, _ = corners({k: box_s[k][2] for k in ks})
        R["voi"][g] = dict(interval=[pct(x) for x in c],
            width_reduction_pct=round(100 * (1 - (c[1] - c[0]) / width), 1))
    genes = ["logk", "f_below", "tail_f", "datum", "dress", "obstruct", "infra", "decay"]
    boxes = {"declared": [(math.log10(.05), math.log10(20.)), (F65, 1),
                          (0, F75), (60, 63), (0, 96), (.85, 1), (1, 1.1),
                          (5, 30)],
             "wide": [(-2, 2), (.5, 1), (0, .2), (59, 64), (0, 360), (.3, 1), (1, 1.2), (2, 60)]}
    def eval_s(x):
        d = dict(zip(genes, x)); d["kappa"] = 10 ** d.pop("logk")
        return S_kappa(nb=100, **d)  # nb=100: harness only, envelope nb=200
    R["harness"] = {}
    seed = 20261223
    for bn, box in boxes.items():
        R["harness"][bn] = {}
        for dn, sign in [("min", -1), ("max", 1)]:
            R["harness"][bn][dn] = {}
            for i, method in enumerate(("random", "DE")):
                v, x, n = arm(eval_s, box, sign, method, seed + i, 4000, popsize=10, mutation=(.3, 1.2))
                R["harness"][bn][dn][method] = dict( S_pct=pct(sign * v), evals=n,
                    x={g: round(float(t), 4) for g, t in zip(genes, x)})
            seed += 10
    R["intervals"] = {bn: [min(R["harness"][bn]["min"][m]["S_pct"]
                               for m in ("random", "DE")),
                           max(R["harness"][bn]["max"][m]["S_pct"]
                               for m in ("random", "DE"))] for bn in boxes}
    R["breakevens"] = dict( obstruct=_bisect(lambda o: S_kappa(obstruct=o), .1, 1.),
        dress_h=_bisect(lambda d: S_kappa(dress=d), 0, 2000.),
        obstruct_at_dress96=_bisect(lambda o: S_kappa(obstruct=o, dress=96), .1, 1.),
        dress_at_obstruct85=_bisect(lambda d: S_kappa(dress=d, obstruct=.85), 0, 2000.),
        S_obstruct_05=pct(S_kappa(obstruct=.5)),
        S_obstruct_03=pct(S_kappa(obstruct=.3)))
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
    checks = {name: abs(val - target) < tol for name, val, target, tol in [
        ("S_base_10.646", R["dress"]["S_base"], 10.646, .01),
        ("S_dress96_9.33", R["dress"]["S_96_all_rock"], 9.33, .05),
        ("envelope_lo_4.60", R["envelope_empirical"]["box_dress96"][0], 4.60, .05),
        ("envelope_hi_capped_21.57", R["envelope_empirical"]["box_dress96"][1], 21.57, .05),
        ("breakeven_obstruct_0.499", R["breakevens"]["obstruct"], .499, .01),
        ("breakeven_dress_362.6", R["breakevens"]["dress_h"], 362.6, 2)]}
    checks.update(declared_min_positive=R["intervals"]["declared"][0] > 0,
        wide_min_negative=R["intervals"]["wide"][0] < 0,
        voi_profile_top=R["voi"]["profile(3 vars)"]["width_reduction_pct"]
            >= max(v["width_reduction_pct"] for k, v in R["voi"].items()
                   if "joint" not in k))
    R["equivalence_checks"] = checks
    assert all(checks.values()), checks
    return R

def main():
    t0 = time.perf_counter()
    prereg = HERE / "preregistration.json"
    digest = hashlib.sha256(prereg.read_bytes()).hexdigest()
    assert digest == PREREG_SHA, "preregistration changed"
    hills = {k: float(rock_cum(H, k)) for k in
             ("trace_lo", "trace_lin", "trace_hi", "trace_lin_tail", "full")}
    base = S()
    cycle(1, "replicacao", "|diff|<1e-9", f"S={pct(base)}% ref=10.6458",
          abs(base - 0.10645848608862996) < 1e-9, "base replicada")
    ss = {n: S(nb=n) for n in (50, 100, 200, 400, 800, 1600)}
    cycle(2, "bandas", "|S1600-S200|<0.05pp", " ".join(f"{n}:{pct(v)}" for n, v in ss.items()),
          abs(ss[1600] - ss[200]) < 0.0005, "aliasing morto, nb=200 fica")
    ds = [S(datum=d) for d in (59, 60, 61, 62, 63, 64)]
    sweep(3, "datum", "monotono", ds, all(a > b for a, b in zip(ds, ds[1:])), "datum driver confirmado")
    dr = [S(dress_h=d) for d in (0, 80, 160, 320, 640)]
    sweep(4, "dress", "S(320)>0", dr, dr[3] > 0, "dress-labor nao inverte nem 2x cap")
    cycle(5, "obstruct", "local>0 nao-local<0", f"local0.70={pct(S(obstruct_low=0.70))} "
          f"nonlocal0.85={pct(S(obstruct_low=0.85, nonlocal_=True))}",
          S(obstruct_low=0.70) > 0 > S(obstruct_low=0.85, nonlocal_=True),
          "sinal negativo=artefato nao-localidade, robusto")
    inf = [S(infra=1.1, infra_decay=d) for d in (2, 5, 13, 30, 60)]
    sweep(6, "infra", "base<S<nao-local", inf, all(base < v < S(infra=1.1, nonlocal_=True) for v in inf),
          "infra local precificada por decay")
    shell = interface()["shell_frac"]
    df = [S(dress_flow=shell * k) for k in (0, 1, 2, 4)]
    sweep(7, "dress_flow", "S(casca)>8%", df, df[1] > 0.08, "flow de interface nao mata desconto")
    sh = [interface(pscale=p)["shell_frac"] for p in (0.8, 1.0, 1.2)]
    sweep(8, "perimetro", "shell<5%", sh, max(sh) < 0.05, "erro de trace +-20% nao muda bound")
    ks = [S(kind=k) for k in ("trace_lo", "trace_lin", "trace_lin_tail", "trace_hi", "full")]
    sweep(9, "kinds", "ordem estrita", ks, all(a < b for a, b in zip(ks, ks[1:])),
          "perfil=incerteza dominante")
    fs = [S(fscale=f) for f in (0.9, 1.0, 1.1)]
    sweep(10, "fracoes", "mudanca<3pp", fs, fs[2] - fs[0] < 0.03,
          "erro correlacionado de contorno limitado")
    cm = [S(case=c, minutes=m) for c in sch.CASES for m in (8, 15)]
    cycle(11, "cases/minutes", "spread<1pp",
          f"min={pct(min(cm))} max={pct(max(cm))}", max(cm) - min(cm) < 0.01,
          "cenario do repo nao decide S")
    ex = [S(mu=mu, grade=g, quarry_scale=q) for mu in (0.05, 0.35)
          for g in (0.05, 0.20) for q in (0.25, 2.0)]
    cycle(12, "mu/grade/quarry", "S>5% cantos", f"min={pct(min(ex))} max={pct(max(ex))}", min(ex) > 0.05,
          "fisica de haul nao e driver")
    for n, name, kill, vals, ok, change in [ (13, "pool", "S>0", [S(pool_scale=p) for p in (0.5, 1.0, 2.0)],
             None, "escala de mao-de-obra nao inverte"),
            (15, "temporary", "S(x3)>5%", [S(temp_scale=t) for t in (0, 1, 3, 6)], 2,
             "obras temporarias diluem, nao matam"),
            (16, "massa bloco", "S>5%", [S(mass=MB * k) for k in (0.5, 1.0, 2.0)],
             None, "massa nao decide"),
            (17, "lanes", "S>5%", [S(lane_shift=k) for k in (0.8, 1.0, 1.2)],
             None, "schedule de lanes nao decide")]:
        sweep(n, name, kill, vals, all(v > 0 for v in vals) if ok is None else vals[ok] > 0.05, change)
        if n == 13:
            ann = [S(annual_scale=a) for a in (0.5, 1.0, 2.0)]
            sweep(14, "horas", "cancela", ann, max(ann) - min(ann) < 1e-12, "calendario fora da razao")
    d = sprint(detail=True)
    cycle(18, "pipeline", "resource<=pipeline", f"seq={d['years']:.2f} pipe={d['pipeline']:.2f} "
          f"res={d['resource']:.2f}",
          d["resource"] <= d["pipeline"] <= d["temp"] + d["flow"] + d["labor"],
          "sequencial vs pipeline precificado, ordem valida")
    eps_s = []
    z = np.arange(0.025, H, 0.05); ag = A0 * (1 - z / H)**2
    edges = np.arange(0, H + 0.05, 0.05)
    f = np.minimum(1, np.diff(rock_cum(edges, "trace_lin")) / (ag * 0.05))
    r = 1 - f
    for eps in (0.0, 0.01, 0.05, 0.2):
        t = lambda rr: (ag * (rr / (rr + eps) if eps else (rr > 0))).sum()
        eps_s.append(1 - t(r) / t(np.ones_like(r)))
    sweep(19, "fiada eps", "eps0=0<eps>0", eps_s,
          eps_s[0] == 0.0 < eps_s[1] < eps_s[2], "S=0 era descontinuidade")
    ys = [implied_yield(hills["trace_hi"], m) for m in (0, 0.05, 0.10, 0.15)]
    sweep(20, "mortar", "yield>0.60", ys, min(ys) > 0.60,
          "mortar nao dissolve tensao", fmt=lambda v: f"{v:.3f}")
    yc = [implied_yield(hills["trace_lin"], casing=V_CAS * k) for k in (0, 1, 2)]
    sweep(21, "casing", "mudanca<0.03", yc, yc[0] - yc[2] < 0.03,
          "FAIL no range x0-x2; geometria da termo pequeno",
          fmt=lambda v: f"{v:.3f}")
    yq = [implied_yield(hills["trace_hi"], 0.10, quarry=V_Q * k)
          for k in (0.8, 1.0, 1.2)]
    sweep(22, "quarry", "K3 inverte so +20%", yq, yq[1] > 0.65 > yq[2],
          "escape=quarry subcontada precificado", fmt=lambda v: f"{v:.3f}")
    yv = [implied_yield(hills["trace_lin"], vpyr=V * k) for k in (0.95, 1.0, 1.05)]
    sweep(23, "volume piramide", "mudanca<0.05", yv, yv[2] - yv[0] < 0.05,
          "FAIL no range +-5%; geometria da termo pequeno",
          fmt=lambda v: f"{v:.3f}")
    cy = [channel_yield(b, c) for b in (1.0, 1.27) for c in (0.30, 0.457)]
    sweep(24, "canal grade", "yield<=0.70", cy, max(cy) <= 0.70,
          "grade de canais incompativel c/ trace", fmt=lambda v: f"{v:.3f}")
    y_imp = implied_yield(hills["trace_lin"])
    q_need = (V * 0.95 - V_CAS - hills["trace_lin"]) / 0.65
    under, reuse = q_need / V_Q - 1, (y_imp - 0.65) / 0.35
    cycle(25, "escapes", "<50%", f"undercount={pct(under)}% reuso={pct(reuse)}%",
          under < 0.5 and reuse < 0.5, "escapes plausiveis, nomeados")
    hill_req = V * 0.95 - V_CAS - 0.70 * V_Q
    cycle(26, "Fairplay", "exigida>trace_hi", f"exigida={hill_req:,.0f} trace_hi={hills['trace_hi']:,.0f}",
          hill_req > hills["trace_hi"], "tres fontes moles nao fecham juntas")
    adv3 = adversarial({k: GENES[k] for k in ("datum", "dress_h", "obstruct_low")}, 20000, 777)
    cycle(27, "adversarial 3 genes", "min>0 DE20k",
          f"min={pct(adv3['min']['S'])} max={pct(adv3['max']['S'])} "
          f"x={adv3['min']['x']}", adv3["min"]["S"] > 0,
          "canto dress+datum+obstruct nao inverte")
    adv = adversarial(GENES, 4000, 20261223)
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
    pert = [S(**dict(zip(names, np.clip( x0 * (1 + rng.normal(0, 0.02, len(names))), lo, hi))))
        for _ in range(1000)]
    cycle(29, "perturbacao min", "mediana>0 regime", f"mediana={pct(float(np.median(pert)))} "
          f"p5={pct(float(np.percentile(pert, 5)))}",
          np.median(pert) > 0, "minimo e regime, nao pico")
    lines = len(Path(__file__).read_text().splitlines())
    cycle(30, "menos linhas", "<503 + equivalencia", f"arquivo={lines} linhas vs 503 PR; S={pct(base)} "
          f"shell={pct(shell)} yield_min={ys[2]:.3f}",
          lines < 503 and abs(base - 0.10645848608862996) < 1e-9,
          "replicacao enxuta provada")
    corr = corrections()
    print(f"corrections: envelope {corr['envelope_empirical']['box_dress96']} "
          f"declared {corr['intervals']['declared']} breakevens "
          f"obstruct={corr['breakevens']['obstruct']:.3f} "
          f"dress={corr['breakevens']['dress_h']:.1f}h VOI joint "
          f"{corr['voi']['profile+datum(joint)']['width_reduction_pct']}% "
          f"checks {sum(corr['equivalence_checks'].values())}/"
          f"{len(corr['equivalence_checks'])} PASS")
    wall = time.perf_counter() - t0
    passed = sum(c["passed"] for c in CYCLES)
    print(f"\n{passed}/30 cycles PASS; wall {wall:.1f}s local CPU, no GPU")
    (HERE / "results.json").write_text(json.dumps(
        dict(prereg_sha=digest, cycles=CYCLES, passed=passed, wall_secs=round(wall, 1), S_base=base,
             interval_local=[s_min, s_max], shell_frac=shell, hills=hills,
             lines=lines, corrections=corr), indent=1, default=float))

if __name__ == "__main__":
    main()

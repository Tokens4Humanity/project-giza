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
    left, peak = blocks - rock, 75.0 - datum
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
          "sequencial e conservador, ordem valida")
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
          yc[0] - yc[2] < 0.03, "casing fraco nao decide")
    yq = [implied_yield(hills["trace_hi"], 0.10, quarry=V_Q * k) for k in (0.8, 1.0, 1.2)]
    cycle(22, "quarry", "K3 inverte so +20%", " ".join(f"{v:.3f}" for v in yq),
          yq[1] > 0.65 > yq[2], "escape=quarry subcontada precificado")
    yv = [implied_yield(hills["trace_lin"], vpyr=V_PYR * k) for k in (0.95, 1.0, 1.05)]
    cycle(23, "volume piramide", "mudanca<0.05", " ".join(f"{v:.3f}" for v in yv),
          yv[2] - yv[0] < 0.05, "volume nao decide")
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
    wall = time.perf_counter() - t0
    passed = sum(c["passed"] for c in CYCLES)
    print(f"\n{passed}/30 cycles PASS; wall {wall:.1f}s local CPU, no GPU")
    print("no extra compute needed" if wall < 600 else "wall >10min")
    (HERE / "results.json").write_text(json.dumps(
        dict(prereg_sha=digest, cycles=CYCLES, passed=passed, wall_secs=round(wall, 1),
             S_base=base, interval_local=[s_min, s_max], shell_frac=shell,
             hills=hills, lines=lines), indent=1, default=float))

if __name__ == "__main__":
    main()

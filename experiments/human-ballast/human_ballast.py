#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Issue #18: walking down vs riding down (human ballast), full shift.

Standard library only, deterministic. Reproduces, in order:
 1. variant-J force validation (58 stall / 59 move / 60, post=0.15 stall);
 2. discrete-event 8 h shift at 73.3 m, walking vs pure riding, with
    eligibility as a prior partition of the rider pool;
 3. a descriptive corner-grid screen over three policy families
    (finite grid, favorable uncertainty corner; NOT a certified bound,
    eliminates nothing) against walking in the same scenario;
 4. a paired race of one fixed partial-ballast candidate (imported as a
    constant; the wider search that produced it is NOT reproduced here
    and no optimality claim is made for it) against walking on 300
    fresh Latin-hypercube scenarios from the same uncertainty
    distribution used for screening/selection. The bootstrap CI is
    conditional on the declared ranges and model, not a CI for the
    real world.

Geometry/formulas follow twin/variants.js variant J. Handling times are
premises, not measurements. A passing/failing simulation is not evidence
for historical use.
"""
import csv, heapq, math, random, statistics, sys
from pathlib import Path

H, Z, G = 73.3, 57.575, 9.81
BETA = math.atan2(H, Z); SN, CS = math.sin(BETA), math.cos(BETA)
SLOPE = math.hypot(H, Z); SHIFT_MIN = 480.0
HAUL_CREW, RIDER_KG, CAR_KG, PAYLOAD = 48, 70, 200, 2500

def _check(cond, msg):
    if not cond: raise ValueError(msg)
def _domain(mu=None, post=None, workers=None, frac=None, riders=None):
    if mu is not None: _check(math.isfinite(mu) and 0 <= mu < math.tan(BETA), "mu out of domain")
    if post is not None: _check(math.isfinite(post) and post >= 0, "post out of domain")
    if workers is not None: _check(isinstance(workers,(int,float)) and math.isfinite(workers) and workers > 0, "workers must be > 0")
    if frac is not None: _check(math.isfinite(frac) and 0 <= frac <= 1, "eligible_frac must be in [0,1]")
    if riders is not None: _check(math.isfinite(riders) and riders >= 0, "riders must be >= 0")

def need_n(mu, post):
    _domain(mu=mu, post=post)
    return (PAYLOAD + CAR_KG) * G * (SN + mu * CS) * math.exp(2 * BETA * post)
def per_kg(mu):
    _domain(mu=mu)
    return G * (SN - mu * CS)
def margin_n(riders, mu, post):
    _domain(mu=mu, post=post, riders=riders)
    return (riders * RIDER_KG + CAR_KG) * per_kg(mu) - need_n(mu, post)
def min_riders(mu, post):
    return math.floor((need_n(mu, post) / per_kg(mu) - CAR_KG) / RIDER_KG) + 1
def haul_up_min(mu, crew=HAUL_CREW, power_w=80):
    _domain(mu=mu); _check(crew > 0 and power_w > 0, 'crew/power must be > 0')
    force = PAYLOAD * G * (SN + mu * CS)
    return SLOPE / min(0.65, crew * power_w / force) / 60.0

# --- discrete-event shift (nominal premises) ---
def walking_shift(workers, mu=0.20, load_min=5.0, unload_min=3.0):
    _domain(mu=mu, workers=workers); _check(load_min >= 0 and unload_min >= 0, 'handling times must be >= 0')
    crews = workers // HAUL_CREW; stones = 0; ready = [0.0] * crews
    while crews:
        i = min(range(crews), key=lambda k: ready[k])
        t = ready[i] + load_min + haul_up_min(mu) + unload_min
        if t > SHIFT_MIN: break
        stones += 1; ready[i] = t + SLOPE / 60.0  # walk down 1.0 m/s
    return stones, stones / (workers * 8)

def riding_shift(workers=288, eligible_frac=1.0, riders_per=60, mu=0.20, post=0.08):
    """End crews 2x48; rider pool = rest. Eligibility is a prior partition:
    only round(frac*pool) may ever board; ineligible stay charged all shift.
    Riders start staged above (variant-J premise); reset climb charged."""
    _domain(mu=mu, post=post, workers=workers, frac=eligible_frac, riders=riders_per)
    rider_pool = workers - 2 * HAUL_CREW
    _check(rider_pool > 0, "workers must exceed end crews")
    eligible = int(round(eligible_frac * rider_pool))
    if eligible < riders_per or riders_per < min_riders(mu, post):
        return 0, 0.0, eligible, rider_pool
    travel = SLOPE / 0.35 / 60.0
    cycle = max(5.0, 4.0) + travel + max(3.0, 3.0) + 0.7 * travel
    climb = SLOPE / 0.5 / 60.0
    top = [0.0] * eligible; heapq.heapify(top)
    stones = 0; lift_free = 0.0
    while True:
        avail = [heapq.heappop(top) for _ in range(riders_per)]
        start = max(lift_free, max(avail))
        if start + max(5.0, 4.0) + travel > SHIFT_MIN: break
        stones += 1; lift_free = start + cycle
        bottom = start + max(5.0, 4.0) + travel + 3.0
        for _ in range(riders_per): heapq.heappush(top, bottom + climb)
    return stones, stones / (workers * 8), eligible, rider_pool

# --- analytic family models (continuous relaxation, declared) ---
UNCERTAINTY = {"mu": (.17, .22), "post": (.04, .11), "load_min": (3, 7),
               "board_min": (2, 6), "unload_min": (2, 4),
               "alight_min": (1.5, 4.5), "climb_ms": (.35, .65)}
FAVORABLE = {k: (v[1] if k == "climb_ms" else v[0]) for k, v in UNCERTAINTY.items()}

def walk_rate(s):  # stones per worker-hour
    cycle = s["load_min"] + haul_up_min(s["mu"]) + s["unload_min"] + SLOPE / 60
    return 60.0 / cycle / HAUL_CREW

def simulate(family, x, s):
    """Return (stones/shift, workers). x[-1] = walking workers mixed in."""
    _check(all(math.isfinite(v) and v >= 0 for v in x), "decision values must be finite and >= 0")
    _check(all(math.isfinite(s[k]) for k in UNCERTAINTY), "scenario values must be finite")
    walk_w = x[-1]; walk_stones = walk_w * walk_rate(s) * 8
    if family == "riders":
        lanes, riders, v, end_crews, pool_mult = x[:5]
        if margin_n(riders, s["mu"], s["post"]) <= 0:
            return walk_stones, lanes * (end_crews * 48 + riders * pool_mult) + walk_w
        travel = SLOPE / v / 60
        cycle = max(s["load_min"], s["board_min"]) + travel + \
            max(s["unload_min"], s["alight_min"]) + .7 * travel
        reset = travel + s["alight_min"] + SLOPE / s["climb_ms"] / 60
        pool = riders * pool_mult * max(1.0, reset / cycle)
        rate = lanes * min(1 / cycle, pool / (riders * reset))
        return rate * SHIFT_MIN + walk_stones, lanes * (end_crews * 48 + pool) + walk_w
    if family == "partial":
        units, assist, sets = x[:3]
        net = need_n(s["mu"], s["post"]) - (assist * 70 + 200) * per_kg(s["mu"])
        haul = SLOPE / .35 / 60 if net <= 0 else SLOPE / min(.65, 48 * 80 / net) / 60
        crew_cycle = s["load_min"] + haul + s["unload_min"] + SLOPE / 60
        rider_cycle = haul + s["alight_min"] + SLOPE / s["climb_ms"] / 60
        rate = units / max(crew_cycle, rider_cycle / sets)
        return rate * SHIFT_MIN + walk_stones, units * (48 + assist * sets) + walk_w
    if family == "inert":
        lanes, mass, v, reset_crew = x[:4]
        if (mass + 200) * per_kg(s["mu"]) - need_n(s["mu"], s["post"]) <= 0:
            return walk_stones, lanes * (48 + reset_crew) + walk_w
        travel = SLOPE / v / 60
        cycle = max(s["load_min"], 1) + travel + s["unload_min"] + .7 * travel
        reset = mass * G * H / (reset_crew * 80 * .7) / 60
        rate = lanes * min(1 / cycle, 1 / reset)
        return rate * SHIFT_MIN + walk_stones, lanes * (48 + reset_crew) + walk_w
    raise ValueError(family)

def corner_grid_screen():
    grids = {"riders": [[l, 60, .35, 2, 1.0, 0] for l in (1, 2, 4)],  # end_crews=2, as discrete shift
             "partial": [[u, a, st, 0] for u in (1, 3, 6) for a in (30, 58) for st in (1, 2)],
             "inert": [[l, m, .35, 96, 0] for l in (1, 2, 4) for m in (3500, 5000)]}
    return {f: max(simulate(f, x, FAVORABLE)[0] / (simulate(f, x, FAVORABLE)[1] * 8)
                   for x in g) for f, g in grids.items()}

def lhs(n, seed):
    _check(isinstance(n,int) and n > 0, "n must be a positive int")
    rng = random.Random(seed); cols = {}
    for name, (lo, hi) in UNCERTAINTY.items():
        perm = list(range(n)); rng.shuffle(perm)
        cols[name] = [lo + (hi - lo) * (perm[i] + rng.random()) / n for i in range(n)]
    return [{k: cols[k][i] for k in UNCERTAINTY} for i in range(n)]

# Fixed partial candidate imported from a prior local search NOT
# reproduced in this script; no optimality claim (fractional relaxation):
# ~1.002 units x (48 haul + ~2.738 assisting riders x 1.0 sets) + ~240 walking.
CANDIDATE = [1.002, 2.738, 1.0, 240.156]

def race(n=300, seed=99):
    _check(isinstance(n,int) and n > 0, "n must be a positive int")
    fresh = lhs(n, seed)
    walk = [walk_rate(s) for s in fresh]
    cand = []
    for s in fresh:
        st, w = simulate("partial", CANDIDATE, s); cand.append(st / (w * 8))
    diffs = [a - b for a, b in zip(cand, walk)]
    rng = random.Random(5)
    boots = sorted(statistics.mean(rng.choices(diffs, k=n)) for _ in range(1000))
    return statistics.mean(walk), statistics.mean(cand), statistics.mean(diffs), boots[25], boots[974]

def main():
    rows = []
    assert min_riders(.20, .08) == 59
    assert margin_n(58, .20, .08) <= 0 < margin_n(59, .20, .08)
    assert margin_n(60, .20, .15) <= 0
    print(f"validation: minRiders={min_riders(.20,.08)} margin58={margin_n(58,.20,.08):.0f}N "
          f"margin59={margin_n(59,.20,.08):.0f}N margin60={margin_n(60,.20,.08):.0f}N "
          f"post0.15/60={margin_n(60,.20,.15):.0f}N beta={math.degrees(BETA):.2f}deg slope={SLOPE:.2f}m")
    st, rate = walking_shift(288); rows.append(("walking_288", st, round(rate, 4)))
    print(f"walking 288 workers: {st} stones, {rate:.4f} stones/worker-hour")
    for elig in (.25, .50, 1.00):
        st, rate, eligible, pool = riding_shift(eligible_frac=elig)
        rows.append((f"riding_elig{elig}", st, round(rate, 4)))
        print(f"riding elig={elig:.0%} ({eligible}/{pool} eligible): {st} stones, {rate:.4f}")
    print(f"feasibility: post=0.12 needs {min_riders(.20,.12)} riders; mu=0.22 needs {min_riders(.22,.08)}")
    screen = corner_grid_screen(); walk_fav = walk_rate(FAVORABLE)
    print(f"corner-grid screen (descriptive, not a bound; walking same scenario {walk_fav:.4f}): " +
          ", ".join(f"{f}={v:.4f}" for f, v in screen.items()))
    for f, v in screen.items(): rows.append((f"screen_{f}", "", round(v, 4)))
    wm, cm, diff, lo, hi = race()
    rows.append(("race_walking_mean", "", round(wm, 4)))
    rows.append(("race_partial_mean", "", round(cm, 4)))
    print(f"paired race 300 fresh scenarios: walking {wm:.4f} vs partial {cm:.4f}, "
          f"diff {diff:.5f}, 95% CI [{lo:.5f}, {hi:.5f}]")
    out = Path(__file__).with_name("results.csv")
    with out.open("w", newline="") as fh:
        w = csv.writer(fh); w.writerow(["case", "stones_per_shift", "stones_per_worker_hour"]); w.writerows(rows)
    print(f"wrote {out.name}")
    return 0

if __name__ == "__main__":
    sys.exit(main())

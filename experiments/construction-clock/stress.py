# SPDX-License-Identifier: Apache-2.0
"""Stress the lane with speed, fatigue, quarry output and random times."""
import argparse
import statistics
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from clock import simulate
from study import table

OUT = Path(__file__).resolve().parent / "stress.csv"
RUNS = 100                             # seeds for each case that varies
POLICIES = ("loaded-priority", "alternating")
CREWS = (8, 12, 16, 24)
# Hourly output in the cool trial of Smallcombe et al. 2022: about 20% lower
# after lunch and 17% lower in hour six. Hours seven and eight repeat six.
SHAPE = (1, 1, 1, 1, .8, .83, .83, .83)


def capacity(wbgt):
    """Work capacity over six hours, same paper, table 2, 12.6-33.4 C."""
    one_hour = 100 / (1 + (33.63 / wbgt) ** -6.33)
    base, hot = .65 * 6 + 1.3, 1.1 * 6 + .98
    if wbgt <= 29.4:
        extra = (wbgt - 12.6) / 16.8 * base
    else:
        extra = (33.4 - wbgt) / 4 * base + (wbgt - 29.4) / 4 * hot
    return (one_hour - extra) / 100


def pace(wbgt=None):
    level = 1 if wbgt is None else capacity(wbgt)
    return tuple(round(x * level, 4) for x in SHAPE)


MIXES = {
    "favorable": dict(v_up=.34, vary_move=.05, vary_work=.1, top_min=5,
                      set_min=10, supply_min=7, supply_start=8),
    "middle": dict(v_up=.27, pace=pace(), vary_move=.1, vary_work=.36,
                   restart_s=30, top_min=10, set_min=30, supply_min=8,
                   supply_start=8),
    "hard": dict(v_up=.20, pace=pace(25), vary_move=.2, vary_work=.36,
                 restart_s=60, top_min=20, set_min=60, supply_min=10,
                 supply_start=4)}


def cases():
    """Yield (test, case, measure, inputs)."""
    for policy in POLICIES:
        lane = {"policy": policy, "spacing_m": 100}
        for bays in (100, 50):
            for speed in (.14, .20, .27, .30, .34):
                for n in CREWS:
                    yield "speed", f"{speed} m/s", "delivered", {
                        **lane, "spacing_m": bays, "v_up": speed, "crews": n}
        for heat in (None, 25, 30):
            for n in CREWS:
                yield "fatigue", f"WBGT {heat} C" if heat else "cool", \
                    "delivered", {**lane, "crews": n, "pace": pace(heat)}
        for cv in (0, .05, .1, .2, .3):
            for n in CREWS:
                yield "trip variation", f"{cv:.0%}", "delivered", {
                    **lane, "crews": n, "vary_move": cv}
        for bays in (50, 75, 109):
            yield "trip variation", "10%", "delivered", {
                **lane, "spacing_m": bays, "crews": 12, "vary_move": .1}
        for n in (8, 12):
            for lost in (0, 30, 60, 120, 240):
                yield "restart, 10% variation", f"{lost} s", "delivered", {
                    **lane, "crews": n, "vary_move": .1, "restart_s": lost}
    for rate in (.05, .071, .26):
        for men in (231, 600, 845, 1200, 1500):
            for stock in (1, 8):
                yield "quarry", f"{rate} blocks per man-day, {men} men, " \
                    f"{stock} in stock", "delivered", {
                        "policy": "alternating", "spacing_m": 100,
                        "crews": 12, "supply_min": round(480 / rate / men, 4),
                        "vary_supply": 1, "supply_start": stock}
    for name, mix in MIXES.items():
        for policy in POLICIES:
            for bays in (100, 50):
                for n in CREWS:
                    yield "combined", name, "set", {
                        "policy": policy, "spacing_m": bays, "crews": n,
                        "vary_supply": 1, "base_min": 5, "top_slots": 3,
                        "top_room": 0, "set_teams": 8, "stock_max": 6, **mix}


def one(job):
    measure, config, seed = job
    return simulate(bay_up=2, seed=seed, **config)[0][measure]


def sweep():
    todo = list(cases())
    runs = [RUNS if any(c.get(k) for k in
                        ("vary_move", "vary_work", "vary_supply")) else 1
            for *_, c in todo]
    jobs = [(measure, c, seed) for (_, _, measure, c), n in zip(todo, runs)
            for seed in range(n)]
    with ProcessPoolExecutor() as pool:
        got = list(pool.map(one, jobs, chunksize=25))
    rows, at = [], 0
    for (test, case, measure, c), n in zip(todo, runs):
        part, at = sorted(got[at:at + n]), at + n
        rows.append({
            "test": test, "case": case, "policy": c["policy"],
            "bay_spacing_m": c["spacing_m"], "crews": c["crews"],
            "measure": measure, "runs": n,
            "median": f"{statistics.median(part):g}",
            "p10": part[n // 10], "p90": part[n * 9 // 10]})
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true",
                        help="compare with the stored table, write nothing")
    check = parser.parse_args().check
    rows = sweep()
    if not check:
        OUT.write_text(table(rows), encoding="utf-8")
    elif OUT.read_text(encoding="utf-8") != table(rows):
        raise SystemExit("stress.csv differs from a fresh run")
    for r in rows:
        print(*r.values())

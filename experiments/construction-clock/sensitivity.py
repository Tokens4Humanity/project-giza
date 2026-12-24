# SPDX-License-Identifier: Apache-2.0
"""Vary five assumed inputs, one at a time, with bays at 100 and 150 m."""
import argparse
from pathlib import Path

from clock import simulate
from study import table

HERE = Path(__file__).resolve().parent
BASE = {"top_min": 5, "base_min": 0, "gap_m": 20, "bay_down": 2, "bay_up": 2}
VALUES = {
    "top_min": (0, 2, 4, 5, 6, 8, 10, 15, 20, 30),
    "base_min": (0, 1, 2, 3, 5, 10, 15, 20, 30),
    "gap_m": (5, 10, 20, 30, 40, 60, 80),
    "bay_down": (1, 2, 3, 4),
    "bay_up": (1, 2, 3, 4),
}
CREWS = range(1, 25)
CLOSURE_VALUES = {"gap_m": (5, 20, 40, 80), "bay_down": (1, 2, 4),
                  "bay_up": (1, 2, 4)}


def sweep():
    rows = []
    for policy in ("loaded-priority", "alternating"):
        for spacing in (100, 150):
            for name, values in VALUES.items():
                for value in values:
                    got = [simulate(policy=policy, spacing_m=spacing,
                                    crews=n, **{**BASE, name: value}
                                    )[0]["delivered"] for n in CREWS]
                    best = max(got)
                    rows.append({
                        "policy": policy, "bay_spacing_m": spacing,
                        "input": name, "value": value,
                        "is_base": value == BASE[name],
                        **{f"delivered_{n}_crews": got[n - 1]
                           for n in (7, 8, 9, 10, 12, 16, 24)},
                        "best_delivered": best,
                        "fewest_crews_for_best": got.index(best) + 1})
    return rows


def closures():
    """Repeat the three spacing inputs with one 15-minute closure."""
    rows = []
    for policy in ("loaded-priority", "alternating"):
        for crews in (8, 12):
            for name, values in CLOSURE_VALUES.items():
                for value in values:
                    got = sorted(
                        simulate(policy=policy, crews=crews,
                                 closures=((seg, start, 15),),
                                 **{**BASE, name: value})[0]["delivered"]
                        for seg in range(8)
                        for start in (90, 120, 150, 180, 210, 240))
                    rows.append({
                        "policy": policy, "crews": crews, "input": name,
                        "value": value, "is_base": value == BASE[name],
                        "min_delivered": got[0],
                        "median_delivered": got[len(got) // 2],
                        "max_delivered": got[-1]})
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true",
                        help="compare with stored tables, write nothing")
    check = parser.parse_args().check
    for name, rows in (("sensitivity.csv", sweep()),
                       ("sensitivity-closures.csv", closures())):
        path, text = HERE / name, table(rows)
        if not check:
            path.write_text(text, encoding="utf-8")
        elif path.read_text(encoding="utf-8") != text:
            raise SystemExit(f"{name} differs from a fresh run")
        print(f"{name}: {len(rows)} rows")

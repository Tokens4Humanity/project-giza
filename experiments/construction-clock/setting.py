# SPDX-License-Identifier: Apache-2.0
"""Add block setting after unloading: teams, time per block and stock."""
import argparse
from pathlib import Path

from clock import simulate
from study import table

OUT = Path(__file__).resolve().parent / "setting.csv"


def sweep():
    rows = []
    for policy in ("loaded-priority", "alternating"):
        for minutes in (5, 10, 15, 20, 30, 60, 120):
            for teams in (1, 2, 3, 4, 6, 8, 12, 16):
                for stock in (0, 6, None):
                    s, _ = simulate(
                        policy=policy, crews=12, bay_up=2, top_min=10,
                        top_slots=2, top_room=0, set_min=minutes,
                        set_teams=teams, stock_max=stock)
                    rows.append({
                        "policy": policy, "setting_min": minutes,
                        "teams": teams, "stock_limit":
                        "unlimited" if stock is None else stock,
                        "reached_summit": s["delivered"],
                        "unloaded": s["unloaded"], "set": s["set"],
                        "peak_stock": s["peak"]["stock"],
                        "sustains": s["sustains"]})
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
        raise SystemExit("setting.csv differs from a fresh run")
    for r in rows:
        print(*r.values())

# SPDX-License-Identifier: Apache-2.0
"""Limit how many crews unload at the summit, with bays at 100 m."""
import argparse
from pathlib import Path

from clock import simulate
from study import table

OUT = Path(__file__).resolve().parent / "summit.csv"
CREWS = range(6, 25)


def sweep():
    rows = []
    for policy in ("loaded-priority", "alternating"):
        for minutes in (5, 8, 10, 15, 20, 30):
            for slots in (1, 2, 3, 4, None):
                # Room: loaded crews that can queue at the summit.
                for room in (0, 2, None) if slots else (None,):
                    got = [simulate(policy=policy, crews=n, bay_up=2,
                                    top_min=minutes, top_slots=slots,
                                    top_room=room)[0]["unloaded"]
                           for n in CREWS]
                    best = max(got)
                    rows.append({
                        "policy": policy, "summit_turnaround_min": minutes,
                        "slots": slots or "unlimited",
                        "queue_room": "unlimited" if room is None else room,
                        **{f"unloaded_{n}_crews": got[n - CREWS[0]]
                           for n in (8, 10, 12, 16, 24)},
                        "best_unloaded": best,
                        "fewest_crews_for_best": CREWS[got.index(best)]})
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
        raise SystemExit("summit.csv differs from a fresh run")
    for r in rows:
        print(*r.values())

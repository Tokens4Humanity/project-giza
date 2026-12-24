# SPDX-License-Identifier: Apache-2.0
"""Rebuild the comparison, extension tables and replay logs."""
import argparse
import csv
import io
import json
from pathlib import Path

from clock import PATH_RATIO, bound_m, simulate

HERE = Path(__file__).resolve().parent
PUBLISHED = HERE.parent / "return-traffic" / "results.csv"
FINITE = {"bay_up": 2}
REPLAYS = {
    "priority-100m": ("Loaded priority · bays 100 m · 8 crews",
                      dict(spacing_m=100, crews=8, **FINITE)),
    "priority-150m": ("Loaded priority · bays 150 m · 8 crews",
                      dict(spacing_m=150, crews=8, **FINITE)),
    "alternating-150m": ("Alternating · bays 150 m · 8 crews",
                         dict(spacing_m=150, crews=8,
                              policy="alternating", **FINITE)),
    "priority-closure": ("Loaded priority · bays 100 m · 15 min closure",
                         dict(spacing_m=100, crews=8,
                              closures=((3, 120, 15),), **FINITE)),
    "summit-2-places": ("Summit · 2 unloading places · 12 crews",
                        dict(crews=12, top_min=10, top_slots=2,
                             top_room=0, **FINITE)),
    "summit-1-place": ("Summit · 1 unloading place · 12 crews",
                       dict(crews=12, top_min=10, top_slots=1,
                            top_room=0, **FINITE)),
    "setting-4-teams": ("Setting · 30 min per block · 4 teams",
                        dict(crews=12, top_min=10, top_slots=2, top_room=0,
                             set_min=30, set_teams=4, stock_max=6,
                             **FINITE)),
    "setting-2-teams": ("Setting · 30 min per block · 2 teams",
                        dict(crews=12, top_min=10, top_slots=2, top_room=0,
                             set_min=30, set_teams=2, stock_max=6,
                             **FINITE)),
}


def table(rows):
    out = io.StringIO()
    writer = csv.DictWriter(out, list(rows[0]), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def comparison():
    """Run the 42 published cases and place both answers side by side."""
    rows = []
    with PUBLISHED.open(newline="") as source:
        for r in csv.DictReader(source):
            gap = r["bay_spacing_m"]
            s, _ = simulate(
                height_m=float(r["height_m"]),
                interval_min=float(r["interval_min"]),
                spacing_m=None if gap == "none" else float(gap),
                dedicated=r["mode"] == "dedicated")
            rows.append({
                "height_m": r["height_m"], "interval_min": r["interval_min"],
                "mode": r["mode"], "bay_spacing_m": gap,
                "published_departures": int(r["departures"]),
                "departures": s["departures"],
                "published_delivered": int(r["top_arrivals"]),
                "delivered": s["delivered"],
                "published_returned": int(r["returns_completed"]),
                "returned": s["returned"],
                "published_peak_lane": int(r["peak_on_lane"]),
                "peak_lane": s["peak"]["lane"],
                "published_sustains": r["verdict"] == "sustains interval",
                "sustains": s["sustains"]})
    return rows


def extensions():
    rows = []

    def add(test, **changes):
        c = {"crews": 8, "spacing_m": 100, "base_min": 0,
             "policy": "loaded-priority", "closures": (), **FINITE, **changes}
        s, _ = simulate(**c)
        shut = c["closures"][0] if c["closures"] else ("", "", 0)
        rows.append({
            "test": test, "policy": c["policy"],
            "bay_spacing_m": c["spacing_m"] or "none", "crews": c["crews"],
            "loaded_bay_capacity": c["bay_up"] or "unlimited",
            "base_turnaround_min": c["base_min"],
            "closure_segment": shut[0], "closure_start_min": shut[1],
            "closure_min": shut[2], "delivered": s["delivered"],
            "returned": s["returned"],
            "loads_waiting_at_end": s["base_queue_at_end"],
            "max_departure_delay_min": s["max_departure_delay_min"],
            "sustains": s["sustains"]})

    for policy in ("loaded-priority", "alternating"):
        for spacing in (50, 100, 150, 200, None):
            for crews in range(1, 17):
                add("crews", policy=policy, spacing_m=spacing, crews=crews)
        for crews in (8, 9, 10, 12, 16):
            add("base turnaround 5 min", policy=policy, crews=crews,
                base_min=5)
            add("unlimited loaded bay", policy=policy, crews=crews,
                spacing_m=150, bay_up=None)
        for crews in (8, 10, 12, 16):
            for minutes in (15, 30, 60):
                for segment in range(8):
                    for start in (90, 120, 150, 180, 210, 240):
                        add("closure", policy=policy, crews=crews,
                            closures=((segment, start, minutes),))
    return rows


def replay_text(name, title=None, config=None):
    if config is None:
        title, config = REPLAYS[name]
    _, log = simulate(**config)
    events = log.pop("events")
    head = json.dumps({"id": name, "title": title, **log},
                      separators=(",", ":"))
    body = ",\n".join(json.dumps(e, separators=(",", ":")) for e in events)
    return head[:-1] + ',"events":[\n' + body + "\n]}\n"


def outputs(rows=None, ext=None):
    return {"comparison.csv": table(rows or comparison()),
            "extensions.csv": table(ext or extensions()),
            **{f"logs/{name}.json": replay_text(name) for name in REPLAYS}}


def report(rows, ext):
    same = sum(r["published_sustains"] == r["sustains"] for r in rows)
    exact = sum(all(r["published_" + k] == r[k] for k in
                    ("departures", "delivered", "returned")) for r in rows)
    print(f"verdicts {same}/{len(rows)}, exact counts {exact}/{len(rows)}")
    for dt in (8, 15):
        low, high = 25.0, PATH_RATIO * 73.3
        while high - low > 0.01:
            mid = (low + high) / 2
            ok = simulate(interval_min=dt, spacing_m=mid)[0]["sustains"]
            low, high = (mid, high) if ok else (low, mid)
        print(f"{dt} min threshold {low:.2f} m, analytical "
              f"{bound_m(dt):.2f} m, with 5 s margin "
              f"{bound_m(dt, margin_s=5):.2f} m")
    for policy in ("loaded-priority", "alternating"):
        for gap in (50, 100, 150, 200, "none"):
            print(policy, gap, "delivered for 1-16 crews",
                  [r["delivered"] for r in ext if r["test"] == "crews" and
                   r["policy"] == policy and r["bay_spacing_m"] == gap])
        for test in ("base turnaround 5 min", "unlimited loaded bay"):
            print(policy, test, [(r["crews"], r["delivered"]) for r in ext if
                                 r["test"] == test and
                                 r["policy"] == policy])
        for crews in (8, 10, 12, 16):
            for minutes in (15, 30, 60):
                got = sorted(r["delivered"] for r in ext if
                             r["test"] == "closure" and r["policy"] == policy
                             and r["crews"] == crews
                             and r["closure_min"] == minutes)
                print(policy, f"{crews} crews, {minutes} min closure:",
                      f"min {got[0]}, median {got[len(got) // 2]},",
                      f"max {got[-1]} over {len(got)} placements")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true",
                        help="compare with stored outputs, write nothing")
    check = parser.parse_args().check
    (HERE / "logs").mkdir(exist_ok=True)
    rows, ext = comparison(), extensions()
    for name, text in outputs(rows, ext).items():
        path = HERE / name
        if not check:
            path.write_text(text, encoding="utf-8")
        elif path.read_text(encoding="utf-8") != text:
            raise SystemExit(f"{name} differs from a fresh run")
    report(rows, ext)

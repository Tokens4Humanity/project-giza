# SPDX-License-Identifier: Apache-2.0
#!/usr/bin/env python3
"""Return-traffic queue test for issue #14.

Question: how many loads can depart before returning crews block the next
departure, and does the 8-minute / 20-year scenario survive return traffic?

Method: deterministic discrete-time simulation (5 s steps, standard library
only) of one lane, anchored to the repository's own reference synthesis in
sprint/report.py and sprint/schedule.py:

- 10% grade, path ratio sqrt(101) ~= 10.05 m of path per vertical metre
- loaded speed 0.30 m/s (schedule.py base case), unloaded return 1.0 m/s
  (schedule.py return gang walks the path in path/3600 hours)
- dispatch intervals of 8 and 15 minutes per lane
- heights 36.65 m, 73.3 m (half height; 87.5% of volume below it) and
  146.6 m (full height)

Three lane geometries are compared:

1. dedicated return path (no interaction);
2. shared lane with passing bays every ``s`` metres: a loaded crew has
   priority and never plans to stop; a returning crew may enter an
   inter-bay segment only if it can clear it before the next loaded crew
   enters, otherwise it waits in a bay;
3. shared lane with no passing places (``s`` = whole lane), which is the
   limiting case of (2).

If a returning gang can pass a loaded sled anywhere (lane wide enough),
geometry (1) applies even on a shared road. The result therefore reduces
to a passing-geometry question, stated as an analytical bound:

    s_max = dispatch_interval / (1/v_up + 1/v_down)

so that one inter-bay segment can be traversed up and then down between
two consecutive loaded entries.

The original benchmark is not modified. ``years_with_interval`` only
re-reads sprint/schedule.py's band model to translate an effective
dispatch interval into the same year units as the 19.8 / 37.0 year
reference cases, and asserts that it reproduces them first.

Declared assumptions (not from the repository): 5 min summit
turnaround, passing-bay capacity 2 returning crews, 20 m minimum
same-direction gap, 5 s entry safety margin, 5 s time step, one
8-hour shift [0, 8 h), unlimited summit staging, absolute loaded
priority, and dispatch lookahead at nominal (not per-crew) speed.
The 5 s margin makes the effective bound 109.6 m at 8 min and
206.5 m at 15 min; the analytical bound above is the zero-margin
limit. Mean return times are phase-dependent (see the turnaround
phase sweep in main()); the bound and the starvation verdict are not.

AI assistance disclosure: drafted by Muse, Meta's AI agent, working
for the contributor; checked by executing the script and the
repository tests and by additional AI review passes (not
independent or human review) whose findings are incorporated. Headline numbers
are printed by this script; derived arithmetic is shown in README.md.
External references are listed in README.md.
"""

from __future__ import annotations

import csv
import math
import random
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "sprint"))

PATH_RATIO = math.sqrt(101)          # 10% grade, sprint/report.py base case
V_UP = 0.30                          # m/s loaded, schedule.py base case
V_DOWN = 1.0                         # m/s unloaded return, schedule.py
# Hypothetical equivalent speed IF the T-011 native transit time
# (110.68 min, registry T-011) applied to this 737 m path. The native
# route length is not documented, so this is a sensitivity, not a
# measured speed.
V_UP_EQUIV = 736.7 / (110.68 * 60)
MIN_GAP_M = 20.0                     # sled + gang length allowance (assumption)
BAY_CAPACITY = 2                     # returning crews per passing bay (assumption)
DT = 5.0                             # s
SHIFT_S = 8 * 3600                   # one working shift


def analytical_bound_m(interval_min: float, v_up: float = V_UP,
                       v_down: float = V_DOWN) -> float:
    """Largest passing-bay spacing that can clear up+down per interval."""
    return interval_min * 60 / (1 / v_up + 1 / v_down)


def min_interval_min(spacing_m: float, v_up: float = V_UP,
                     v_down: float = V_DOWN) -> float:
    """Smallest sustainable dispatch interval for a bay spacing."""
    return spacing_m * (1 / v_up + 1 / v_down) / 60


@dataclass
class Crew:
    ident: int
    scheduled: float
    v_up: float
    v_down: float
    turnaround: float
    state: str = "base_queue"        # base_queue|up|turnaround|down|done
    x: float = 0.0
    departed: float | None = None
    top_at: float | None = None
    return_started: float | None = None
    home_at: float | None = None
    ready_at: float = 0.0            # end of turnaround
    waiting_s: float = 0.0           # time held in a bay while returning
    bay: int | None = None           # bay index while waiting off-lane
    target_bay: int | None = None    # bay being approached while moving
    arrived_at: float = -1.0         # step time of last bay arrival


@dataclass
class Result:
    height_m: float
    interval_min: float
    mode: str
    bay_spacing_m: float | None
    departures: int = 0
    top_arrivals: int = 0
    returns_completed: int = 0
    peak_on_lane: int = 0
    peak_ascending: int = 0
    peak_returning: int = 0
    peak_waiting_returning: int = 0
    peak_base_queue: int = 0
    return_queue_at_end: int = 0
    mean_departure_delay_min: float = 0.0
    max_departure_delay_min: float = 0.0
    mean_return_min: float = 0.0
    max_return_min: float = 0.0
    mean_bay_wait_min: float = 0.0
    sustained_top_per_hour: float = 0.0
    crew_pool_lower_bound: int = 0
    verdict: str = ""


def simulate(height_m: float, interval_min: float, mode: str,
             bay_spacing_m: float | None, turnaround_min: float = 5.0,
             v_up: float = V_UP, jitter: float = 0.0,
             seed: int = 0, bay_capacity: int = BAY_CAPACITY) -> Result:
    """Simulate one lane for one shift. Loaded crews have priority."""
    if mode not in ("dedicated", "shared"):
        raise ValueError(f"unknown mode {mode!r}")
    if height_m <= 0 or interval_min <= 0 or v_up <= 0:
        raise ValueError("height, interval and v_up must be positive")
    if bay_spacing_m is not None and bay_spacing_m < 25:
        raise ValueError("bay spacing below 25 m is outside the tested grid")
    rng = random.Random(seed)
    lane_m = PATH_RATIO * height_m
    spacing = lane_m if bay_spacing_m is None else bay_spacing_m
    interval_s = interval_min * 60
    crews: list[Crew] = []
    next_id = 0
    next_dispatch = 0.0
    res = Result(height_m, interval_min, mode, bay_spacing_m)
    top_arrival_times: list[float] = []

    def segment(x: float) -> int:
        return min(int(x // spacing), int(lane_m // spacing))

    def inside(x: float, seg: int) -> bool:
        # Bay positions (exact multiples of the spacing, and the summit)
        # are off-lane sidings: a crew waiting there occupies no segment.
        return seg * spacing < x < min((seg + 1) * spacing, lane_m)

    delays_min: list[float] = []
    return_trips_min: list[float] = []
    bay_waits_min: list[float] = []

    t = 0.0
    while t < SHIFT_S:
        # --- dispatch -------------------------------------------------
        while next_dispatch <= t:
            f_up = 1 + rng.uniform(-jitter, jitter)
            f_dn = 1 + rng.uniform(-jitter, jitter)
            turn = turnaround_min * 60 * (1 + rng.uniform(-jitter, jitter))
            crews.append(Crew(next_id, next_dispatch, v_up * f_up,
                              V_DOWN * f_dn, turn))
            next_id += 1
            next_dispatch += interval_s

        ups = [c for c in crews if c.state == "up"]
        downs = [c for c in crews if c.state == "down"]

        # --- base departures ------------------------------------------
        for c in crews:
            if c.state != "base_queue":
                continue
            entry_blocked = any(u.x < MIN_GAP_M for u in ups)
            if mode == "shared":
                entry_blocked |= any(d.bay is None and inside(d.x, 0)
                                     for d in downs)
            if not entry_blocked:
                c.state, c.x, c.departed = "up", 0.0, t
                delays_min.append((t - c.scheduled) / 60)
                ups.append(c)
            break  # FIFO: only the head of the queue may depart

        # --- loaded ascent (priority, stops only if physically blocked)
        for c in sorted(ups, key=lambda c: -c.x):
            target = c.x + c.v_up * DT
            ahead = [u.x for u in ups if u is not c and u.x > c.x]
            if ahead:
                target = min(target, min(ahead) - MIN_GAP_M)
            if mode == "shared" and segment(target) != segment(c.x):
                nxt = segment(c.x) + 1
                if any(d.bay is None and inside(d.x, nxt) for d in downs):
                    target = min(target, nxt * spacing - 0.01)
            if mode == "shared":
                blockers = [d.x for d in downs if d.bay is None
                            and d.x > c.x and inside(d.x, segment(c.x))]
                if blockers:
                    target = min(target, min(blockers) - MIN_GAP_M)
            c.x = max(c.x, target)
            if c.x >= lane_m:
                c.x, c.state, c.top_at = lane_m, "turnaround", t
                c.ready_at = t + c.turnaround
                top_arrival_times.append(t)

        # --- turnaround -> return --------------------------------------
        n_seg = math.ceil(lane_m / spacing)

        def bay_pos(b: int) -> float:
            return lane_m if b >= n_seg else b * spacing

        for c in crews:
            if c.state == "turnaround" and t >= c.ready_at:
                c.state, c.return_started, c.bay = "down", t, n_seg
                downs.append(c)

        # --- return descent: bay to bay, loaded crews have priority ---
        waiting = 0
        moving = sorted((c for c in downs if c.bay is None),
                        key=lambda c: c.x)
        for c in moving:
            target = c.x - c.v_down * DT
            ahead = [d.x for d in moving if d is not c and d.x < c.x]
            if ahead:
                target = max(target, max(ahead) + MIN_GAP_M)
            dest = bay_pos(c.target_bay)
            if target <= dest:
                c.x, c.bay, c.target_bay = dest, c.target_bay, None
                c.arrived_at = t
                if c.bay == 0:
                    c.state, c.home_at = "done", t
                    return_trips_min.append((t - c.return_started) / 60)
                    bay_waits_min.append(c.waiting_s / 60)
            else:
                c.x = target
        queued = sorted((c for c in downs
                         if c.bay is not None and c.state == "down"
                         and c.arrived_at < t),
                        key=lambda c: (c.bay, c.ident))
        for c in queued:
            if c.bay == 0:
                continue
            seg = c.bay - 1
            bottom = bay_pos(seg)
            clear_s = (c.x - bottom) / c.v_down
            loaded_in = any(inside(u.x, seg) for u in ups)
            entry_times = [(bottom - u.x) / v_up for u in ups
                           if u.x < bottom]  # nominal speed, not per-crew
            if seg == 0:  # next scheduled departure counts as an entry
                entry_times.append(next_dispatch - t)
            soonest = min(entry_times) if entry_times else math.inf
            dest_load = sum(1 for d in downs if d is not c and
                            (d.bay == seg or d.target_bay == seg))
            bay_full = seg > 0 and dest_load >= bay_capacity
            if mode == "dedicated" or \
                    (not loaded_in and clear_s < soonest - 5
                     and not bay_full):
                c.target_bay, c.bay = seg, None
                c.x = max(c.x - c.v_down * DT, bottom)
                if c.x <= bottom:
                    c.x, c.bay, c.target_bay = bottom, seg, None
                    if seg == 0:
                        c.state, c.home_at = "done", t
                        return_trips_min.append(
                            (t - c.return_started) / 60)
                        bay_waits_min.append(c.waiting_s / 60)
            else:
                c.waiting_s += DT
                if c.bay < n_seg:
                    waiting += 1

        # --- bookkeeping ------------------------------------------------
        on_lane = [c for c in crews if c.state == "up" or
                   (c.state == "down" and c.x < lane_m)]
        res.peak_on_lane = max(res.peak_on_lane, len(on_lane))
        res.peak_ascending = max(
            res.peak_ascending, sum(c.state == "up" for c in on_lane))
        res.peak_returning = max(
            res.peak_returning, sum(c.state == "down" for c in on_lane))
        res.peak_waiting_returning = max(res.peak_waiting_returning, waiting)
        res.peak_base_queue = max(
            res.peak_base_queue,
            sum(c.state == "base_queue" for c in crews))
        crews = [c for c in crews if c.state != "done"]
        t += DT

    res.departures = len(delays_min)
    res.top_arrivals = len(top_arrival_times)
    res.returns_completed = len(return_trips_min)
    res.return_queue_at_end = sum(
        c.state in ("turnaround", "down") for c in crews)
    if delays_min:
        res.mean_departure_delay_min = sum(delays_min) / len(delays_min)
        res.max_departure_delay_min = max(delays_min)
    if return_trips_min:
        res.mean_return_min = sum(return_trips_min) / len(return_trips_min)
        res.max_return_min = max(return_trips_min)
        res.mean_bay_wait_min = sum(bay_waits_min) / len(bay_waits_min)
    late = [x for x in top_arrival_times if x >= SHIFT_S / 2]
    res.sustained_top_per_hour = len(late) / (SHIFT_S / 7200)
    cycle_min = (lane_m / v_up + lane_m / V_DOWN) / 60 + turnaround_min
    res.crew_pool_lower_bound = math.ceil(cycle_min / interval_min)
    # Sustained means returns keep up with arrivals within one crew
    # pool of slack; a growing summit queue is the failure signature.
    starved = res.return_queue_at_end > res.crew_pool_lower_bound + 2
    if starved or res.max_departure_delay_min > interval_min:
        res.verdict = "does not sustain interval (returns starve)"
    else:
        res.verdict = "sustains interval"
    return res


def years_with_interval(interval_of_height) -> float:
    """Reference-synthesis years if the effective interval varies by band.

    Replicates sprint/schedule.py estimate() with the report.py base case
    (8 lanes phased 8/4/2/1, 10% grade, mu 0.20, 300,000 m3 temporary
    works, 10 stages/100 m, 2 handling h) but lets the dispatch interval
    be a function of band height. Constant 8 / 15 must reproduce the
    published 19.8 / 37.0 years; main() asserts that.
    """
    from schedule import BANDS, CASES, H, M, G

    workers, avail, direct, quarry, setting, speed, power, temp, hm = \
        CASES["base"]
    annual = 3000 * avail
    pool = workers * direct
    ratio, mu, volume, stages, handling = math.sqrt(101), 0.20, 300000, 10, 2
    run = volume * temp / (annual * pool)
    level = math.ceil(M * G * 0.20 / 200) * 500 * (1 / speed + 1) / 3600
    sin = 1 / ratio
    cos = math.sqrt(1 - sin ** 2)
    force = M * G * (sin + mu * cos)
    gang = math.ceil(force / 200)
    for blocks, h, width in BANDS:
        live = 8 if h < H * 0.5 else 4 if h < H * 0.75 else \
            2 if h < H * 0.9375 else 1
        minutes = interval_of_height(h)
        flow = blocks / (live * 60 / (minutes * hm) * annual)
        path = ratio * h
        ascent = max(force * path / (power * 3600),
                     gang * path / (speed * 3600)) + gang * path / 3600
        wh = quarry + setting + level + ascent + \
            math.ceil(h * stages / 100) * handling
        labor = blocks * wh / (pool * annual)
        run += max(flow, labor)
    return run


def write_chart() -> None:
    """SVG: minimum sustainable interval vs passing-bay spacing."""
    w, h, pad = 720, 420, 56
    x_max, y_max = 320.0, 24.0

    def px(x): return pad + x / x_max * (w - 2 * pad)
    def py(y): return h - pad - y / y_max * (h - 2 * pad)

    def line(v_up, colour, dash=""):
        pts = " ".join(
            f"{px(s):.1f},{py(min(min_interval_min(s, v_up), y_max)):.1f}"
            for s in range(0, int(x_max) + 1, 8))
        return (f'<polyline points="{pts}" fill="none" stroke="{colour}" '
                f'stroke-width="2.5" {dash}/>')

    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
        f'viewBox="0 0 {w} {h}" font-family="sans-serif" font-size="13">',
        f'<rect width="{w}" height="{h}" fill="white"/>',
        f'<text x="{pad}" y="28" font-size="16" font-weight="bold">'
        'Return traffic: bay spacing vs dispatch interval</text>',
    ]
    for y in (8, 15):
        parts.append(
            f'<line x1="{pad}" y1="{py(y)}" x2="{w-pad}" y2="{py(y)}" '
            f'stroke="#c0392b" stroke-dasharray="5 4"/>'
            f'<text x="{w-pad-70}" y="{py(y)-6}" fill="#c0392b">'
            f'{y} min dispatch</text>')
    for s in (0, 50, 100, 150, 200, 250, 300):
        parts.append(f'<text x="{px(s)-8}" y="{h-pad+20}">{s}</text>')
    for y in (0, 5, 10, 15, 20):
        parts.append(f'<text x="{pad-30}" y="{py(y)+4}">{y}</text>')
    parts.append(line(V_UP, "#21675d"))
    parts.append(line(V_UP_EQUIV, "#ae6829", 'stroke-dasharray="6 4"'))
    for interval in (8, 15):
        s = analytical_bound_m(interval)
        parts.append(
            f'<circle cx="{px(s)}" cy="{py(interval)}" r="5" fill="#21675d"/>'
            f'<text x="{px(s)+8}" y="{py(interval)+16}">{s:.1f} m</text>')
    parts += [
        f'<text x="{pad+180}" y="{h-14}">passing-bay spacing (m)</text>',
        f'<text x="14" y="{h//2}" transform="rotate(-90 14 {h//2})">'
        'minimum sustainable interval (min)</text>',
        f'<text x="{pad+8}" y="{py(21)}" fill="#21675d">'
        'loaded 0.30 m/s (base case)</text>',
        f'<text x="{pad+8}" y="{py(19.4)}" fill="#ae6829">'
        'loaded 0.11 m/s equivalent (T-011 transit on this path, '
        'clipped at 24 min)</text>',
        f'<text x="{pad+8}" y="{py(17.8)}" fill="#555555">'
        'Original diagram by @santleme, CC BY 4.0</text>',
        "</svg>",
    ]
    (OUT / "bay-spacing.svg").write_text("\n".join(parts) + "\n")


def main() -> None:
    # Reproduce the published reference before translating anything.
    y8, y15 = years_with_interval(lambda h: 8), years_with_interval(lambda h: 15)
    assert abs(y8 - 19.76) < 0.05 and abs(y15 - 37.01) < 0.05, (y8, y15)
    print(f"reference reproduced: 8 min -> {y8:.2f} y, 15 min -> {y15:.2f} y")
    print(f"bay-spacing bound: 8 min -> {analytical_bound_m(8):.1f} m, "
          f"15 min -> {analytical_bound_m(15):.1f} m; "
          f"at T-011-equivalent speed 8 min -> "
          f"{analytical_bound_m(8, V_UP_EQUIV):.1f} m")

    rows = []
    for height in (36.65, 73.3, 146.6):
        for interval in (8, 15):
            configs = [("dedicated", None)] + [
                ("shared", s) for s in (50, 100, 150, 200, 300, None)]
            for mode, spacing in configs:
                r = simulate(height, interval, mode, spacing)
                rows.append(r)
                label = mode if spacing is None and mode == "dedicated" else \
                    "shared, no bays" if spacing is None else \
                    f"shared, bays {spacing} m"
                print(f"h={height:6.2f} m  {interval:2d} min  {label:18s} "
                      f"dep={r.departures:3d} top={r.top_arrivals:3d} "
                      f"ret={r.returns_completed:3d} "
                      f"peak_lane={r.peak_on_lane:2d} "
                      f"(up {r.peak_ascending}, down {r.peak_returning}) "
                      f"max_delay={r.max_departure_delay_min:5.1f} min "
                      f"queue_end={r.return_queue_at_end:2d}  {r.verdict}")

    with (OUT / "results.csv").open("w", newline="") as fh:
        writer = csv.writer(fh, lineterminator="\n")
        writer.writerow([
            "height_m", "interval_min", "mode", "bay_spacing_m",
            "departures", "top_arrivals", "returns_completed",
            "peak_on_lane", "peak_ascending", "peak_returning",
            "peak_waiting_returning", "peak_base_queue",
            "return_queue_at_end", "mean_departure_delay_min",
            "max_departure_delay_min", "mean_return_min", "max_return_min",
            "mean_bay_wait_min", "sustained_top_per_hour",
            "crew_pool_lower_bound", "verdict"])
        for r in rows:
            writer.writerow([
                r.height_m, r.interval_min, r.mode,
                "none" if r.bay_spacing_m is None else r.bay_spacing_m,
                r.departures, r.top_arrivals, r.returns_completed,
                r.peak_on_lane, r.peak_ascending, r.peak_returning,
                r.peak_waiting_returning, r.peak_base_queue,
                r.return_queue_at_end,
                round(r.mean_departure_delay_min, 2),
                round(r.max_departure_delay_min, 2),
                round(r.mean_return_min, 2), round(r.max_return_min, 2),
                round(r.mean_bay_wait_min, 2),
                round(r.sustained_top_per_hour, 2),
                r.crew_pool_lower_bound, r.verdict])

    # Whole-build translation: effective interval set by return geometry.
    def alternating(h):  # no passing places: one crew on the lane at a time
        return PATH_RATIO * h * (1 / V_UP + 1 / V_DOWN) / 60

    for spacing in (50, 100, 150, 200, 300):
        floor_min = min_interval_min(spacing)
        years = years_with_interval(lambda h, f=floor_min: max(8, f))
        print(f"bays every {spacing} m: interval floor {floor_min:.2f} min, "
              f"8-min target -> {years:.1f} years")
    print(f"no passing places, alternating single occupancy "
          f"(interval floored at 8 min): "
          f"{years_with_interval(lambda h: max(8, alternating(h))):.1f} years")
    print(f"dedicated return / pass anywhere: {y8:.1f} years (unchanged)")

    # Seeded jitter sensitivity at half height, +-10% speeds and turnaround.
    print("jitter +-10%, 10 seeds, half height:")
    for interval, mode, spacing in [(8, "dedicated", None),
                                    (8, "shared", 50), (8, "shared", 100),
                                    (8, "shared", 200),
                                    (15, "shared", 200)]:
        runs = [simulate(73.3, interval, mode, spacing,
                         jitter=0.10, seed=s) for s in range(10)]
        label = mode if mode == "dedicated" else f"bays {spacing} m"
        print(f"  {interval} min {label:12s} "
              f"max_delay worst={max(r.max_departure_delay_min for r in runs):.1f} min "
              f"returns min={min(r.returns_completed for r in runs)} "
              f"queue_end max={max(r.return_queue_at_end for r in runs)}")

    # Derived arithmetic quoted in README.md, printed not asserted.
    lane_half = PATH_RATIO * 73.3
    cycle = lane_half / V_UP / 60 + 5 + lane_half / V_DOWN / 60
    gang = math.ceil(2500 * 9.81 * (1 / PATH_RATIO +
                     0.20 * math.sqrt(1 - 1 / PATH_RATIO ** 2)) / 200)
    print(f"half-height lane {lane_half:.0f} m, cycle {cycle:.1f} min, "
          f"pool lower bound {math.ceil(cycle / 8)} crews/lane, "
          f"gang {gang} pullers, 8 lanes x pool x gang = "
          f"{8 * math.ceil(cycle / 8) * gang} pullers")
    print(f"bound at published-model speed 0.15 m/s: "
          f"{analytical_bound_m(8, 0.15):.1f} m at 8 min, "
          f"{analytical_bound_m(15, 0.15):.1f} m at 15 min")

    # Mean return time is phase-dependent; report the range over
    # summit-turnaround phase instead of a single deterministic value.
    print("turnaround phase sweep, half height, mean return range:")
    for interval, spacing, phases in [(8, 100, range(0, 8)),
                                      (15, 100, range(0, 15, 2)),
                                      (15, 200, range(0, 15, 2))]:
        means = [simulate(73.3, interval, "shared", spacing,
                          turnaround_min=float(ph)).mean_return_min
                 for ph in phases]
        print(f"  {interval} min bays {spacing} m: "
              f"{min(means):.1f}-{max(means):.1f} min over phase")
    cap1 = simulate(73.3, 8, "shared", 100, bay_capacity=1)
    print(f"bay capacity 1 instead of 2 (8 min, 100 m): "
          f"returns {cap1.returns_completed}, {cap1.verdict}")

    # Fine spacing sweep across the bound: expect a sharp threshold
    # with non-monotonic behaviour within ~2 m of it (segment
    # alignment plus the 5 s entry margin).
    print("fine spacing sweep, half height, returns completed:")
    for interval, spacings in [(8, [90, 100, 105, 109, 110, 111, 115, 120]),
                               (15, [190, 200, 205, 207, 208, 215])]:
        cells = []
        for sp in spacings:
            r = simulate(73.3, interval, "shared", sp)
            cells.append(f"{sp} m:{r.returns_completed}")
        print(f"  {interval} min  " + "  ".join(cells))

    write_chart()
    print(f"wrote {OUT / 'results.csv'} and {OUT / 'bay-spacing.svg'}")


if __name__ == "__main__":
    main()

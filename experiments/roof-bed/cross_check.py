"""Second, independent program for the roof-bed test, written from PLAN.md.

It finds tipping by moving the beam in 1 cm steps, finds the shortest pier by
bisection on the moment balance, integrates beam sag numerically and counts
pieces one course of the count at a time.

    python3 cross_check.py            tables for 2,000 draws
    python3 cross_check.py --compare  compare with roof_bed.decide
"""

import csv
import math
import random
import sys
from functools import lru_cache
from pathlib import Path
from statistics import median

INCH = 0.0254
G = 9.81
S = 5.23                                  # clear span, north to south
CHAMBER_LENGTH = 412.3 * INCH             # east to west
HEIGHT = 230.09 * INCH                    # floor to ceiling
DOOR_WIDTH, DOOR_HEIGHT = 1.036, 1.065
MARGIN = 0.25                             # R1, m
FACE = 115.15 * (1 - 48.841 / 146.6)      # axis to face at bearing level
# chamber walls from twin/chamber.js, metres from the axis
NORTH_WALL_S, SOUTH_WALL_S = 8.4, 13.63   # south of the axis
EAST_WALL_E = 7.746                       # east of the axis
WEST_WALL_E = EAST_WALL_E - CHAMBER_LENGTH
SLOPE = 0.82 / 412.3                      # unevenness per metre of breadth
WIDTHS = [(22.4, 17.8), (45.5, 45.8), (52.5, 53.0), (49.1, 51.0), (53.9, 55.4),
          (44.8, 45.8), (58.1, 59.3), (62.7, 60.8), (23.3, 23.4)]
BEAMS = range(1, 10)
WAYS = ("sideways", "endon_south_none", "endon_south_pier", "endon_south_bed",
        "endon_north_none", "endon_north_pier", "endon_north_bed", "above")

# name, low, high, kind; the order is the order of the plan's input table
INPUTS = [
    ("L", 7, 9, "u"), ("d", 1, 2, "u"), ("rho", 2.6, 2.8, "u"),
    ("x", 0.2, 1.5, "u"), ("mu", 0.15, 0.30, "u"), ("k", 1.0, 1.5, "u"),
    ("pull", 200, 300, "u"), ("phi", 0.6, 0.95, "u"), ("rhos", 2.0, 2.4, "u"),
    ("a", 0.45, 0.80, "u"), ("t", 4, 15, "u"), ("Ebed", 0.05, 1, "log"),
    ("E", 30, 70, "u"), ("tp", 0.1, 0.3, "u"), ("Ep", 0.1, 0.6, "log"),
    ("A", 5, 15, "u"), ("eta", 0.6, 0.9, "u"), ("n", 4, 8, "int"),
    ("f", 300, 500, "u"), ("pitch", 0.4, 0.7, "u"), ("sigma", 30, 60, "u"),
    ("D", 0.12, 0.20, "u"), ("r", 0.2, 0.4, "u"), ("step", 0.05, 0.15, "u"),
]


def draws(count=2000, seed=20):
    rng = random.Random(seed)
    rows = []
    for _ in range(count):
        row = {}
        for name, low, high, kind in INPUTS:
            if kind == "int":
                row[name] = rng.randint(low, high)
            elif kind == "log":
                lo, hi = math.log(low), math.log(high)
                row[name] = math.exp(lo + (hi - lo) * rng.random())
            else:
                row[name] = low + (high - low) * rng.random()
        rows.append(row)
    return rows


# --- R1: move the beam in 1 cm steps -----------------------------------------

def support_margin(c, length, supports):
    """(Distance of the centre of mass c inside the support hull) - MARGIN."""
    tail, nose = c - length / 2, c + length / 2
    low, high = math.inf, -math.inf
    for s0, s1 in supports:
        lo, hi = max(s0, tail), min(s1, nose)
        if lo <= hi + 1e-9:
            low, high = min(low, lo), max(high, hi)
    return min(c - low, high - c) - MARGIN


@lru_cache(maxsize=None)
def tipping_margin(length, pier=None):
    """Smallest support_margin along the slide.

    Coordinates run along the travel direction. The near wall and its ground
    cover s <= 0, the far wall covers s >= S. The beam starts fully on the near
    side and ends centred on the chamber. Negative means it tips.
    """
    supports = [(-math.inf, 0.0), (S, math.inf)]
    if pier is not None:
        supports.append(pier)
    start, end = -length / 2, S / 2
    steps = int((end - start) / 0.01)
    centres = [start + 0.01 * i for i in range(steps + 1)] + [end]
    return min(support_margin(c, length, supports) for c in centres)


def centred_pier(B):
    return ((S - B) / 2, (S + B) / 2)


# --- added after the results: end beam on everything under it --------------

def hull(points):
    """Convex hull, counter-clockwise (monotone chain)."""
    points = sorted(set(points))
    out = []
    for run in (points, points[::-1]):
        chain = []
        for p in run:
            while len(chain) > 1:
                (ax, ay), (bx, by) = chain[-2], chain[-1]
                if (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax) > 0:
                    break
                chain.pop()
            chain.append(p)
        out += chain[:-1]
    return out


def inside_by(point, polygon):
    """Distance from point to the nearest edge line; negative if outside."""
    px, py = point
    return min(((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / math.hypot(bx - ax, by - ay)
               for (ax, ay), (bx, by) in zip(polygon, polygon[1:] + polygon[:1]))


@lru_cache(maxsize=None)
def hull_margin(length, exposed, x, step=0.02):
    """Smallest margin of the centre of mass as the nose crosses the gap.

    s runs along the travel direction, y across the breadth from the hidden edge.
    The near wall (s <= 0) holds the full breadth and the end wall a strip x wide
    as far as the nose. The far wall only adds support, so the steps stop short of it.
    """
    b = exposed + x
    noses = [i * step for i in range(1, int(S / step) + 1)] + [S - 1e-9]
    worst = math.inf
    for nose in noses:
        tail = nose - length
        points = [(0.0, 0.0), (0.0, x), (nose, 0.0), (nose, x)]
        if tail < 0:
            points += [(tail, 0.0), (tail, b), (0.0, b)]
        worst = min(worst, inside_by((nose - length / 2, b / 2), hull(points)))
    return worst


def end_beam_margins(rows, beam):
    exposed = sum(WIDTHS[beam - 1]) / 2 * INCH
    return [hull_margin(row["L"], exposed, row["x"]) for row in rows]


# --- helpers -----------------------------------------------------------------

def bisect_smallest(ok, low, high, tol=1e-7):
    if ok(low):
        return low
    while not ok(high):
        high *= 2
    while high - low > tol:
        mid = (low + high) / 2
        if ok(mid):
            high = mid
        else:
            low = mid
    return high


@lru_cache(maxsize=None)
def unit_sag(span, n=400):
    """Mid-span deflection for w = 1 and EI = 1: integrate M twice.

    M(x) = x (span - x) / 2, simply supported, zero deflection at both ends.
    """
    h = span / n
    moment = [i * h * (span - i * h) / 2 for i in range(n + 1)]
    slope = [0.0]
    for i in range(n):
        slope.append(slope[-1] + (moment[i] + moment[i + 1]) * h / 2)
    curve = [0.0]
    for i in range(n):
        curve.append(curve[-1] + (slope[i] + slope[i + 1]) * h / 2)
    # remove the straight line that makes both ends zero
    return abs(curve[n // 2] - curve[n] * (n // 2) / n)


def count_pieces(volume, a):
    """Cut cubes of side a until the stone volume is used up."""
    cube = a ** 3
    pieces = int(volume // cube)
    while pieces * cube < volume:
        pieces += 1
    return pieces


def beam_data(draw, beam):
    n, s = WIDTHS[beam - 1]
    exposed = (n + s) / 2 * INCH
    b = exposed + (draw["x"] if beam in (1, 9) else 0.0)
    weight = draw["rho"] * 1000 * G * draw["L"] * draw["d"] * b
    return b, exposed, weight


def free_length(way, beam):
    """From the chamber wall on the pullers' side to that face, less 5 m."""
    if way == "sideways":
        # beam 1 arrives from the east and is pulled west; beam 9 the reverse
        to_face = FACE + WEST_WALL_E if beam == 1 else FACE - EAST_WALL_E
    elif way.startswith("endon_south"):   # pullers to the north
        to_face = FACE + NORTH_WALL_S
    else:                                 # pullers to the south
        to_face = FACE - SOUTH_WALL_S
    return to_face - 5.0


def pull_gate(draw, weight, way, beam):
    """R7."""
    force = draw["mu"] * draw["k"] * weight
    people = math.ceil(force / draw["pull"])
    free = free_length(way, beam)
    per_file = math.floor(free / 1.0)
    files = math.ceil(people / per_file)
    width = files * 0.75
    numbers = {"force": force, "people": people, "free_length": free,
               "files": files, "party_width": width}
    return width <= 12.0 + 1e-9, numbers


def door_gate(a):
    return a + 0.05 <= DOOR_WIDTH and a + 0.15 <= DOOR_HEIGHT


def letting_go(draw, beam, b, weight, pressure):
    """R6: sag + squeeze of support and packing + unevenness."""
    w = weight / draw["L"]
    inertia = b * draw["d"] ** 3 / 12
    sag = w * unit_sag(S) / (draw["E"] * 1e9 * inertia)
    squeeze = (pressure * HEIGHT / (draw["Ebed"] * 1e9)
               + pressure * draw["tp"] / (draw["Ep"] * 1e9))
    uneven = SLOPE * b
    return sag + squeeze + uneven


def shortest_pier(draw, exposed, weight):
    """R3: smallest B meeting the moment balance and the two gap limits."""
    push = draw["mu"] * draw["k"] * weight
    per_metre = draw["rhos"] * 1000 * G * draw["phi"] * exposed * HEIGHT

    def stands(B):
        return 1.5 * push * HEIGHT <= (weight + per_metre * B) * B / 2

    stable = bisect_smallest(stands, 0.0, S)
    # shortest centred pier that keeps the gaps safe, by stepping
    if tipping_margin(draw["L"], centred_pier(0.0)) >= -1e-9:
        gaps = 0.0
    else:
        gaps = bisect_smallest(
            lambda B: tipping_margin(draw["L"], centred_pier(B)) >= -1e-9,
            0.0, S, tol=1e-3)
    return max(stable, gaps)


# --- one decision ------------------------------------------------------------

def decide(draw, beam, way):
    if way not in WAYS:
        raise ValueError(way)
    b, exposed, weight = beam_data(draw, beam)
    end_beam = beam in (1, 9)
    gates, numbers = {}, {"b": b, "weight": weight}
    # distances to the limit in metres, used to excuse sub-centimetre cases
    margins = {}

    if way == "sideways":
        gates["possible"] = end_beam
        if end_beam:
            gates["pull"], extra = pull_gate(draw, weight, way, beam)
            numbers.update(extra)

    elif way == "above":
        levers = max(1, math.floor(b / draw["pitch"]))
        by_people = draw["n"] * draw["f"] * draw["A"] * draw["eta"]
        by_timber = (draw["sigma"] * 1e6 * math.pi * draw["D"] ** 3
                     / (32 * draw["r"]))
        each = min(by_people, by_timber)
        gates["levers"] = levers * each >= weight / 2
        numbers.update(levers=levers, lever_force=each,
                       capacity=levers * each,
                       lifts=2 * math.ceil(draw["d"] / draw["step"]))

    else:
        support = way.rsplit("_", 1)[1]
        if support == "none":
            margin = tipping_margin(draw["L"])
            r1 = margin >= -1e-9
            r2 = end_beam and b / 2 < draw["x"]
            gates["tipping"] = r1 or r2
            margins["tipping"] = (draw["x"] - b / 2) if end_beam else margin
        else:
            if support == "pier":
                B = shortest_pier(draw, exposed, weight)
                margin = tipping_margin(draw["L"], centred_pier(B))
                gates["tipping"] = margin >= -1e-9
                gates["pier_fits"] = B <= S - 0.6
                margins["tipping"] = margin
                margins["pier_fits"] = S - 0.6 - B
                volume = draw["phi"] * B * exposed * HEIGHT
                pressure = weight / (B * exposed) if B > 0 else 0.0
                numbers.update(pier_B=B, pier_volume=volume)
            else:
                volume = S * CHAMBER_LENGTH * HEIGHT * draw["phi"]
                pressure = draw["rho"] * 1000 * G * draw["d"]
                numbers.update(bed_volume=volume)
            pieces = count_pieces(volume, draw["a"])
            lower = letting_go(draw, beam, b, weight, pressure)
            gates["door"] = door_gate(draw["a"])
            gates["letgo"] = lower < draw["tp"]
            margins["letgo"] = draw["tp"] - lower
            numbers.update(pieces=pieces, days=pieces * draw["t"] / 60 / 10,
                           letgo=lower, pressure=pressure)
        gates["pull"], extra = pull_gate(draw, weight, way, beam)
        numbers.update(extra)

    # not gates
    numbers["bending_MPa"] = (0.75 * draw["rho"] * 1000 * G * draw["L"] ** 2
                              / draw["d"] / 1e6)
    if 2 <= beam <= 8:
        north, south = WIDTHS[beam - 1]
        numbers["taper_mm"] = abs(north - south) * INCH * 1000
    return {"gates": gates, "numbers": numbers, "margins": margins,
            "pass": all(gates.values())}


# --- report ------------------------------------------------------------------

SHOWN = ("pier_B", "pier_volume", "bed_volume", "pieces", "days", "letgo",
         "people")


def report():
    rows = draws()
    print(f"draws: {len(rows)}")
    print("beam way                  pass  failing gates")
    medians = []
    for beam in BEAMS:
        for way in WAYS:
            results = [decide(row, beam, way) for row in rows]
            failed = {}
            for result in results:
                for name, ok in result["gates"].items():
                    failed.setdefault(name, 0)
                    failed[name] += not ok
            passed = sum(result["pass"] for result in results)
            text = " ".join(f"{k}={v}" for k, v in failed.items() if v)
            print(f"{beam:>4} {way:<20} {passed:>4}  {text or '-'}")
            values = {
                key: median(r["numbers"][key] for r in results)
                for key in SHOWN if key in results[0]["numbers"]}
            if values:
                medians.append((beam, way, values))
    print("\nmedians over all draws")
    for beam, way, values in medians:
        text = " ".join(f"{k}={v:.4g}" for k, v in values.items())
        print(f"{beam:>4} {way:<20} {text}")
    print("\nend beams needing nothing below, end-on (x > exposed breadth)")
    for beam in (1, 9):
        exposed = sum(WIDTHS[beam - 1]) / 2 * INCH
        share = sum(row["x"] > exposed for row in rows) / len(rows)
        print(f"{beam:>4} exposed {exposed:.4f} m  share {share:.4f}")
    sensitivity(rows)
    stress = [decide(r, 2, "above")["numbers"]["bending_MPa"] for r in rows]
    print(f"\nbending at the ends only: median {median(stress):.2f} MPa, "
          f"max {max(stress):.2f} MPa")
    print("taper, wrong-direction overlap, mm: " + ", ".join(
        f"{b}:{abs(WIDTHS[b-1][0] - WIDTHS[b-1][1]) * INCH * 1000:.1f}"
        for b in range(2, 9)))


def sensitivity(rows):
    print("\nADDED AFTER THE FIRST RESULTS (not part of the planned gates)")
    print("(a) nothing below, end-on, on the near wall, end wall and far wall "
          "(2 cm steps, convex hull)")
    for beam in (1, 9):
        margins = end_beam_margins(rows, beam)
        print(f"{beam:>4} share, no margin {sum(m > 0 for m in margins) / len(rows):.4f}; "
              f"{MARGIN} m margin {sum(m >= MARGIN for m in margins) / len(rows):.4f}; "
              f"smallest {min(margins):.3f} m")
    print("(b) check 3: sideways beam, one wall removed, must tip")
    for name, wall in (("south wall removed", (-math.inf, 0.0)),
                       ("north wall removed", (S, math.inf))):
        # motion is along the walls, so the north-south section does not change
        margins = [support_margin(S / 2, row["L"], [wall]) for row in rows]
        tips = sum(m < 0 for m in margins)
        print(f"     {name}: tips in {tips} of {len(rows)}, "
              f"largest margin {max(margins):.3f} m")


# --- comparison with the first program ---------------------------------------

# Wiring: map the names used here to the names used by the other program.
THEIR_WAY = {way: way for way in WAYS}
THEIR_GATE = {"tipping": "tipping", "pier_fits": "pier_length", "door": "door",
              "letgo": "let_go", "pull": "pull", "levers": "levers"}
THEIR_NUMBER = {"weight": "weight_N", "pier_B": "pier_length",
                "pier_volume": "volume", "bed_volume": "volume",
                "pieces": "pieces", "days": "days", "letgo": "lower",
                "people": "people", "levers": "levers_available",
                "lifts": "lifts"}


def check_draws_file(rows):
    """Largest relative difference from draws.csv, if the file is there."""
    path = Path(__file__).with_name("draws.csv")
    if not path.exists():
        print("draws.csv: not found, not checked")
        return True
    with path.open(newline="") as handle:
        theirs = list(csv.DictReader(handle))
    if len(theirs) != len(rows):
        print(f"draws.csv: {len(theirs)} rows, expected {len(rows)}")
        return False
    worst, missing = 0.0, set()
    for mine, other in zip(rows, theirs):
        for name, value in mine.items():
            try:
                worst = max(worst, abs(float(other[name]) - value) / abs(value))
            except (KeyError, TypeError, ValueError):
                missing.add(name)
    print(f"draws.csv: largest relative difference {worst:.2e}; "
          f"unreadable columns: {sorted(missing) or 'none'}")
    return worst <= 0.005 and not missing


def compare():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    try:
        from roof_bed import decide as other_decide
    except Exception as error:
        print(f"cannot import roof_bed.decide: {error!r}")
        return 1
    rows = draws()
    good = check_draws_file(rows)
    mismatched, excused, worst, where = [], 0, 0.0, None
    compared, seen_gates = 0, set()
    for index, row in enumerate(rows):
        for beam in BEAMS:
            for way in WAYS:
                mine = decide(row, beam, way)
                try:
                    other = other_decide(dict(row), beam, THEIR_WAY[way])
                    if other is None:          # the way does not apply
                        other = {"passes": False, "gates": {}}
                    other_pass = bool(other["passes"])
                    other_gates = other["gates"]
                    other_numbers = other
                except Exception as error:
                    print(f"roof_bed.decide failed at draw {index}, beam "
                          f"{beam}, {way}: {error!r}")
                    return 1
                differing = []
                for name, ok in mine["gates"].items():
                    key = THEIR_GATE.get(name)
                    if key in other_gates:
                        seen_gates.add(name)
                        if bool(other_gates[key]) != ok:
                            differing.append(name)
                if differing or other_pass != mine["pass"]:
                    suspects = differing or [
                        n for n, ok in mine["gates"].items() if not ok]
                    close = bool(suspects) and all(
                        abs(mine["margins"].get(n, math.inf)) < 0.01
                        for n in suspects)
                    if close:
                        excused += 1
                    else:
                        mismatched.append((index, beam, way, mine["pass"],
                                           other_pass, differing))
                for name, value in mine["numbers"].items():
                    key = THEIR_NUMBER.get(name)
                    if key not in other_numbers or other_numbers[key] is None:
                        continue
                    theirs = other_numbers[key]
                    scale = max(abs(value), abs(theirs))
                    diff = abs(value - theirs) / scale if scale else 0.0
                    compared += 1
                    if diff > worst:
                        worst = diff
                        where = (index, beam, way, name, value, theirs)
    print(f"decisions compared: {len(rows) * len(BEAMS) * len(WAYS)}")
    print(f"gates compared by name: {sorted(seen_gates) or 'none'}")
    print(f"mismatched decisions: {len(mismatched)} "
          f"(excused, margin under 1 cm: {excused})")
    for item in mismatched[:20]:
        print("  draw %d beam %d %s mine=%s other=%s gates=%s" % item)
    from roof_bed import full_support_margin
    off, gap = 0, 0.0
    for beam in (1, 9):
        for row, mine in zip(rows, end_beam_margins(rows, beam)):
            theirs = full_support_margin(row, beam)
            gap = max(gap, abs(mine - theirs))
            off += any((mine >= limit) != (theirs >= limit) and abs(mine - limit) >= 0.01
                       for limit in (0.0, MARGIN))
    print(f"added support-area check: {off} mismatches; largest margin difference {gap:.1e} m")
    good = good and not off
    print(f"numbers compared: {compared}; largest relative difference "
          f"{worst:.3e}" + (f" at {where}" if where else ""))
    if mismatched or worst > 0.005 or not compared or not good:
        return 1
    return 0


if __name__ == "__main__":
    if "--compare" in sys.argv[1:]:
        sys.exit(compare())
    report()

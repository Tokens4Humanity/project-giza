"""Can the last King's Chamber roof beam be seated, and its support removed? Issue #20.

One function per rule of PLAN.md (R1 to R9). Standard library only; --figure also needs matplotlib.
"""
import argparse
import csv
import io
import json
import math
import random
import statistics
from pathlib import Path

HERE = Path(__file__).parent
G = 9.81
INCH = 0.0254
S = 5.23                                  # m, clear span, Petrie §52 and Plate XIII, as in twin/chamber.js
CHAMBER = 412.3 * INCH                    # m, east to west
H = 230.09 * INCH                         # m, floor to ceiling
DOOR_W, DOOR_H = 1.036, 1.065
M = 0.25                                  # m, tipping margin
SLOPE = 0.82 / 412.3                      # level change per unit length, north ceiling line
FACE = 115.15 * (1 - 48.841 / 146.6)      # m, pyramid axis to face at bearing level
NORTH, SOUTH, EAST = 8.4, 13.63, 7.746    # m south, south, east of the axis, twin/chamber.js
WEST = EAST - CHAMBER                     # negative: the west wall is west of the axis
# From the chamber wall on the pullers' side to the face on that side, less 5 m (R7).
FREE = dict(north=FACE + NORTH - 5, south=FACE - SOUTH - 5,
            east=FACE - EAST - 5, west=FACE + WEST - 5)
FILES = int(12 / 0.75)                    # rope files in 12 m of width
# Breadth at the north and south end in inches, beams 1 (east) to 9 (west), twin/model.js.
WIDTHS = [(22.4, 17.8), (45.5, 45.8), (52.5, 53), (49.1, 51), (53.9, 55.4),
          (44.8, 45.8), (58.1, 59.3), (62.7, 60.8), (23.3, 23.4)]
END_BEAMS = (1, 9)
WAYS = ("sideways", "endon_south_none", "endon_south_pier", "endon_south_bed",
        "endon_north_none", "endon_north_pier", "endon_north_bed", "above")
# name, low, high, kind, in the order of the plan's input table
INPUTS = [
    ("L", 7, 9, "u"), ("d", 1, 2, "u"), ("rho", 2.6, 2.8, "u"), ("x", 0.2, 1.5, "u"),
    ("mu", 0.15, 0.30, "u"), ("k", 1.0, 1.5, "u"), ("pull", 200, 300, "u"),
    ("phi", 0.6, 0.95, "u"), ("rhos", 2.0, 2.4, "u"), ("a", 0.45, 0.80, "u"), ("t", 4, 15, "u"),
    ("Ebed", 0.05, 1, "log"), ("E", 30, 70, "u"), ("tp", 0.1, 0.3, "u"), ("Ep", 0.1, 0.6, "log"),
    ("A", 5, 15, "u"), ("eta", 0.6, 0.9, "u"), ("n", 4, 8, "int"), ("f", 300, 500, "u"),
    ("pitch", 0.4, 0.7, "u"), ("sigma", 30, 60, "u"), ("D", 0.12, 0.20, "u"),
    ("r", 0.2, 0.4, "u"), ("step", 0.05, 0.15, "u")]


def make_draws(count=2000, seed=20):
    rng = random.Random(seed)
    rows = []
    for _ in range(count):
        row = {}
        for name, low, high, kind in INPUTS:
            if kind == "int":
                row[name] = rng.randint(low, high)
            elif kind == "log":
                row[name] = math.exp(math.log(low) + (math.log(high) - math.log(low)) * rng.random())
            else:
                row[name] = low + (high - low) * rng.random()
        rows.append(row)
    return rows


def draws_text(rows):
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow([i[0] for i in INPUTS])
    writer.writerows([repr(row[i[0]]) for i in INPUTS] for row in rows)
    return out.getvalue()


def exposed(beam):
    """Mean of the two measured breadths, m. Beams are numbered 1 to 9."""
    return sum(WIDTHS[beam - 1]) / 2 * INCH


def breadth(draw, beam):
    return exposed(beam) + (draw["x"] if beam in END_BEAMS else 0)


def weight(draw, beam):
    """Self-weight in newtons."""
    return draw["rho"] * 1000 * draw["L"] * breadth(draw, beam) * draw["d"] * G


def supported(com, supports, margin=M):
    """R1: is the centre of mass at least `margin` inside the outermost supports?

    supports is a list of (start, end) along the direction of possible tipping.
    """
    return bool(supports) and min(s for s, _ in supports) + margin <= com <= max(e for _, e in supports) - margin


def r1_tipping(L):
    """R1: end-on with nothing below."""
    return L / 2 - M >= S


def r2_end_beam(x, e):
    """R2: an end beam's centre of mass across its breadth lies over the end wall."""
    return (e + x) / 2 < x


def full_support_margin(draw, beam):
    """Added after the results. An end beam on everything under it, not only the end wall.

    The near wall holds the full breadth and the end wall a strip x wide. The worst
    moment is just before the nose reaches the far wall, a distance S ahead. The edge
    of the support area then runs from (0, b) to (S, x), and the centre of mass is at
    (S - L/2, b/2). Returns its distance inside that area, m.
    """
    e, b = exposed(beam), breadth(draw, beam)
    inside = (b / 2 - e * (1 - draw["L"] / (2 * S))) * S / math.hypot(S, e)
    return min(b / 2, inside)


def pier_slides(draw, stone_friction):
    """Added after the results. Top course of a pier: 1.5 push against friction under W alone."""
    return 1.5 * draw["mu"] * draw["k"] > stone_friction


def added_after_results(rows):
    """Checks that are not in the plan. None changes a planned gate or output."""
    n = len(rows)
    share = lambda hits: round(sum(hits) / n, 4)
    support = {}
    for b in END_BEAMS:
        margins = [full_support_margin(r, b) for r in rows]
        support[f"beam{b}"] = dict(
            share_no_margin=share(v > 0 for v in margins),
            share_with_margin=share(v >= M for v in margins),
            smallest_margin_m=round(min(margins), 3),
            with_margin_and_pull={origin: share(
                v >= M and r7_pull(r, weight(r, b), side)["ok"] for v, r in zip(margins, rows))
                for origin, side in (("south", "north"), ("north", "south"))})
    inner = [(r, b) for b in range(2, 9) for r in rows]
    masses = [weight(r, b) / G / 1000 for r, b in inner]
    people = [r7_pull(r, weight(r, b), "north")["people"] for r, b in inner]
    pieces = [r["a"]**3 * r["rhos"] for r in rows]
    return dict(
        end_beam_full_support=support,
        pier_slides_share_by_stone_friction={str(f): share(pier_slides(r, f) for r in rows)
                                             for f in (0.4, 0.5, 0.6)},
        end_beam_pier={f"beam{b}": dict(breadth_m=round(exposed(b), 3),
                                        share_of_pieces_wider=share(r["a"] > exposed(b) for r in rows))
                       for b in END_BEAMS},
        beams2to8_full_range=dict(weight_t=[round(min(masses), 1), round(max(masses), 1)],
                                  people_to_pull=[min(people), max(people)]),
        pier_piece_mass_t=[round(min(pieces), 2), round(max(pieces), 2)])


def r3_pier(draw, W, e):
    """R3: smallest N-S length of one pier; returns length, stone volume and the gate."""
    gap = draw["L"] / 2 - M
    q = draw["rhos"] * 1000 * G * draw["phi"] * e * H          # pier weight per metre of length
    push = draw["mu"] * draw["k"] * W
    # 1.5 push H <= (W + q B) B / 2
    stable = (-W + math.sqrt(W * W + 12 * q * push * H)) / (2 * q)
    B = max(stable, S - 2 * gap, 0)
    return dict(B=B, volume=draw["phi"] * B * e * H, ok=B <= S - 0.6)


def r4_bed(draw):
    """R4: stone volume of a bed filling the chamber."""
    return S * CHAMBER * H * draw["phi"]


def r5_leaving(draw, volume):
    """R5: pieces, days to clear, and whether a piece passes the door."""
    a = draw["a"]
    pieces = math.ceil(volume / a**3)
    return dict(pieces=pieces, days=pieces * draw["t"] / 60 / 10,
                ok=a + 0.05 <= DOOR_W and a + 0.15 <= DOOR_H)


def r6_letting_go(draw, beam, pressure):
    """R6: lowering needed before a support under `pressure` (Pa) is free, m."""
    b = breadth(draw, beam)
    sag = 5 * (draw["rho"] * 1000 * G * b * draw["d"]) * S**4 / (
        384 * draw["E"] * 1e9 * b * draw["d"]**3 / 12)
    squeeze = pressure * H / (draw["Ebed"] * 1e9)
    packing = pressure * draw["tp"] / (draw["Ep"] * 1e9)
    lower = sag + squeeze + packing + SLOPE * b
    return dict(lower=lower, ok=lower < draw["tp"])


def r7_pull(draw, W, pullers_side):
    """R7: people needed and whether they fit between the chamber and the face."""
    people = math.ceil(draw["mu"] * draw["k"] * W / draw["pull"])
    return dict(people=people, ok=math.ceil(people / FILES) * 1.0 <= FREE[pullers_side])


def r8_levers(draw, beam, W):
    """R8: levers under one end face must lift half the weight."""
    each = min(draw["n"] * draw["f"] * draw["A"] * draw["eta"],
               draw["sigma"] * 1e6 * math.pi * draw["D"]**3 / (32 * draw["r"]))
    available = max(1, math.floor(breadth(draw, beam) / draw["pitch"]))
    return dict(needed=math.ceil(W / 2 / each), available=available,
                lifts=2 * math.ceil(draw["d"] / draw["step"]), ok=available * each >= W / 2)


def r9_taper(beam):
    """R9: overlap in mm for sliding the wrong way, beams 2 to 8. Not a gate."""
    north, south = WIDTHS[beam - 1]
    return dict(wrong_from="north" if north < south else "south",
                overlap_mm=round(abs(north - south) * INCH * 1000, 1))


def bending_mpa(draw):
    """Largest tensile stress of a beam held only at its two ends. Not a gate."""
    return 0.75 * draw["rho"] * 1000 * G * draw["L"]**2 / draw["d"] / 1e6


def decide(draw, beam, way):
    """Gates and numbers for one draw, beam (1-9) and way. None if the way does not apply."""
    if way not in WAYS:
        raise ValueError(way)
    W = weight(draw, beam)
    gates, numbers = {}, dict(weight_N=W)

    def hauled(side):
        result = r7_pull(draw, W, side)
        gates["pull"], numbers["people"] = result["ok"], result["people"]

    def removed(volume, pressure):
        leave = r5_leaving(draw, volume)
        free = r6_letting_go(draw, beam, pressure)
        gates["door"], gates["let_go"] = leave["ok"], free["ok"]
        numbers.update(volume=volume, pieces=leave["pieces"], days=leave["days"], lower=free["lower"])

    if way == "sideways":
        if beam not in END_BEAMS:
            return None
        hauled("east" if beam == 9 else "west")       # beam 9 comes from the west, beam 1 from the east
    elif way == "above":
        result = r8_levers(draw, beam, W)
        gates["levers"] = result["ok"]
        numbers.update(levers_needed=result["needed"], levers_available=result["available"],
                       lifts=result["lifts"])
    else:
        _, origin, support = way.split("_")
        pullers = "north" if origin == "south" else "south"
        if support == "none":
            gates["tipping"] = r1_tipping(draw["L"]) or (
                beam in END_BEAMS and r2_end_beam(draw["x"], exposed(beam)))
        elif support == "pier":
            pier = r3_pier(draw, W, exposed(beam))
            gates["pier_length"] = pier["ok"]
            numbers["pier_length"] = pier["B"]
            removed(pier["volume"], W / (pier["B"] * exposed(beam)) if pier["B"] else 0)
        else:
            removed(r4_bed(draw), draw["rho"] * 1000 * G * draw["d"])
        hauled(pullers)
    return dict(gates=gates, passes=all(gates.values()), **numbers)


def spread(values):
    """Median and 10th and 90th percentiles, linear interpolation."""
    q = statistics.quantiles(values, n=10, method="inclusive")
    return dict(p10=float(f"{q[0]:.4g}"), median=float(f"{q[4]:.4g}"), p90=float(f"{q[8]:.4g}"))


def run(rows):
    n = len(rows)
    share = lambda hits, total=n: round(hits / total, 4)
    table = {way: {b: [decide(r, b, way) for r in rows] for b in range(1, 10)
                   if way != "sideways" or b in END_BEAMS} for way in WAYS}
    ways = {way: {f"beam{b}": dict(
        pass_share=share(sum(c["passes"] for c in cases)),
        fail_share_by_gate={g: share(sum(not c["gates"][g] for c in cases)) for g in cases[0]["gates"]})
        for b, cases in beams.items()} for way, beams in table.items()}

    # Which inputs drive pass or fail: pass share in the lowest against the highest third.
    third = n // 3
    drivers = {}
    for way, beams in table.items():
        if way.endswith("_none"):                  # beams 2 to 8 never pass, so they carry no signal
            beams = {b: beams[b] for b in END_BEAMS}
        drivers[way] = {}
        for name, *_ in INPUTS:
            order = sorted(range(n), key=lambda i: rows[i][name])
            drivers[way][name] = [share(sum(cases[i]["passes"] for cases in beams.values() for i in part),
                                        third * len(beams))
                                  for part in (order[:third], order[-third:])]

    groups = {"beam1": (1,), "beams2to8": range(2, 9), "beam9": (9,)}

    def pooled(way, beams, key):
        return spread([c[key] for b in beams for c in table[way][b]])

    quantities = {}
    for name, beams in groups.items():
        q = quantities[name] = {}
        q["weight_t"] = spread([weight(r, b) / G / 1000 for b in beams for r in rows])
        for label, way in (("pier", "endon_south_pier"), ("bed", "endon_south_bed")):
            keys = ("volume", "pieces", "days", "lower") + (("pier_length",) if label == "pier" else ())
            q[label] = {k: pooled(way, beams, k) for k in keys}
            q[label]["largest_lowering_over_packing"] = round(
                max(table[way][b][i]["lower"] / rows[i]["tp"] for b in beams for i in range(n)), 4)
        q["people_to_pull"] = pooled("endon_south_none", beams, "people")
        q["levers"] = {k: pooled("above", beams, "levers_" + k) for k in ("needed", "available")}
        q["levers"]["lifts"] = pooled("above", beams, "lifts")

    end_on = {}
    for b in END_BEAMS:
        end_on[f"beam{b}"] = share(sum(table["endon_south_none"][b][i]["gates"]["tipping"] for i in range(n)))
    end_on["both_beams"] = share(sum(all(r2_end_beam(r["x"], exposed(b)) for b in END_BEAMS) for r in rows))
    end_on["beams2to8"] = share(sum(r1_tipping(r["L"]) for r in rows))

    return dict(
        draws=n, seed=20,
        fixed=dict(span_m=S, chamber_m=round(CHAMBER, 4), height_m=round(H, 4),
                   axis_to_face_m=round(FACE, 2), rope_files=FILES,
                   free_length_m_by_pullers_side={k: round(v, 2) for k, v in FREE.items()},
                   length_needed_to_need_no_support_m=round(2 * (S + M), 2)),
        pass_shares=ways,
        nothing_below_end_on=end_on,
        quantities=quantities,
        bending_stress_MPa=spread([bending_mpa(r) for r in rows]),
        largest_bending_stress_MPa=round(max(bending_mpa(r) for r in rows), 3),
        taper={f"beam{b}": r9_taper(b) for b in range(2, 9)},
        pass_share_low_and_high_third=drivers,
        added_after_results=added_after_results(rows))


def results_text(result):
    return json.dumps(result, indent=1) + "\n"


def figure(result, path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.colors import LinearSegmentedColormap
    from matplotlib.patches import Rectangle

    INK, MUTED, LOAD = "#0b0b0b", "#52514e", "#c0392b"
    STONE, CORE, GRANITE, BED, WOOD, PLACED = "#d9d6cf", "#eae7e0", "#a8706a", "#c9b27c", "#8a6d3b", "#e4cfcb"
    W, HIGH = 1600, 2140                                   # pixels
    plt.rcParams.update({"font.size": 14, "text.color": INK})
    fig = plt.figure(figsize=(W / 100, HIGH / 100), dpi=100, facecolor="#fcfcfb")

    def text(x, y, words, **kw):                           # pixels from the top left
        fig.text(x / W, 1 - y / HIGH, words, va="top", **kw)

    def frame(x, y, w, h, xlim, ylim):
        ax = fig.add_axes([x / W, 1 - (y + h) / HIGH, w / W, h / HIGH])
        ax.set_xlim(*xlim)
        ax.set_ylim(*ylim)
        ax.set_aspect("equal")
        ax.axis("off")
        return ax

    def box(ax, x, y, w, h, color, **kw):
        ax.add_patch(Rectangle((x, y), w, h, fc=color, ec=kw.pop("ec", INK), lw=1, **kw))

    def move(ax, start, end, color=INK):
        ax.annotate("", xy=end, xytext=start,
                    arrowprops=dict(arrowstyle="-|>", color=color, lw=2.5, mutation_scale=18))

    def load(ax, x, top=None):
        move(ax, (x, H - .1 if top is None else top), (x, (H if top is None else top) - 1.9), LOAD)

    L, d, a = 8, 1.5, (8 - S) / 2
    B = result["quantities"]["beams2to8"]["pier"]["pier_length"]["median"]

    def section(x, y, w=500, h=300):
        """North-south section, north on the left. Floor 0, bearing level H."""
        ax = frame(x, y, w, h, (-3.6, 13.0), (-.6, 8.4))
        box(ax, -3.6, -.6, 16.6, .6, STONE)
        for left, width in ((-3.6, 1.6), (S + 2, 13 - S - 2)):
            box(ax, left, 0, width, H, CORE, hatch="//", ec="#a8a69e")
        for left in (-2, S):
            box(ax, left, 0, 2, H, STONE)
        box(ax, -3.6, 0, 3.6, DOOR_H, "white")             # door and passage in the north wall
        ax.text(-1, 2.6, "N", ha="center", size=15)
        ax.text(S + 1, 2.6, "S", ha="center", size=15)
        return ax

    def beam(ax, left, y=H):
        box(ax, left, y, L, d, GRANITE)
        ax.plot(left + L / 2, y + d / 2, "o", ms=10, mfc="white", mec=INK, mew=2)

    text(40, 24, "Seating the last roof beam of the King's Chamber", size=30, weight="bold")
    text(40, 76, "To scale, for an 8 m long, 1.5 m deep beam. White dot: centre of mass. Red: where the load rests. "
                 "Statics only, not evidence of what was done.", size=15, color=MUTED)

    # Sideways: three plan views, north up, west on the left.
    text(40, 124, "Sideways (plan view; end beams only)", size=20, weight="bold")
    total = sum(exposed(b) for b in range(1, 10))
    slot = exposed(9) * CHAMBER / total
    wide = slot + .7                                       # with an assumed hidden part
    for i, (left, note) in enumerate(((-4.4, "1. Beam 9 onto both wall tops, west of the chamber"),
                                      (-2.4, "2. Haul it east; haulers stand on beams 1 to 8"),
                                      (slot - wide, "3. Seated: free the ropes. Nothing to remove"))):
        ax = frame(40 + i * 520, 162, 480, 300, (-5.2, CHAMBER + 1.2), (-2.4, S + 2.4))
        for y in (-2, S):
            box(ax, -5.2, y, CHAMBER + 6.4, 2, STONE)
        box(ax, CHAMBER, 0, 1, S, STONE)
        box(ax, -1, 0, 1, S, STONE)
        x = slot
        for b in range(8, 0, -1):
            width = exposed(b) * CHAMBER / total
            box(ax, x, -a, width, L, PLACED)
            x += width
        box(ax, left, -a, wide, L, GRANITE)
        if i == 0:
            for y, name in ((S + 1, "N"), (-1, "S")):
                ax.text(-2.3, y, name, ha="center", va="center", size=15)
        for y in (-.6, S + .6):
            ax.plot(left + wide / 2, y, "o", ms=11, mfc="white", mec=LOAD, mew=3)
        if i < 2:
            move(ax, (left + wide + .1, S / 2), (left + wide + 1.9, S / 2))
        text(40 + i * 520, 468, note, color=MUTED)

    # One pier: three sections.
    text(40, 516, "End-on from the south with one pier", size=20, weight="bold")
    ax = section(40, 550)
    box(ax, (S - B) / 2, 0, B, H, BED, hatch="++")
    beam(ax, 4.6)
    move(ax, (7.5, H + d + .55), (4.5, H + d + .55))
    load(ax, 4.6 + L / 2)
    text(40, 856, "1. Approach over the ground behind the south wall", color=MUTED)
    ax = section(560, 550)
    box(ax, (S - B) / 2, 0, B, H, BED, hatch="++")
    centre = (S + B) / 2 - M                              # centre of mass still over the pier
    beam(ax, centre - L / 2)
    load(ax, centre)
    text(560, 856, "2. Centre over the pier, which takes it all (rule R3)", color=MUTED)
    ax = section(1080, 550)
    box(ax, (S - B) / 2, 0, B, 3.4, BED, hatch="++")
    beam(ax, -a)
    load(ax, -1)
    load(ax, S + 1)
    move(ax, (1.0, .55), (-3.3, .55))
    text(1080, 856, "3. Seated on both walls; haul the pier out, north door", color=MUTED)

    # Full bed and from above.
    text(40, 910, "End-on with a full bed", size=20, weight="bold")
    text(560, 910, "From above, on levers", size=20, weight="bold")
    ax = section(40, 946)
    side = .62
    for i in range(int(S / side) + 1):
        for j in range(int(H / side) + 1):
            box(ax, i * side, j * side, min(side, S - i * side), min(side, H - j * side), BED)
    beam(ax, 1.2)
    for x in (1.0, 2.6, 4.2):
        load(ax, x)
    text(40, 1252, "Fill blocks its own door: dismantling needs a way\n"
                   "down inside the fill. Only piece size and lowering\nare tested, not whether it can leave.",
         color=MUTED, linespacing=1.4)
    ax = section(560, 946)
    beam(ax, -a, H + .7)
    for x, sign in ((-a, 1), (S + a, -1)):
        for k in range(3):
            box(ax, min(x, x + sign * .7), H + k * .16, .7, .15, WOOD)
        ax.plot([x + sign * .3, x - sign * 1.1], [H + .68, H + 1.2], color=WOOD, lw=5)
    load(ax, -.8)
    load(ax, S + .8)
    text(560, 1252, "Lever one end at a time, on packing.\n"
                    "Levers fit only under the end faces.\nGetting over the slot is not tested.",
         color=MUTED, linespacing=1.4)
    text(1090, 990, "Hatching: masonry at\nbearing level behind\nthe walls.\n\n"
                    "Floor-level gap at left:\nthe north door.\n\n"
                    f"Pier drawn at its median\nlength for beams 2 to 8,\n{B:.1f} m.", color=MUTED, linespacing=1.5)

    # Pass shares.
    text(40, 1378, "Share of 2,000 assumed input draws that pass, by which beam goes in last",
         size=20, weight="bold")
    text(40, 1418, "Two numbers: arriving from the south / from the north. Colour follows the lower one. "
                   "A share is not a probability. – means not applicable or not run.", color=MUTED)
    later = result["added_after_results"]["end_beam_full_support"]
    shares = lambda way, b: result["pass_shares"][way].get(f"beam{b}", {}).get("pass_share")
    end_on = lambda support: lambda b: (shares(f"endon_south_{support}", b), shares(f"endon_north_{support}", b))
    rows = [("Sideways", lambda b: (shares("sideways", b),)),
            ("Nothing below, plan's rule", end_on("none")),
            ("Nothing below, full support\narea, 0.25 m margin (added later)",
             lambda b: tuple(later[f"beam{b}"]["with_margin_and_pull"].values()) if b in END_BEAMS else (None,)),
            ("One pier", end_on("pier")), ("Full bed (size, lowering, hauling)", end_on("bed")),
            ("From above, levers", lambda b: (shares("above", b),))]

    def percent(v):
        return "<1" if 0 < v < .005 else ">99" if .995 <= v < 1 else f"{100 * v:.0f}"

    ax = fig.add_axes([370 / W, 30 / HIGH, 1190 / W, 615 / HIGH])
    cmap = LinearSegmentedColormap.from_list("b", ["#f4f8fd", "#9ec5f4", "#3987e5", "#104281"])
    for row, (label, values) in enumerate(rows):
        ax.text(-.12, row + .5, label, ha="right", va="center")
        for b in range(1, 10):
            pair = values(b)
            low = None if pair[0] is None else min(pair)
            box(ax, b - 1, row, 1, 1, "#f0efec" if low is None else cmap(low), ec="#fcfcfb")
            label = "–" if low is None else " / ".join(percent(v) for v in pair) + "%"
            ax.text(b - .5, row + .5, label, ha="center", va="center",
                    color="white" if low and low > .55 else INK)
    for b in range(1, 10):
        ax.text(b - .5, -.15, f"beam {b}" + (" (east)" if b == 1 else " (west)" if b == 9 else ""),
                ha="center", va="bottom", weight="bold" if b in END_BEAMS else "normal")
    ax.set_xlim(0, 9)
    ax.set_ylim(len(rows), -.6)
    ax.axis("off")
    fig.savefig(path, facecolor=fig.get_facecolor())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true", help="regenerate draws.csv and results.json")
    parser.add_argument("--check", action="store_true", help="recompute and compare with the files (default)")
    parser.add_argument("--figure", action="store_true", help="write roof-bed.png, needs matplotlib")
    options = parser.parse_args()
    rows = make_draws()
    text, result = draws_text(rows), run(rows)
    if options.write:
        (HERE / "draws.csv").write_text(text, newline="\n")
        (HERE / "results.json").write_text(results_text(result), newline="\n")
        print("Wrote draws.csv and results.json")
    if options.figure:
        figure(result, HERE / "roof-bed.png")
        print("Wrote roof-bed.png")
    if options.check or not (options.write or options.figure):
        if (HERE / "draws.csv").read_text() != text:
            raise SystemExit("draws.csv does not match this script")
        if (HERE / "results.json").read_text() != results_text(result):
            raise SystemExit("results.json does not match this script")
        print("draws.csv and results.json reproduced.")


if __name__ == "__main__":
    main()

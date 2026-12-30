"""Could a construction ramp disappear into the pyramid? A volume ledger for issue #23.

A. A straight external ramp is dismantled and its stone goes into the courses above it.
B. Recessed edge lanes are closed from the top down with infill.

Standard library only. --figure also needs matplotlib.
"""
import argparse
import json
import math
import random
from itertools import product
from pathlib import Path

SIDE, HEIGHT = 230.3, 146.6           # m, ideal envelope used by this project
FACE = 2 * HEIGHT / SIDE              # tangent of the face angle
VOLUME = SIDE**2 * HEIGHT / 3
HERE = Path(__file__).parent

# Assumed ranges. None is a measurement of a ramp at Khufu's pyramid.
GRADES = (0.07, 0.10, math.tan(math.radians(7)))
CRESTS = (10, 20, 30)                 # m, width of the running surface
BATTERS = (0.25, 0.5, 1.0)            # m outward per m of height, each side
CASING = 1.5                          # m, horizontal depth of fine stone kept out of reuse
STOPS = {"160 ft, Rigby p. 6": 48.8, "Half height, issue #23": 73.3}
# Edge lane from Rosell Roig: W, H and slope of the omitted channel.
LANE_W, LANE_H, LANE_ANGLE = 3.8, 4.26, math.radians(7)
BLOCK = 0.71 * 1.27 * 1.27            # m3; the third dimension is assumed equal to 1.27 m


def above(h):
    """Ideal pyramid volume above height h."""
    return VOLUME * (1 - h / HEIGHT)**3


def core_above(h, casing=CASING):
    """Volume above h that remains after an outer band of fine casing is excluded."""
    side = SIDE * (1 - h / HEIGHT) - 2 * casing
    return max(0, side)**3 * FACE / 6


def ramp(h, grade, crest, batter):
    """Volume and mean height of a straight ramp that lands on the face at height h.

    The ramp stops at the sloping face, so at depth d below its landing it is
    d * run long, and its sides are at most d * run * grade tall there.
    """
    run = 1 / grade - 1 / FACE
    sides = batter * grade * run**2
    volume = run * crest * h**2 / 2 + sides * h**3 / 3
    moment = run * crest * h**3 / 6 + sides * h**4 / 12
    return volume, moment / volume


def ramp_sampled(h, grade, crest, batter, points=400_000, seed=23):
    """Independent check: throw points in a box and count those in the ramp."""
    rng = random.Random(seed)
    toe, tip, half = h / FACE - h / grade, h / FACE, crest / 2 + batter * h
    hits = total = 0
    for _ in range(points):
        x, y, z = rng.uniform(toe, tip), rng.uniform(-half, half), rng.uniform(0, h)
        top = h - (tip - x) * grade
        if z <= top and z >= x * FACE and abs(y) <= crest / 2 + batter * (top - z):
            hits += 1
            total += z
    return hits / points * (tip - toe) * 2 * half * h, total / hits


def crossover(grade, crest, batter, usable=1.0, casing=CASING):
    """Highest stop at which all usable ramp stone still fits in the core above."""
    low, high = 1.0, HEIGHT - 1
    for _ in range(60):
        mid = (low + high) / 2
        if usable * ramp(mid, grade, crest, batter)[0] < core_above(mid, casing):
            low = mid
        else:
            high = mid
    return low


def widest_that_fits(h, grade, batter):
    """Crest width at which the ramp equals the core above h. Negative: none fits."""
    sides = ramp(h, grade, 1e-9, batter)[0]
    per_metre = ramp(h, grade, 1, 0)[0]
    return (core_above(h) - sides) / per_metre


def external(h, grade, crest, batter):
    volume, mean = ramp(h, grade, crest, batter)
    need = core_above(h)
    placed = min(volume, need)
    target = h + (HEIGHT - h) / 4     # mean height of the pyramid above h
    return dict(grade=round(grade, 4), crest_m=crest, batter=batter,
                ramp_m3=round(volume), core_needed_m3=round(need),
                ramp_over_need=round(volume / need, 3),
                left_over_m3=round(volume - placed),
                usable_share_to_fill_need=round(need / volume, 3),
                mean_height_in_ramp_m=round(mean, 1),
                mean_second_lift_m=round(target - mean, 1),
                # Raising the ramp itself, against raising the whole ideal pyramid.
                extra_lift_share=round(volume * mean / (VOLUME * HEIGHT / 4), 3))


def edge(top, lanes, minutes, hours=10, days=300):
    """Close edge lanes downward. Each lane has one working face.

    The full rectangle is counted, which slightly overstates the infill.
    """
    length = top / math.sin(LANE_ANGLE)
    volume = LANE_W * LANE_H * length
    blocks = volume / BLOCK
    return dict(top_m=top, lanes=lanes, lane_length_m=round(length),
                infill_m3=round(volume * lanes), share_of_pyramid=round(volume * lanes / VOLUME, 4),
                blocks_per_lane=round(blocks), minutes_per_block=minutes,
                closing_years=round(blocks * minutes / 60 / hours / days, 2))


def run():
    grid = list(product(GRADES, CRESTS, BATTERS))
    stops = {}
    for name, h in STOPS.items():
        cases = [external(h, *g) for g in grid]
        ratios = sorted(c["ramp_over_need"] for c in cases)
        stops[name] = dict(height_m=h, pyramid_above_share=round(above(h) / VOLUME, 3),
                           ratio_range=[ratios[0], ratios[-1]],
                           ramps_that_fit=sum(r <= 1 for r in ratios), ramps=len(ratios), cases=cases)
    heights = sorted(crossover(*g) for g in grid)
    checks = []
    for g in ((0.07, 20, 0.5), (0.10, 10, 0.25), (GRADES[2], 30, 1.0)):
        exact, sampled = ramp(48.8, *g), ramp_sampled(48.8, *g)
        checks.append(dict(ramp=[round(v, 4) for v in g], formula_m3=round(exact[0]), sampled_m3=round(sampled[0]),
                           error=round(sampled[0] / exact[0] - 1, 4),
                           mean_height_m=[round(exact[1], 2), round(sampled[1], 2)]))
    base = (0.07, 20, 0.5)
    widths = [dict(grade=round(g, 4), batter=b, widest_crest_m=round(widest_that_fits(73.3, g, b), 1))
              for g in GRADES for b in (0, *BATTERS)]
    return dict(
        inputs=dict(side_m=SIDE, height_m=HEIGHT, volume_m3=round(VOLUME), casing_m=CASING,
                    grades=[round(g, 4) for g in GRADES], crests_m=CRESTS, batters=BATTERS,
                    lane=[LANE_W, LANE_H, 7], block_m3=round(BLOCK, 3)),
        external=dict(stops=stops, highest_stop_that_fits_m=[round(heights[0], 1), round(heights[-1], 1)],
                      reference_ramp=dict(ramp=base, highest_stop_m=round(crossover(*base), 1),
                                          by_usable_share={str(u): round(crossover(*base, usable=u), 1)
                                                           for u in (1, .75, .5, .25)},
                                          by_casing_m={str(c): round(crossover(*base, casing=c), 1)
                                                       for c in (0, 1.5, 3)})),
        half_height_widest_crest=widths,
        edge=[edge(top, lanes, m) for top, lanes, m in
              ((73.3, 1, 8), (139, 1, 8), (139, 4, 4), (139, 4, 8), (139, 4, 15))],
        volume_check=checks)


def figure(path):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    hs = [20 + i for i in range(81)]
    grid = list(product(GRADES, CRESTS, BATTERS))
    fig, ax = plt.subplots(figsize=(9.5, 5.6), dpi=150)
    ax.fill_between(hs, [min(ramp(h, *g)[0] for g in grid) / 1e6 for h in hs],
                    [max(ramp(h, *g)[0] for g in grid) / 1e6 for h in hs],
                    color="#d98b3a", alpha=.25, lw=0, label="Stone in the ramp, all 27 assumed shapes")
    ax.plot(hs, [ramp(h, .07, 20, .5)[0] / 1e6 for h in hs], color="#b5651d", lw=2.2,
            label="Ramp with 7% grade, 20 m crest")
    ax.plot(hs, [core_above(h) / 1e6 for h in hs], color="#1f5fa8", lw=2.6,
            label="Core still to be built above the ramp")
    for h, text in ((48.8, "160 ft\n(Houdin, in Rigby)"), (73.3, "Half height")):
        ax.axvline(h, color="#666", lw=1, ls=":")
        ax.text(h + .8, 2.36, text, fontsize=9, color="#444", va="top")
    ax.set(xlim=(20, 100), ylim=(0, 2.4), xlabel="Height where the external ramp stops (m)",
           ylabel="Volume (million m³)")
    ax.set_title("A ramp can only vanish into the pyramid if it stops low", loc="left", fontsize=13, weight="bold")
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(frameon=False, loc="upper center", bbox_to_anchor=(.5, -.13), ncol=3, fontsize=8.5)
    fig.tight_layout()
    fig.savefig(path)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--figure", action="store_true")
    parser.add_argument("--check", action="store_true", help="compare with results.json and write nothing")
    options = parser.parse_args()
    result = run()
    text = json.dumps(result, indent=1) + "\n"
    if options.check:
        if text != (HERE / "results.json").read_text():
            raise SystemExit("results.json does not match this script")
        if any(abs(c["error"]) > .015 for c in result["volume_check"]):
            raise SystemExit("The formula and the sampled volume disagree")
        raise SystemExit(print("Results reproduced. Both volume methods agree."))
    (HERE / "results.json").write_text(text)
    if options.figure:
        figure(HERE / "ramp-reuse.png")
    brief = {k: v for k, v in result.items() if k != "external"}
    print(json.dumps(brief, indent=1))
    for name, s in result["external"]["stops"].items():
        print(name, {k: v for k, v in s.items() if k != "cases"})
        print("  reference", next(c for c in s["cases"] if (c["grade"], c["crest_m"], c["batter"]) == (.07, 20, .5)))
    print({k: v for k, v in result["external"].items() if k != "stops"})

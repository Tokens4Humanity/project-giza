"""Score a layout of passing bays with the construction clock of issue 14."""
import bisect, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../construction-clock"))
from clock import PATH_RATIO, Config, Sim

LENGTH = PATH_RATIO * 73.3
APART = 25.0
RULES = ("loaded-priority", "alternating")
CASES = [(k, rule) for k in (3, 4, 5, 6) for rule in RULES]
RUNS = (dict(), dict(vary_move=0.1, seed=1), dict(vary_move=0.1, seed=2), "closure")
# Minutes a crew spends at the base before it can leave again. The plan used the clock's default, zero.
BASE_MIN = float(os.environ.get("BASE_MIN", 0))
TAG = "" if BASE_MIN == 0 else "-base-%s" % os.environ["BASE_MIN"]


def valid(bays):
    edges = [0.0, *bays, LENGTH]
    return all(b - a >= APART for a, b in zip(edges, edges[1:]))


def delivered(bays, rule, **changes):
    """Loads delivered in one shift with bays at the given distances along the lane."""
    sim = Sim(Config(**{"spacing_m": LENGTH / (len(bays) + 1), "crews": 8, "bay_up": 2, "policy": rule, "base_min": BASE_MIN, **changes}))
    sim.edges = [0.0, *bays, LENGTH]
    spans = [b - a for a, b in zip(sim.edges, sim.edges[1:])]
    sim.up_ms = [round(x / sim.c.v_up * 1000) for x in spans]
    sim.down_ms = [round(x / sim.c.v_down * 1000) for x in spans]
    return sim.run()["delivered"]


def score(bays, rule):
    """The fewest loads delivered in the four runs of the protocol. A layout that breaks the 25 m rule scores zero."""
    bays = sorted(float(b) for b in bays)
    if not valid(bays):
        return 0
    middle = bisect.bisect_right(bays, LENGTH / 2)
    return min(delivered(bays, rule, **(dict(closures=((middle, 120, 15),)) if run == "closure" else run)) for run in RUNS)


def job(item):
    bays, rule = item
    return score(bays, rule)


def equal(k):
    return [LENGTH * (i + 1) / (k + 1) for i in range(k)]


if __name__ == "__main__":
    import time
    from clock import simulate
    for spacing, n in ((100, 7), (150, 4)):
        a = simulate(spacing_m=LENGTH / (n + 1), crews=8, bay_up=2)[0]["delivered"]
        print("equal spacing, %d bays: clock %d, this file %d" % (n, a, delivered(equal(n), "loaded-priority")))
    every = [100.0 * i for i in range(1, 8)]
    print("bays every 100 m: clock %d, this file %d" % (simulate(spacing_m=100, crews=8, bay_up=2)[0]["delivered"], delivered(every, "loaded-priority")))
    start = time.time()
    for k, rule in CASES:
        print(k, rule, "equal spacing scores", score(equal(k), rule))
    print("seconds for 8 scores: %.2f" % (time.time() - start))

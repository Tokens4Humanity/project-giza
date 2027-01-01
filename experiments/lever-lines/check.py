"""Independent check of the lever-lines rules, written from PLAN.md only.

Standard library only. Reads draws as JSON lines {"id", "p"} on standard input,
as written by `node experiments/lever-lines/study.mjs draws`.

  python3 experiments/lever-lines/check.py probe [--above] < draws.jsonl > probe.jsonl
  python3 experiments/lever-lines/check.py years < draws.jsonl > years.jsonl
  python3 experiments/lever-lines/check.py compare draws.jsonl [years.jsonl]   (checks 4 and 5)

Readings of the plan that are choices, not facts:
  * The first stage starts at the bottom of the first course at or above the
    height where levers take over.
  * A line that serves a course climbs the courses below it. Courses are grouped
    from the bottom until the step is deep enough, and a shallow rest joins the
    group below. The grouping is redone for each height served.
  * The missing strip is the core behind the casing, on two faces, measured at
    mid course. Casing of those two faces is half the course's casing.
  * A finished block in the last stage leaves at once.
"""
import csv
import heapq
import inspect
import json
import math
import random
import statistics
import subprocess
import sys
from functools import partial
from multiprocessing import Pool
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "whole-build"))
import second_model  # noqa: E402

H, HALF = second_model.H, second_model.HALF
K = HALF / H                      # R / H: run for each metre of rise
KINDS = second_model.KINDS
width_at = second_model.width_at
PROBE_HEIGHTS = (60, 80, 100, 120, 140)
SEED = "lever-lines-check"        # this program's own random stream


# Rules

def group(rises, need, k=K):
    """Rule G. Rises of the courses, bottom up, into stages."""
    stages, current = [], []
    for rise in rises:
        current.append(rise)
        if k * sum(current) >= need:
            stages.append(current)
            current = []
    if current:
        if stages:
            stages[-1] = stages[-1] + current
        else:
            stages.append(current)
    return stages


def need_depth(p):
    return math.sqrt(p["footprint"]) / 2 + p["margin"]


def line_count(a, p):
    """Lines on half the perimeter of the terrace at height a."""
    face = math.sqrt(p["footprint"]) + 2 * p["reach"]
    return max(1, int(2 * width_at(a) / face))


def stage_time(rise, tonnes, p):
    """Rule S: vertical and sideways lift, then one reset. Seconds."""
    heavy = max(1.0, tonnes / 2.5)
    return heavy * (200 * rise / .813 + 20 * K * rise / .19) + 60 * p["leverReset"]


def strip_depths(stages, k=K):
    """Rule O: depth of the missing strip for each course of the line, bottom up."""
    return [k * sum(stage[i + 1:]) for stage in stages for i in range(len(stage))]


# Rule U: an event simulation of the line

def simulate(times, spread, blocks, warm, rng):
    """Blocking line with no room between stages and a block always waiting.

    Returns (mean seconds between blocks leaving, mean seconds from first lift
    to leaving). A stage holds one block until the stage above is empty.
    """
    n = len(times)
    if n == 0:
        return 0.0, 0.0
    var = math.log(1 + spread * spread)
    mu, sigma = -var / 2, math.sqrt(var)
    gauss, exp = rng.gauss, math.exp
    entered = [None] * n          # entry time of the block on each stage
    done = [False] * n
    events = []

    def lift(i, now):
        factor = exp(gauss(mu, sigma)) if spread else 1.0
        heapq.heappush(events, (now + times[i] * factor, i))

    entered[0] = 0.0
    lift(0, 0.0)
    left, total, start, now = 0, 0.0, 0.0, 0.0
    while left < warm + blocks:
        now, i = heapq.heappop(events)
        done[i] = True
        # Move this block up if possible, then let the ones below follow.
        while i >= 0 and done[i] and (i == n - 1 or entered[i + 1] is None):
            if i == n - 1:
                left += 1
                if left == warm:
                    start = now
                elif warm < left <= warm + blocks:
                    total += now - entered[i]
            else:
                entered[i + 1] = entered[i]
                lift(i + 1, now)
            entered[i] = None
            done[i] = False
            if i == 0:
                entered[0] = now
                lift(0, now)
            i -= 1
    return (now - start) / blocks, total / blocks


def run_line(stages, tonnes, p, blocks, key, warm=6):
    times = [stage_time(sum(s), tonnes, p) for s in stages]
    rng = random.Random(f"{SEED}:{key}")
    return simulate(times, p["spread"], blocks, max(50 * warm, warm * len(times)), rng), times


# Course data, taken from the second model's own rules

def courses():
    z = second_model.heights()
    return [(a, b - a) for a, b in zip(z, z[1:])]


def course_volumes(p):
    """(casing m3, core and voids m3) for each course, as second_model counts them."""
    shape = [0.7188, 0.7188, 0.3486, 0.1353]
    rows, raw = [], 0.0
    for a, h in courses():
        b, m = a + h, a + h / 2
        gross = (2 * HALF) ** 2 * H / 3 * ((1 - a / H) ** 3 - (1 - b / H) ** 3)
        f = shape[0] if m <= 3 else (0 if m > 13 else
            shape[1] + (m - 3) / 5 * (shape[2] - shape[1]) if m <= 8 else
            shape[2] + (m - 8) / 5 * (shape[3] - shape[2]))
        raw += gross * f
        rows.append((a, h, m, gross, f))
    faces = sum(width_at(r[2]) * r[1] for r in rows)
    beams = 43 * p["beamMass"] / 2.7
    small = max(0, p["graniteMass"] / 2.7 - beams)
    granite_courses = sum(1 for r in rows if 42 <= r[0] < 48.84)
    beam_levels = [(48.84, 9), (51.5, 9), (54.2, 9), (56.9, 8), (59.6, 8)]
    out = []
    for a, h, m, gross, f in rows:
        rock = min(gross, gross * f * p["rock"] / raw)
        outer = min(p["casing"] * width_at(m) * h / faces, .9 * (gross - rock))
        gran = small / granite_courses if 42 <= a < 48.84 else 0
        here = sum(n for y, n in beam_levels if a <= y < a + h)
        rest = gross - rock - outer - gran - here * p["beamMass"] / 2.7
        out.append((outer, max(0, rest)))
    return out


def left_out(course_ids, stages, p, volumes):
    """Rule O: {course index: (core m3, casing m3)} left out."""
    rows = courses()
    out = {}
    for i, depth in zip(course_ids, strip_depths(stages)):
        a, h = rows[i]
        casing, core = volumes[i]
        out[i] = (min(core, 2 * width_at(a + h / 2) * h * depth), casing / 2)
    return out


def first_course(limit):
    return next((i for i, (a, _) in enumerate(courses()) if a >= limit - 1e-9), len(courses()))


# Probe

def target_course(y, above):
    """The course a probe height stands for.

    The plan does not say. Default: the course that holds height y. With
    above, the first course whose bottom is at or above y.
    """
    for i, (a, h) in enumerate(courses()):
        if (a >= y) if above else (a <= y < a + h):
            return i
    raise ValueError(y)


def probe_draw(row, above=False, blocks=12000):
    p, rows = row["p"], courses()
    volumes = course_volumes(p)
    base = first_course(p["handover"])
    everything = list(range(base, len(rows)))
    whole = left_out(everything, group([rows[i][1] for i in everything], need_depth(p)), p, volumes)
    out = []
    for y in PROBE_HEIGHTS:
        top = target_course(y, above)
        a, h = rows[top]
        ids = list(range(base, top))
        stages = group([rows[i][1] for i in ids], need_depth(p))
        tonnes = p["footprint"] * h * p["density"]
        (interval, time_up), times = run_line(stages, tonnes, p, blocks, f"probe:{row['id']}:{y}")
        left = left_out(ids, stages, p, volumes)
        out.append({
            "id": row["id"], "height": y, "course_base_m": a,
            "stages": len(stages), "sizes": [len(s) for s in stages],
            "rises_m": [round(sum(s), 4) for s in stages],
            "courses": len(ids), "lines": line_count(a, p), "lines_at_height": line_count(y, p),
            "interval_s": interval, "time_up_s": time_up,
            "slowest_s": max(times), "sum_s": sum(times),
            "left_core_m3": sum(v[0] for v in left.values()),
            "left_casing_m3": sum(v[1] for v in left.values()),
            "whole_left_core_m3": sum(v[0] for v in whole.values()),
            "whole_left_casing_m3": sum(v[1] for v in whole.values()),
        })
    return out


# Years: the second model with the lever parts swapped

class Published:
    """The published lever rules. Only used to test that the patching is exact."""

    def __init__(self, p, limit):
        self.p, self.limit, self.a = p, limit, 0.0
        self.rows = courses()

    def lines(self, a):
        self.a = a
        return max(1, int(2 * width_at(a) / self.p["leverSpace"]))

    def cut(self, loads, **course):
        return loads

    def lift(self, n, t, **late):
        below = [220 * h / .813 for b, h in self.rows if self.limit - 1e-9 <= b < self.a]
        heavy, reset = max(1, t / 2.5), 60 * self.p["leverReset"]
        carry = 8 * (sum(below) * heavy + len(below) * reset) / 3600
        return carry, max(below, default=0) * heavy + reset

    def late_days(self, daily):
        return 0.0


class Full:
    """Rules S, G, D, U and O."""

    def __init__(self, p, limit, key="", blocks=500):
        self.p, self.limit, self.key, self.blocks = p, limit, key, blocks
        self.rows = courses()
        self.volumes = course_volumes(p)
        self.base = first_course(limit)
        self.need = need_depth(p)
        ids = list(range(self.base, len(self.rows)))
        whole = group([self.rows[i][1] for i in ids], self.need)
        self.left = left_out(ids, whole, p, self.volumes)
        self.ratios = {}          # course index: (interval/slowest, time/sum)
        self.a = 0.0
        self.late = {}            # course base: [labour h, lever s, set s, lane days]

    def stages_to(self, top):
        return group([h for _, h in self.rows[self.base:top]], self.need)

    def factors(self, top, stages):
        """Simulate this very line once, with one block size."""
        if top not in self.ratios:
            tonnes = self.p["footprint"] * .65 * self.p["density"]
            (interval, time_up), times = run_line(
                stages, tonnes, self.p, self.blocks, f"years:{self.key}:{top}", warm=3)
            self.ratios[top] = interval / max(times), time_up / sum(times)
        return self.ratios[top]

    def line(self, tonnes):
        """(interval s, time up s, rise m) for the line to the current course."""
        top = next(i for i, r in enumerate(self.rows) if r[0] == self.a)
        stages = self.stages_to(top)
        if not stages:
            return 0.0, 0.0, 0.0
        times = [stage_time(sum(s), tonnes, self.p) for s in stages]
        alpha, beta = self.factors(top, stages)
        return alpha * max(times), beta * sum(times), sum(map(sum, stages))

    def lines(self, a):
        self.a = a
        return line_count(a, self.p)

    def cut(self, loads, i, n_core, n_case, size):
        """Take the stones of the open faces out of this course's main loads."""
        self.here = (0.0, 0.0)
        if i not in self.left:
            return loads
        core, casing = self.left[i]
        core_n = min(n_core, core * (1 - self.p["mortar"]) / size)
        case_n = n_case / 2
        self.here = (core_n, case_n)
        (nc, tc), (ns, ts), granite = loads
        return [(nc - core_n, tc), (ns - case_n, ts), granite]

    def lift(self, n, t, kind, carry, set_min, lane_s, shift):
        interval, time_up, rise = self.line(t)
        extra = 8 * (time_up + self.p["walk"] * rise) / 3600
        # The stones left out of this course go up later.
        late_n = self.here[kind] if kind < 2 else 0.0
        if late_n:
            d = self.late.setdefault(self.a, [0.0, 0.0, 0.0, 0.0])
            d[0] += late_n * (carry + extra + 8 * set_min / 60)
            d[1] += late_n * interval / line_count(self.a, self.p) / shift
            d[2] += late_n * set_min * 60 / line_count(self.a, self.p) / shift
            d[3] += late_n * lane_s / shift
        return extra, interval

    def late_days(self, daily):
        """Open faces are filled top down, one course after another."""
        return sum(max(lever, setting, lane, labour / daily)
                   for labour, lever, setting, lane in self.late.values())


PATCHES = (
    ("    big = kind in", "    ext = EXT(p, limit)\n    big = kind in"),
    ('        lines = max(1, int(2 * width_at(a) / p["leverSpace"]))\n',
     '        lines = ext.lines(a)\n'
     '        loads = ext.cut(loads, i=i, n_core=n_core, n_case=n_case, size=size)\n'),
    ('                heavy = max(1, t / 2.5)\n'
     '                steps = sum(1 for l in layers if limit - 1e-9 <= l[0] < a)\n'
     '                carry += 8 * (lever_work * heavy + steps * 60 * p["leverReset"]) / 3600\n'
     '                lever_days += n * (lever_slow * heavy + 60 * p["leverReset"]) / lines / shift\n',
     '                extra, busy_s = ext.lift(n, t, kind=k, carry=carry, set_min=set_min,\n'
     '                                         lane_s=headway(y, t) / lanes(y), shift=shift)\n'
     '                carry += extra\n'
     '                lever_days += n * busy_s / lines / shift\n'),
    ("    build = max(total + prep", "    later += ext.late_days(daily)\n    build = max(total + prep"),
)


def patched_years(factory):
    """second_model.years with the lever parts handed to factory(p, limit)."""
    source = inspect.getsource(second_model.years)
    for old, new in PATCHES:
        assert source.count(old) == 1, f"second_model.py changed near: {old!r}"
        source = source.replace(old, new)
    space = dict(vars(second_model))
    space["EXT"] = factory
    exec(source, space)
    return space["years"]


def years_draw(row):
    out = {"id": row["id"]}
    for kind in KINDS:
        factory = lambda p, limit, kind=kind: Full(p, limit, f"{row['id']}:{kind}")
        out[kind] = round(patched_years(factory)(kind, row["p"]), 3)
    return out


# Compare with the other program

def read_draws(lines):
    return [json.loads(line) for line in lines if line.strip()]


def pooled(function, rows):
    with Pool() as pool:
        return pool.map(function, rows, chunksize=1)


def verdict(name, ok, detail):
    print(f"  {'PASS' if ok else 'FAIL'}  {name}: {detail}")
    return ok


def probe_theirs():
    run = subprocess.run(["node", str(HERE / "study.mjs"), "probe"],
                         capture_output=True, text=True, check=True)
    return {(r["id"], r["z"]): r for r in read_draws(run.stdout.splitlines())}


def compare_probe(draws):
    theirs = probe_theirs()
    chosen = [r for r in draws if r["id"] < 20]
    for above in (False, True):
        mine = [x for result in pooled(partial(probe_draw, above=above), chosen) for x in result]
        label = "first course at or above y" if above else "course that holds y (primary)"
        pairs = [(m, theirs[(m["id"], m["height"])]) for m in mine
                 if (m["id"], m["height"]) in theirs]
        n = len(pairs)
        print(f"Check 4, height read as {label}: {n} of {len(mine)} rows paired")

        def count(name, test):
            good = sum(test(m, t) for m, t in pairs)
            verdict(name, good == n == 100, f"{good} of {n} match")

        def within(name, limit, my, their):
            gaps = [abs(my(m) - their(t)) / max(1e-9, abs(their(t))) for m, t in pairs]
            good = sum(g <= limit for g in gaps)
            verdict(f"{name} within {limit:.0%}", good == n == 100,
                    f"{good} of {n}, middle gap {statistics.median(gaps):.3%}, worst {max(gaps):.3%}")

        count("stage count", lambda m, t: m["stages"] == t["stages"])
        count("stage sizes", lambda m, t: m["sizes"] == t["sizes"])
        count("lines (terrace at course base)", lambda m, t: m["lines"] == t["linesAtCourse"])
        count("lines (width at height y)", lambda m, t: m["lines_at_height"] == t["lines"])
        within("interval", .03, lambda m: m["interval_s"], lambda t: t["interval"])
        within("time up the line", .03, lambda m: m["time_up_s"], lambda t: t["time"])
        within("left-out core, below y", .01, lambda m: m["left_core_m3"], lambda t: t["leftCore"])
        within("left-out casing, below y", .01, lambda m: m["left_casing_m3"], lambda t: t["leftCasing"])
        within("left-out core, whole pyramid", .01,
               lambda m: m["whole_left_core_m3"], lambda t: t["leftCoreAll"])
        within("left-out casing, whole pyramid", .01,
               lambda m: m["whole_left_casing_m3"], lambda t: t["leftCasingAll"])


def compare_years(draws, path):
    if path:
        mine = read_draws(open(path))
    else:
        mine = pooled(years_draw, draws)
    mine = {r["id"]: r for r in mine}
    with open(HERE / "runs.csv") as handle:
        runs = list(csv.DictReader(handle))
    gaps, signed, split = {k: [] for k in KINDS}, {k: [] for k in KINDS}, {k: 0 for k in KINDS}
    for r in runs:
        kind, ledger = r["proposal"], r["full"]
        my = mine[int(r["draw"])][kind]
        finished = (not ledger.startswith(">"), my <= 100)
        if all(finished):
            gaps[kind].append(abs(my - float(ledger)) / float(ledger))
            signed[kind].append(my / float(ledger) - 1)
        elif any(finished):
            split[kind] += 1
    every = [g for k in KINDS for g in gaps[k]]
    print(f"Check 5, years with full rules: {len(every)} finished pairs of {len(runs)}")
    middle = statistics.median(every)
    close = sum(g <= .25 for g in every) / len(every)
    verdict("middle difference at most 10%", middle <= .10, f"{middle:.2%}")
    verdict("at least 90% of finished pairs within 25%", close >= .90, f"{close:.2%}")
    for kind in KINDS:
        g = gaps[kind]
        if g:
            print(f"    {kind:9s} pairs {len(g):3d}  middle gap {statistics.median(g):.2%}  "
                  f"within 25% {sum(x <= .25 for x in g) / len(g):.1%}  "
                  f"middle signed (this program over ledger) {statistics.median(signed[kind]):+.2%}  "
                  f"finished in only one program {split[kind]}")
    # The counts behind the verdict, as this program sees them. Not a tolerance.
    ledger = {}
    for r in runs:
        value = r["full"]
        ledger.setdefault(int(r["draw"]), {})[r["proposal"]] = (
            math.inf if value.startswith(">") else float(value))
    for label, table in (("this program", mine), ("ledger", ledger)):
        rows = [{k: (v if v <= 100 else math.inf) for k, v in row.items() if k in KINDS}
                for row in table.values()]
        print(f"  {label}: finished by 20 / 27 years, and times fastest, of {len(rows)}")
        for kind in KINDS:
            print(f"    {kind:9s} {sum(r[kind] <= 20 for r in rows):3d} "
                  f"{sum(r[kind] <= 27 for r in rows):3d} "
                  f"{sum(r[kind] == min(r.values()) < math.inf for r in rows):3d}")


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode == "probe":
        rows = [r for r in read_draws(sys.stdin) if r["id"] < 20]
        function = partial(probe_draw, above="--above" in sys.argv)
        for result in pooled(function, rows):
            for line in result:
                print(json.dumps(line))
    elif mode == "years":
        for result in pooled(years_draw, read_draws(sys.stdin)):
            print(json.dumps(result))
    elif mode == "compare":
        draws = read_draws(open(sys.argv[2]))
        compare_probe(draws)
        compare_years(draws, sys.argv[3] if len(sys.argv) > 3 else None)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()

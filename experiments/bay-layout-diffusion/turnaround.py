"""Not in the plan: does the gain of uneven bays survive a turnaround at the base? Prints the table of the report."""
import bisect, json, os

import layout as L

RULE = "loaded-priority"
best = {r["bays"]: r["best layouts"]["cross-entropy"]["bays at m"] for r in json.load(open(os.path.join(L.HERE, "more.json"))) if r["rule"] == RULE}


def score(bays, minutes):
    """The four runs of the plan, with crews held `minutes` at the base before they can leave again."""
    middle = bisect.bisect_right(bays, L.LENGTH / 2)
    runs = [dict(closures=((middle, 120, 15),)) if run == "closure" else run for run in L.RUNS]
    return min(L.delivered(bays, RULE, base_min=minutes, **run) for run in runs)


print("| Minutes at the base | Bays | Equal spacing | Best layout found at zero minutes |")
print("|---:|---:|---:|---:|")
for minutes in (0, 0.5, 1, 2, 5):
    for k in (3, 4, 5, 6):
        print("| %s | %d | %d | %d |" % (minutes, k, score(L.equal(k), minutes), score(best[k], minutes)))

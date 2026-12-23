"""River transport test. Measures what the ledger shows, then runs ranges instead of single values.
Run: python3 transport.py   (stdlib, fixed seed). Every range below is an assumption, not a measurement."""
import csv, math, random, statistics as st

led = {(r["section"], int(r["day"])): r for r in csv.DictReader(open("ledger.csv"))}

# ---- 1. measured from the logbook (restored entries flagged by the ledger) ----
LOADED_DEPARTURES = [("BI", 26), ("BII", 3), ("BII", 6), ("BIII", 16), ("BIV", 21)]
RUNS = {"BI 25-30": (6, 1), "BII 1-8": (8, 2), "BIII 13 to BIV 25": (13, 2)}   # days, deliveries
for k in LOADED_DEPARTURES:
    assert k in led, k
INTERVALS = {"BII 3 -> 6": 6 - 3, "BIII 16 -> BIV 21": 21 - 16}

# ---- 2. assumed ranges ----
R = {
    "cycle_days": (3.0, 5.4),    # shortest interval .. days per delivery over the runs
    "load_t":     (25, 80),      # low: popular 10-15 blocks; high: Tallet 70-80 t
    "block_t":    (2.0, 3.0),    # casing block
    "season_days":(99, 150),     # low: Dubray & Choi 2026; high: about five months
}
COVER_T, COVERS, CASING, YEARS = (12, 18), 39, 64070, 27.5

def model(cycle_days, load_t, block_t, season_days, cover_t):
    per_month = 30 / cycle_days * (load_t // block_t)
    per_season = season_days / cycle_days * (load_t // block_t)
    fit = int(load_t // cover_t)
    return dict(blocks_per_month=per_month,
                boats_for_casing=CASING / (per_season * YEARS),
                cover_days=math.ceil(COVERS / fit) * cycle_days if fit else None)

def pct(v, q):
    v = sorted(v); return v[int(q * (len(v) - 1))]

if __name__ == "__main__":
    print("Intervals between loaded departures (days):", INTERVALS)
    for name, (d, n) in RUNS.items(): print(f"  run {name}: {n} deliveries in {d} days")
    d, n = map(sum, zip(*RUNS.values()))
    print(f"  all runs: {n} in {d} days = one per {d/n:.1f} days\n")

    random.seed(1)
    draws = [{k: random.uniform(*v) for k, v in R.items()} for _ in range(100_000)]
    res = [model(cover_t=random.uniform(*COVER_T), **x) for x in draws]
    for key in ("blocks_per_month", "boats_for_casing", "cover_days"):
        v = [r[key] for r in res if r[key] is not None]
        print(f"{key}: median {st.median(v):.1f}, 90% range {pct(v,.05):.1f} to {pct(v,.95):.1f}")
    print(f"a cover stone does not fit on the boat in {sum(r['cover_days'] is None for r in res)/len(res):.0%} of draws")

    print("\nOne input at a time (others at midpoint): boats needed for the casing")
    mid = {k: sum(v) / 2 for k, v in R.items()}
    for k, (lo, hi) in R.items():
        a, b = (model(cover_t=15, **{**mid, k: x})["boats_for_casing"] for x in (lo, hi))
        print(f"  {k:12} {lo:>5} -> {a:4.1f}   {hi:>5} -> {b:4.1f}   swing {abs(a-b):.1f}")

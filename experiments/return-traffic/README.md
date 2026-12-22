# Return traffic vs the 8-minute dispatch (issue #14)

**Status: provisional · needs review · replication pending.** An
uninvolved reviewer is requested; the author does not promote this
claim. Claim label: **Demonstrated (simulated, within stated
bounds)** — label claimed by the author, pending reviewer. In
the charter's terms this is a **reproduced result** (the 19.76 /
37.01 year reference, re-derived from the repository's own inputs;
independent replication pending,
before anything is translated), a **corrected calculation** (the
schedule's traffic term treats the dispatch interval as free; return
geometry imposes an interval floor, derived below), and a **negative
trial** (geometries beyond the bound fail, with zero crews returning).
It is not a precise source and not evidence for historical use: a
passing simulation only shows which return geometries are compatible
with the repository's own 8-minute / 20-year throughput target.
Computational test only; no site access, hazards or permits involved.
Workstream: L — Integrated systems (B — Spiralists asks whether a
loaded crew can turn on a recessed road without blocking returns). No conflicts of interest. Preferred
public credit: @santleme.

## EXP record

- Base commit: `b264bf28382725bcced3a52b841562385f1d7c98`
- Inputs: Δ = 8/15 min, heights 36.65/73.3/146.6 m, loaded
  0.30 m/s, return 1.0 m/s, path ratio √101; declared assumptions
  below; jitter seeds 0–9 where stochastic, deterministic otherwise.
- Units: SI throughout. Checks: reference asserted before
  translation; analytical bound vs simulated threshold; repository
  tests (below). Script version: issue-14 v1 (this PR).
- Control: dedicated return path (no interaction).
- Procedure: `python3 experiments/return-traffic/return_traffic.py`
  (standard library only, ~45 s; asserts the reference first, then
  rewrites `results.csv` and `bay-spacing.svg`).
- Outputs: bound, queue grid (3 heights × 2 intervals × 7
  geometries), peak occupancy, failure cases, phase and fine-spacing
  sweeps, years translation.
- Sensitivity: jitter, turnaround phase, bay capacity, loaded speed.
- Omissions: bay construction cost, convoy batching, corner turns,
  fatigue, 5/100-year cases, archaeological signature (Unknown).
- Negative results: every geometry beyond the bound, below.
- Replication status: none yet; independent review requested.

## Question

How many loads can depart before returning crews block the next
departure? Compare a shared lane with a dedicated return path at 8
and 15 minute dispatch intervals, showing peak occupancy and failure
cases, keeping the original benchmark intact (issue #14).

## Anchors, with locators

Repository inputs, at the base commit:

- Reference synthesis: `sprint/report.py:5-6` — 8 lanes, 8 min,
  path ratio √101 (10% grade), μ = 0.20, 300,000 m³ temporary works,
  10 stages/100 m, 2 handling hours; phased 8/4/2/1 lanes at
  `sprint/schedule.py:30`.
- Base case speeds: `sprint/schedule.py:9` — loaded 0.30 m/s;
  return gang walks at 1.0 m/s (`sprint/schedule.py:33-34`).
- Native transit: `experiments/registry.md:71-74` T-011 — 110.68 min to
  move and settle one stone at 73.3 m; route length not documented.
- Heights 36.65 m, 73.3 m (half height, 87.5% of volume below it),
  146.6 m.

Declared assumptions (new parameters, not from the repository):
5 min summit turnaround, passing-bay capacity 2 returning crews,
20 m minimum same-direction gap, 5 s entry safety margin, 5 s time
step, one 8-hour shift [0, 8 h), unlimited summit staging, absolute
loaded priority, dispatch lookahead at nominal speed. Turnaround, bay
capacity, loaded speed and phase are varied in Sensitivity;
minimum gap, time step, shift length, unlimited summit staging
and absolute loaded priority are not varied — priority is the
protocol that produces starvation, and an alternating-priority
variant is an open test.

First check: re-running the band model reproduces the published
reference exactly — **8 min → 19.76 years, 15 min → 37.01 years** —
before anything is translated. The original benchmark is not
modified. Expected vs observed: the analytical bound predicts a
feasibility threshold near 110.8 m (Δ = 8) and 207.7 m (Δ = 15);
the simulation is feasible at 100/200 m and infeasible at 150/300 m
on the coarse grid, with the fine sweep locating the simulated
threshold at 105–109 m and 207–208 m (segment alignment plus the
5 s margin; effective bound 109.6 / 206.5 m).

## Result 1: the answer is a passing-geometry bound

A returning crew can use an inter-bay segment only in the gap between
two loaded entries. For bay spacing `s`, loaded speed `v_up` and
return speed `v_down`, the segment must clear up and then down inside
one dispatch interval `Δ`:

```
s_max = Δ / (1/v_up + 1/v_down)
```

- Δ = 8 min → **s_max = 110.8 m** (109.6 m with the 5 s margin)
- Δ = 15 min → **s_max = 207.7 m** (206.5 m with margin)
- At 0.15 m/s loaded speed, the value used in Rosell Roig's
  comparative framework [3], Δ = 8 min → **62.6 m**; Δ = 15 → 117.4 m
- If the T-011 transit time applied to this 737 m path
  (≈ 0.11 m/s equivalent; route length undocumented, so this is a
  sensitivity, not a measured speed), Δ = 8 min → **47.9 m**

This bound is not universal: it holds under the modelled traffic
policy (loaded priority, one crew per inter-bay segment, returning
crews waiting in bays) and geometry. A wider lane, a dedicated
return, convoy batching or alternating priority each change or
remove it, as noted below. Equivalently, under this policy, bay
spacing sets an interval floor: 100 m → 7.22 min,
150 m → 10.83 min, 200 m → 14.44 min, 300 m → 21.67 min. If a
returning gang can pass a loaded sled anywhere (lane wide enough),
return traffic costs nothing and the dedicated-return numbers apply.
The question therefore reduces to passing width — a measurable
geometry claim, not a scheduling preference. This is the same
structure as single-track railway capacity, where the section
between passing places governs and capacity carries the term
L(1/V_up + 1/V_down) plus a passing waste time [1]; priority meet
delay on single track is the classical Petersen model [2]. Here the
waste time q is analogous in structure to, not identical with,
the declared 5 s entry margin; loaded priority replaces
alternation, which is why failure appears as return starvation
rather than departure delay.

![Bay spacing vs minimum sustainable interval](bay-spacing.svg)

Original diagram by @santleme, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Code Apache-2.0, prose and results.csv CC BY 4.0, per
[LICENSING.md](../../LICENSING.md).

## Result 2: queue test at half height (73.3 m, 737 m path)

Loaded crews have priority; returning crews wait in off-lane bays
and may enter a segment only if they can clear it before the next
loaded entry. Full grid in `results.csv`. Mean return is
phase-dependent (next section), so the table gives the deterministic
value at 5 min turnaround and the verdict rests on returns completed
and queue growth, not on the mean.

| Geometry | Δ | Departures | Returns done | Peak lane / up / down | Mean return (5 min turnaround phase) | Verdict |
|---|---|---|---|---|---|---|
| Dedicated return (control) | 8 min | 60 | 53 | 8 / 6 / 2 | 12.3 min | sustains |
| Shared, bays 50 m | 8 min | 60 | 53 | 8 / 6 / 3 | 17.2 min | sustains |
| Shared, bays 100 m | 8 min | 60 | 53 | 8 / 6 / 3 | 17.2 min | sustains |
| Shared, bays 150 m | 8 min | 60 | **0** | 8 / 6 / 2 | — | **fails** |
| Shared, no bays | 8 min | 60 | **0** | 6 / 6 / 0 | — | **fails** |
| Dedicated return (control) | 15 min | 32 | 29 | 4 / 3 / 1 | 12.3 min | sustains |
| Shared, bays 200 m | 15 min | 32 | 28 | 5 / 3 / 2 | 28.2 min | sustains |
| Shared, bays 300 m | 15 min | 32 | **0** | 5 / 3 / 2 | — | **fails** |

Peaks are separate maxima over the shift, not simultaneous
(up + down need not equal lane), and the returning peak includes
crews waiting in bays. Failure mode is not departure delay — in
the deterministic grid, under loaded priority, departures never
slip (under jitter the worst slip is 0.3 min). Returning crews **starve at the summit**:
with bays at 150 m and Δ = 8, zero of 55 crews get back down in a
shift. With a finite crew pool that is the blocking event: the pool
lower bound at half height is ⌈58.2 / 8⌉ = **8 crews per lane**
(40.9 min up + 5 min turnaround + 12.3 min down; 8 loads depart
before the first crew is back at the base). If returns starve,
departures stop after those 8 loads. Across 8 lower lanes that is
64 crews; at the schedule's 37 pullers per gang, 2,368 pullers on
the lanes at peak, before relief, setting and supply crews.

## Result 3: what it does to the 20-year scenario

Translating the interval floor through the same band model:

| Return geometry | Effective interval | Years |
|---|---|---|
| Dedicated return, or pass anywhere | 8.00 min | **19.8** (unchanged) |
| Bays every 100 m | 8.00 min (floor 7.22) | **19.8** (unchanged) |
| Bays every 150 m | 10.83 min | 26.7 |
| Bays every 200 m | 14.44 min | 35.6 |
| Bays every 300 m | 21.67 min | 53.4 |
| No passing places (alternating, floored at 8 min) | height-dependent | 82.2 |

Return traffic does not kill the 20-year case, but converts it into
a construction requirement: **passing places at most ~110 m apart on
every lane (or a dedicated return, or a lane wide enough to pass
anywhere), whose own material and labour cost is not yet in the
300,000 m³ temporary-works allowance (Unknown; next measurement:
cost one bay in m³ and gang-hours).** Whether repeated widenings
would leave an archaeological signature is Hypothesized, not a
result: predicted trace is periodic widening/wear at ≤110 m
spacing; counter-observation would be a continuous narrow lane
surface with no periodic widening where preservation allows. Bay construction is excluded
here, so 19.8 years remains a lower bound under shared-lane
geometry, not a schedule. For scale, the published edge-ramp model
sustains 4–6 min dispatches with discrete-event logistics [3].
Keeping the two scenarios separate (return speed 1.0 m/s in both):

| Dispatch | Loaded 0.30 m/s (repository base) | Loaded 0.15 m/s (Rosell Roig comparative framework [3]) |
|---|---|---|
| 4 min | 55.4 m | 31.3 m |
| 6 min | 83.1 m | 47.0 m |
| 8 min | 110.8 m | 62.6 m |
| 15 min | 207.7 m | 117.4 m |

At Rosell Roig's own dispatch and loaded speed, the bound under
this traffic policy is 31–47 m, which raises the same
return-geometry question for that model.

## Sensitivity and failure cases

- **Phase:** mean return time locks to dispatch phase. Over
  turnaround phase 0–7 min (Δ = 8, bays 100 m) it ranges
  17.2–24.2 min; Δ = 15, bays 200 m: 14.4–27.2 min. Single
  deterministic means are therefore not reported as estimates; the
  bound and starvation verdict are phase-independent;
  returns completed vary by at most one with phase (shift-endpoint
  effect).
- **Jitter:** ±10% per-crew speeds and turnaround, seeds 0–9, half
  height, dispatch lookahead at nominal speed. Dedicated and bays
  50 m at Δ = 8 stay clean (worst departure delay 0.0 min). Bays
  100 m at Δ = 8 is near the bound and degrades: worst delay
  0.3 min, returns drop to 46 of 53, summit queue up to 10.
  Designing at the bound is fragile; margin matters.
- **Bay capacity:** capacity 1 instead of 2 (Δ = 8, 100 m) still
  sustains, 53 returns. Capacity is not load-bearing at this grid.
- **Turnaround:** removing the 5 min summit turnaround lowers the
  pool bound from 8 to 7 crews per lane at Δ = 8 and changes no
  threshold, because the bound is per segment.
- **Loaded speed dominates:** 1/v_up is 77% of the bound's
  denominator. At the T-011 transit time, 14 loads are ascending at
  once at half height instead of 6 (transit-time arithmetic, as in
  `sprint/report.py`).
- **Convoy alternative (Hypothesized, not simulated; predicted
  trace: summit staging area for a full batch; counter-observation:
  no such staging surface):** batching
  loaded crews up, then returning crews down, can beat the
  single-occupancy bound on a no-bay lane — the fleet-scheduling
  result in [1] — at the price of summit staging for a whole batch
  and long latency. It does not beat the bay bound without that
  staging area being costed.

## What would change my mind

- Evidence that a loaded sled and a returning gang could pass on the
  proposed lane width (then return traffic is free and this test is
  moot), or that they could not pass even at a widening (then the
  no-bay 82.2-year bound applies).
- A measured loaded speed materially above 0.30 m/s sustained over
  hundreds of metres, which would relax the bound proportionally;
  or confirmation of the T-011 route length, which would turn the
  0.11 m/s equivalent into a measurement.
- A costed bay design: if ~110 m spacing is cheap in material and
  labour, the 20-year case survives sharing; if not, dedicated
  return lanes must be added to the temporary-works ledger.
- A failed replication: same script, same base commit, different
  threshold or returns. That would falsify the simulated claim
  within its bounds.

## References

[1] Cosulich, Galaverna & Sciutto, "Train passing optimization in a
single-track line: a computer-based approach", Transactions on the
Built Environment 7 (1994), doi:10.2495/CR940372, §2 eq. (2): capacity on a section
between passing stations, with section length L, up/down speeds and
passing waste time q; fleet alternation for maximum capacity, §3.
https://www.witpress.com/Secure/elibrary/papers/CR94/CR94037FU2.pdf

[2] Petersen, "Over-the-Road Transit Time for a Single Track
Railway", Transportation Science 8(1), 65–74 (1974),
doi:10.1287/trsc.8.1.65 — analytic mean running time including
priority systems at meets.

[3] Rosell Roig, "A computational framework for evaluating an
edge-integrated, multi-ramp construction model of the Great Pyramid
of Giza", npj Heritage Science 14, 142 (2026),
doi:10.1038/s40494-026-02405-x — discrete-event logistics, 4–6 min
dispatches, μ ≈ 0.20, 0.15 m/s ramp speed in the comparative
framework. Already cited in this repository's registry (T-006).

## Reproduce and disclosure

```sh
python3 experiments/return-traffic/return_traffic.py
```

AI assistance was used to draft the code, simulation and report
text, and to execute the script and repository checks. Observations, assumptions and predictions are separated per
the research charter; external references are cited with locators,
and nothing here is presented as historical evidence.

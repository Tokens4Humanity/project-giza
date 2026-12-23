# Did the bedrock hill discount the bottleneck, or only the cheap part? (issue #21)

Status: **provisional · needs review · replication pending.**
Conditional simulation only; no historical claim. A passing
simulation is not by itself evidence for historical use. This
experiment couples the traced bedrock profile already in
`bedrock.py` to the repository sprint model in
`sprint/schedule.py` and asks what the hill does to *makespan*,
not just to volume. Preferred public credit: @santleme.
AI assistance was used.

## Question

Issue #21 asks how much of the Great Pyramid never had to be
hauled uphill. Volume share, ideal-lift share and course share
give three different answers (23.46% / 3.88% / 8.53% for a full
12.5 m slice), so the discount has no single percentage: it
depends on which resource bottlenecked the low courses. This
experiment measures that dependence inside the repository's own
sprint model, where flow (dispatch lanes) and labour compete
band by band, and prices the unknowns that decide it.

## Result (conditional, inside the sprint model)

- Trace-linear profile, base case, 8 min dispatch:
  **S = 10.65%** of makespan (19.76 → 17.66 years in model time).
  Profile uncertainty dominates: trace_lo 8.07%, trace_lin
  10.65%, trace_lin+tail 12.32%, trace_hi 14.60% (physical cap rock<=blocks per band), full 12.5 m
  slice 20.22%.
- Adversarial search over declared ranges (datum, dress cost,
  obstruction, infrastructure, mu, grade, quarry scale), exact
  budgets, differential evolution + random: **S ∈ [3.46%,
  15.92%]** (conditional on the trace-linear profile; see envelope below). The low corner is dress = 160 h/block + datum 63 m,
  pushing the bottleneck onto labour. 10.65% is conditional,
  not a robust centre.
- **Locality matters.** Charging hill obstruction/infrastructure
  effects all the way to the apex gives S = −5.08% (obstruct
  0.85) / +17.87% (infra 1.10). Restricting obstruction below
  the traced peak and decaying infrastructure above it gives
  +8.78% / +12.11% for the same knobs, and the adversarial
  minimum stays positive: under local physics the hill does
  not cost time in any searched corner. The negative sign was
  an artefact of non-local bookkeeping.
- **Dressing native rock is a decisive unmeasured variable**,
  worth 3.25 percentage points over 0 → 160 h/block
  (S 10.65% → 7.40%; an earlier ~7 pp figure was wrong).
  Breakeven is dress ≈ 362.6 h/block. A Burgos-scale scenario
  (96 h/block, labelled scenario, not a verified anchor here)
  gives S = 9.33% applied to all rock and ≈ base applied to the
  interface shell only. Dress ≤ 160.05 h/block (= minimum
  per-band work hours) guarantees more rock never raises
  per-band labour. But dress occupying *flow* is bounded by
  geometry: the rock/masonry interface shell is **2.87%** of
  traced rock blocks (perimeters 717/500/312 m, area
  14,403 m²), so interface flow cannot erase the discount.
- Datum is the second driver (59 → 64 m: S 14.45% → 8.11%).
  Measured non-drivers: mu/grade/quarry scale, case × dispatch
  minutes (10.64–10.67%), labour pool, annual hours (cancels),
  temporary works, block mass, lane schedule, band count.

## Second ledger: quarry ↔ pyramid mass balance

The traced hill implies a quarry yield of **0.661–0.826**
(mortar/void 0–10%). A channel-grid extraction model
(1.27 m block, ≥0.30 m channel) yields at most 0.654.
Fairplay's ≥30% channel-waste estimate (yield ≤ 0.70) would
require a hill of ≥462,815 m³, above trace_hi (442,187 m³).
The trace closes only with a priced escape: quarry volume
undercounted by 15.6% (buried southern extension) or 29.1% of
channel waste reused as fill. Two of the 30 stress cycles **failed** here on unrealistic
ranges and are reported as findings: casing volume ×0–×2 moves
implied yield by 0.049 and pyramid volume ±5% by 0.089, both
larger than the 0.01 margin. Geometry closes those ranges:
casing 67,390 m³ implies mean normal thickness t_eff = 0.792 m,
thickness 0.5–1.5 m moves yield by only 0.030, and B/H ±0.5 m
by 0.014. The joint balance interval is yield ∈ [0.575, 0.937]
(centre 0.752), driven by quarry volume and mortar, not by
casing/volume — so the tension is not decisive without
quarry/mortar anchors, and more simulation will not decide it.

## Method

30 stress cycles (`preregistration.json`, sha256 checked in
code before any search; the hash ships in the same commit as the
results and some cycles are identities/monotonicity by
construction, so read this as a stress suite, not as
preregistration theatre): replication, convergence, one
driver at a time, locality, interface shell, mass balance,
adversarial search (DE 20,000 evals on 3 genes; DE + random
4,000 evals/arm/direction on 9 genes, budgets counted exactly),
perturbation of the minimum (median 3.67% — a regime, not a
spike). Harness searches run at nb=100 bands, base/envelope
corners at nb=200 (band cycle: S identical to 0.001 pp). The
adversarial dress_flow gene ranges to 0.05, 1.7× the geometric
shell bound 0.0287 above — declared, not hidden. **28/30 pass; cycles 21 (casing) and 23 (pyramid
volume) fail** their kill bars, as reported above. Hill-only
parameters are never applied to the no-hill baseline.
Full per-cycle facts in `results.json`.


## Corrections after adversarial review

- **Physical cap.** Rock per band is capped at that band's
  blocks, with an assert. Uncapped profile corners put rock >
  pyramid in whole bands (6,620 excess blocks at the envelope
  hi corner); the cap moves the envelope ceiling
  21.72% → 21.57% and trace_hi S 14.67% → 14.60%.
- **Repository equivalence.** The no-hill baseline is asserted
  against `sprint/schedule.py` itself
  (`sch.estimate(policy="phased")` = 19.7638 model years,
  diff < 1e-9), so this is the repository model, not a silent
  reimplementation; if the repo model changes, the script fails.
- **Empirical envelope, not a bound.** Varying the profile
  itself (kappa/f_below/tail) plus datum/dress/obstruction/
  infrastructure/decay over a declared box gives
  S ∈ [4.60%, 21.57%] at dress ≤ 96 h and [3.95%, 21.57%] at
  dress ≤ 160 h (sign grid 8/8 + DE/random at exact budgets;
  declared-box search [4.68%, 21.53%] stays inside). This is
  empirical and conditional on the box and dress ≤ 160.05 h:
  in a wide box monotonicity breaks (232/1,800 checks, mostly
  dress > 160 h) and S goes negative. The [3.46%, 15.92%]
  interval above is conditional on the trace-linear profile.
- **Breakevens (kill criteria).** Obstruction breakeven
  ≈ 0.499 (lanes halved below the peak; S(obstruct 0.5) ≈ 0.05%,
  S(0.3) = −14.08%); dress breakeven ≈ 362.6 h/block
  (350.8 h at obstruct 0.85). Named breakevens replace
  intervals over invented boxes where the box edge is arbitrary.
- **Value of information.** Fixing profile (3 vars) cuts
  envelope width 43.8%, datum 21.4%, and profile+datum jointly
  64.1% (measured jointly; reductions are not summed). The
  decisive measurement is a survey tying contours to pavement
  (profile + datum at once), then a quarry anchor.
- Fixed seeds everywhere (never `hash()`-derived); rerun numbers
  are identical (only `wall_secs`/`lines` metadata in
  `results.json` vary). Equivalence checks for the corrected
  numbers: 9/9 asserted in code.

## Assumptions and unknowns

Trace-linear interpolation between the 65/70/75 contours is an
invented central profile (lo/hi bound it); Raynaud et al. is a
reconstruction, not a measurement. Dress cost, relative datum,
real obstruction/infrastructure coupling, casing volume, quarry
yield and waste reuse are **Unknown**. The sprint model itself
declares it does not fit historical duration, so model years
are a currency, not a chronology. Nothing here proves the real
hill saved any specific time.

## What would change my mind

A survey tying contours to pavement (profile+datum, 64.1% of
envelope width); a quarry/mortar anchor that dissolves or
hardens the mass-balance tension; a measured dressing rate for
native limestone (breakeven 362.6 h/block); or a failed
replication of S = 10.65% / [3.46%, 15.92%] from this script.

## Reproduce

```sh
pip install numpy scipy
python3 experiments/bedrock-makespan/bedrock_makespan.py
```

~40 s local CPU, no GPU. Rewrites `results.json`; asserts the
preregistration hash and exact evaluation budgets.
Code Apache-2.0, prose CC BY 4.0, per
[LICENSING.md](../../LICENSING.md).

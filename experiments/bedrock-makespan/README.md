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
  10.65%, trace_lin+tail 12.32%, trace_hi 14.67%, full 12.5 m
  slice 20.22%.
- Adversarial search over declared ranges (datum, dress cost,
  obstruction, infrastructure, mu, grade, quarry scale), exact
  budgets, differential evolution + random: **S ∈ [3.49%,
  15.92%]**. The low corner is dress = 160 h/block + datum 63 m,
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
- **Dressing native rock is the decisive unmeasured variable**,
  worth ~7 percentage points (dress 0 → 160 h/block moves
  S 10.65% → 7.40%; it does not invert the sign even at
  320 h/block). But dress occupying *flow* is bounded by
  geometry: the rock/masonry interface shell is **2.87%** of
  traced rock blocks (perimeters 717/500/312 m, area
  14,403 m²), so interface flow cannot erase the discount.
- Datum is the second driver (59 → 64 m: S 14.45% → 8.11%).
  Measured non-drivers: mu/grade/quarry scale, case × dispatch
  minutes (10.64–10.67%), labour pool, annual hours (cancels),
  temporary works, block mass, lane schedule, band count.

## Second ledger: quarry ↔ pyramid mass balance

The traced hill implies a quarry yield of **0.660–0.826**
(mortar/void 0–10%). A channel-grid extraction model
(1.27 m block, ≥0.30 m channel) yields at most 0.654.
Fairplay's ≥30% channel-waste estimate (yield ≤ 0.70) would
require a hill of ≥461,110 m³, above trace_hi (442,187 m³).
The trace closes only with a priced escape: quarry volume
undercounted by 15.6% (buried southern extension) or 28.9% of
channel waste reused as fill. Two of the 30 preregistered
stress cycles **failed** here and are reported as findings:
casing volume ×0–×2 moves implied yield by 0.049 and pyramid
volume ±5% moves it by 0.089, both larger than the 0.01
margin — so this tension is fragile, and casing/volume/yield
anchors, not more simulation, are what would decide it.

## Method

30 preregistered cycles (`preregistration.json`, sha256 checked
in code before any search): replication, convergence, one
driver at a time, locality, interface shell, mass balance,
adversarial search (DE 20,000 evals on 3 genes; DE + random
4,000 evals/arm/direction on 9 genes, budgets counted exactly),
perturbation of the minimum (median 3.67% — a regime, not a
spike). **28/30 pass; cycles 21 (casing) and 23 (pyramid
volume) fail** their kill bars, as reported above. Hill-only
parameters are never applied to the no-hill baseline.
Full per-cycle facts in `results.json`.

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

A primary anchor for casing volume, pyramid volume or Khufu
channel yield that dissolves or hardens the mass-balance
tension; a measured dressing rate for native limestone; a
relative datum survey tying contours to pavement; or a failed
replication of S = 10.65% / [3.49%, 15.92%] from this script.

## Reproduce

```sh
pip install numpy scipy
python3 experiments/bedrock-makespan/bedrock_makespan.py
```

~18 s local CPU, no GPU. Rewrites `results.json`; asserts the
preregistration hash and exact evaluation budgets.
Code Apache-2.0, prose CC BY 4.0, per
[LICENSING.md](../../LICENSING.md).

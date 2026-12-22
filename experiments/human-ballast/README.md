# Human ballast vs walking down (issue #18)

**Status: provisional · needs review · replication pending.** An uninvolved
reviewer is requested; the author does not promote this claim. Claim label:
**Provisional simulated result; historical use: Unknown.** In the charter's
terms this is a **negative trial** (by the issue's own criterion — no more
stones per worker-hour than walking returns — the productivity claim falls
in every policy family tested) and a **reproduced result** (the variant-J
force calculation, re-derived exactly before anything is translated;
independent replication pending). It is not a precise source and not
evidence for historical use. Computational test only; no human-riding
experiment is proposed or implied. No conflicts of interest. Preferred
public credit: @santleme.

## EXP record

- Base: repository `main` at `71e533e37a576775c2a2f6202891aa8abb53ff49` (checked 2026-12-22 via gh);
  anchors below. Workstream L (Integrated systems). Experiment v1.
- Inputs: height 73.3 m, run 57.575 m, payload 2,500 kg, two 200 kg cars,
  70 kg riders, nominal mu = 0.20, post = 0.08; uncertainty ranges below.
  Seeds: LHS race seed 99, bootstrap seed 5; deterministic otherwise.
- Units: SI throughout. Checks: force validation asserted first;
  repository tests listed in the PR body.
- Control: walking down, same worker pool charged once.
- Procedure: `python3 experiments/human-ballast/human_ballast.py`
  (standard library only, <1 s; asserts validation first, then rewrites
  `results.csv`).
- Outputs: validation margins, shift comparison, eligibility partition,
  corner-grid screen, paired race.
- Sensitivity: uncertainty ranges below; feasibility in mu/post.
- Omissions: braking/seating safety, car structure and departure access,
  rope wear, fatigue, crossings (issue #12), archaeological signature.
- Negative results: every riding family tested, below.
- Replication status: none yet; independent review requested.

## Question

Could workers returning downhill lift the next stone — and does the system
deliver more stones per worker-hour than walking returns, over a full
shift at 73.3 m, counting empty-car return, loading, braking, access and
rider reset, at 25/50/100% eligibility, each climb charged once (issue
#18)?

## Anchors, with locators

- Variant J assumptions: `twin/variants.js:10`; opposed-carriage function
  `:24`; minRiders/margin `:43`; tests `twin/test-variants.js:15-17`
  (58 stall, 59 move, post = 0.15 stalls at 60).
- Registry T-006 (J) and T-010: opposed faces, 1:1 line, two 200 kg cars,
  70 kg/rider, riders staged above, separate end crews; carriage return,
  braking, access and safety not solved there either.

## Premises, declared

8-hour shift at 73.3 m (beta = 51.85°, slope 93.21 m), payload 2,500 kg,
two 200 kg cars, 70 kg riders, nominal mu = 0.20, post = 0.08,
load 5 / board 4 / unload 3 / alight 3 min, lift speed 0.35 m/s,
empty-car return 0.7× travel, rider reset climb 0.5 m/s charged, riders
initially staged above as in variant J, end crews 2×48, comparison pool
288 workers charged once, standby included without double-counting.
Braking and seating safety untested. Handling times are premises, not
measurements. Complete premise list, including analytic-model constants:
haul crew 48, human power 80 W/person, loaded speed capped at 0.65 m/s,
walk-down 1.0 m/s, lift travel 0.35 m/s, empty-car return 0.7x loaded
travel, rider reset climb 0.5 m/s nominal, end crews 2x48 in both the
discrete shift and the screen, partial-ballast haul speed 0.35 m/s if net force <= 0, else from net
force at 80 W/person capped at 0.65 m/s, inert-counterweight
boarding-equivalent 1 min and reset efficiency 0.7 at 80 W/person,
fractional crews/units in the analytic relaxation, stones counted when
loaded travel completes inside the shift, no fatigue, rope wear,
breakdowns or queueing beyond the coded cycles. Uncertainty ranges
(scenario, never tuned; independent uniform, Latin hypercube): mu
0.17-0.22, post 0.04-0.11, load 3-7, board 2-6, unload 2-4, alight
1.5-4.5 min, climb 0.35-0.65 m/s. Domain violations raise ValueError.

## Results

Validation reproduced exactly: 58 riders −155 N (stall), 59 +300 N,
60 +755 N; post = 0.15 stalls even at 60 (−3,008 N).

| Case (288 workers, 8 h) | Stones | Stones/worker-hour |
|---|---:|---:|
| Walking down | 150 | 0.0651 |
| Riding, 25% eligible (48/192) | 0 | 0.0000 |
| Riding, 50% eligible (96/192) | 31 | 0.0135 |
| Riding, 100% eligible (192/192) | 31 | 0.0135 |

Eligibility is a prior partition of the 192-worker rider pool: ineligible
workers stay charged all shift and never board. At 25% fewer than one
60-rider crew is eligible and the lift never departs — below the one-crew
threshold eligibility is a hard staffing constraint, not a throughput
dial. Above it, the bottleneck is the lift cycle itself (~15.4 min/stone,
one lane), not rider supply. The feasible window is narrow: post = 0.12
needs 63 riders and mu = 0.22 needs 61, both above the 60-rider car.

Policy space beyond pure riding is summarised, not searched, by this
script: a descriptive grid screen and one fixed partial candidate
imported as a constant from a prior local search that is not reproduced
here (no seeds/budget/optimality claim; the claim is limited to the
families and points actually evaluated below).

- **Corner-grid screen (descriptive, not a bound).** Best points of a
  finite, incomplete decision grid at the favorable corner of the
  uncertainty ranges: riders 0.0307, partial ballast 0.0726, inert
  counterweight 0.0332 stones/worker-hour, all below walking evaluated in
  that same favorable scenario, 0.0812. The screen eliminates nothing;
  no family is eliminated by it.
- **Paired race.** One fixed partial-ballast candidate
  (~1.002 units × (48-worker haul crew + ~2.738 assisting riders × 1.0
  rider sets) + ~240 walking workers, 291 total — a continuous relaxation
  with fractional crews, i.e. "walking with helpers") against walking on
  300 fresh uncertainty scenarios: 0.0664 vs 0.0677 stones/worker-hour,
  difference -0.00127, 95% CI [-0.00130, -0.00124]. The 300 scenarios
  use a fresh seed (99) but the same uncertainty distribution as
  screening/selection, and the bootstrap CI (seed 5) is conditional on
  the declared ranges and model, not a confidence interval for the
  real world.

The mechanism moves the stone in the model; it does not beat walking down
per worker-hour in any policy tested. This is a simulated result within
stated premises, not evidence of historical use.

## What would decide it

Real guide/capstan friction (post) and car mu at 51.85°; boarding and safe
braking time for 60 people; whether riders can be return crews without a
reset climb (charged here; without it the lift is a hidden subsidy); car
width/structure for 60 and departure access. Seating/braking safety
remains untested.

## Divergence from the issue comment

This report corrects three values in the earlier issue #18 comment
(issuecomment-7962745240): partial race mean 0.0665 -> 0.0664 (exact
0.06644); candidate description ~1.98 riders x ~1.16 sets -> ~2.738
riders x 1.0 sets (~1.002 units, ~240 walking, 291 total); corner-grid
riders screen 0.0443 -> 0.0307 after charging end_crews=2 in the screen
as in the discrete shift. Direction and verdict unchanged.

Rights: original report text and results.csv by @santleme, CC BY 4.0;
code Apache-2.0 (SPDX header in the script).

AI assistance was used.

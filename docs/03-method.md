# 03 · How to test a theory

The original investigation proposed independent teams for straight ramps, wrapping routes, internal access, levers, counterweights, water-assisted transport, hybrids and unconstrained first-principles design. These are **proposed roles**, not reports of completed agent trials. Waterborne delivery does not establish hydraulic lifting.

## A fair comparison

1. Freeze a shared evidence set and uncertain parameter ranges. Collect initial proposals before revealing rivals’ designs.
2. Require a construction sequence, quantities, route dimensions, workforce, maintenance, failure modes, teardown and predicted traces. A counterweight design must explain how the descending load got up there.
3. Check energy, stable support, materials and clearance before scoring speed. Have a different reviewer try to reproduce and falsify each result.
4. Run queues and spatial conflicts, then detailed mechanics where a conclusion depends on them. Vary uncertain inputs and report when the ranking changes. Do not turn a weighted score into a probability of historical truth.
5. Withhold some observations for prediction. A missing trace matters only if it should survive and be detectable after erosion, quarry reuse and later rebuilding.

## The interactive journey

A quarry producing 510 blocks per day and a route moving 380 creates a backlog of 130 per day. A spare buffer of 1,560 blocks buys twelve days. The player can reassign labor, widen the route or add storage. Only the first two could change steady throughput. **This is an invented stress test, not an event in Khufu’s reign.**

**Architecture decision.** Let people or agents propose decisions. Let reproducible code move materials and count resources. Store results for replay. Call models at decision points rather than every simulated day. The public prototype implements the first geometry calculation, not this full tournament.

## Why use competing investigators at all?

Suppose a team spends a week designing an internal route. It now knows exactly why each choice was made. That makes it an excellent source of revisions and a poor sole judge of its own success. We separate invention, execution and review so a compelling story cannot quietly substitute for a feasible schedule.

```mermaid
flowchart TD
 H[Human idea inbox] --> R[Candidate register]
 A[Independent proposals] --> R
 L[Historical proposals] --> R
 R --> P[Physics and geometry checks]
 P --> Q[Queues and resource accounting]
 Q --> X[Adversarial review]
 X -->|Objection| R
 X -->|Survives| T[Withheld evidence test]
```

### What goes into one submission?

A public visitor should be able to write a single question. The technical submission comes later. It specifies inputs, material and workforce limits, load paths, duration, maintenance, contingency plans, a test that could fail and the predicted physical traces. A new idea can yield several hypotheses. Two hypotheses can share one experiment. A question about an inscription may need no simulation at all.

### The first proposed scorecard

| Criterion | Provisional weight |
|---|---:|
| Archaeological compatibility | 25% |
| Mechanics | 20% |
| Throughput | 15% |
| Materials, workforce and resilience | 10% each |
| Simplicity and testable predictions | 5% each |

A missing load path is a failure, not a 20-point penalty that can be made up with attractive drawings. For the surviving proposals, vary the weights. If a tiny change switches the winner, publish the trade-off rather than proclaiming a discovery.

### Three ways to use the same simulation

A player makes construction decisions under time pressure. A researcher freezes time and changes one input. A tournament spectator compares independent decisions under identical disruptions. All three should read the same underlying event log. These are design goals, not a claim that all three interfaces have been built.

---

[Notebook](README.md) · [Previous: A changing construction site](02-height.md) · [Next: The first lift calculation · EXP-001](04-lift.md)

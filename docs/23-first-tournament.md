# 23 · Eight teams, one stone

[Notebook](README.md) · [Scenario](../competition/KCB-001.json) · [Assignments](../competition/teams.json) · [Run record](../competition/receipts.json) · [Reproduce the results](running.md)

At first, we built a lab for each question. Could an ox help? Could native rock replace part of the core? Why is one shaft joint vertical? The experiments became more detailed, but none forced rival builders to deliver the **same stone to the same height**. This chapter changes the unit of comparison from a clever mechanism to a delivery with a beginning, an end, and a resource bill.

![Eight team briefs and the opening challenge](figures/arenaFull.jpg)

## A fair start, not a level playing field for every technology

**T-001.** A stone and carrier together weigh 2,500 kg. Move them 500 m on level prepared ground, at constant speed. Everyone gets the same reference surface. At μ = 0.20 the force is `2,500 × 9.81 × 0.20 = 4,905 N`. At an assumed sustained 200 N per puller, that rounds up to **25 puller-equivalents**. The work is **2.4525 MJ**. It is the same number for every team, deliberately. This is a control, not a contest. A real delivery also needs starting force, staging, stopping, return and a working surface. We have not timed those operations.

**T-002.** Now gain exactly 10 m, ending on a working platform. The horizontal location is free. Allow no more than 250 m horizontal path after T-001, no slide steeper than a 20% grade, and no more than 60 simultaneous pullers. Other workers must be declared but are not capped. These limits are benchmark choices, not pharaonic regulations. A 20% grade means 1 m up per 5 m forward, not 20 degrees.

```text
                    Goal: stable platform at +10 m
                   ┌───────────────────────────────
                 ╱ │     Another possible path: ↑
               ╱   │                            ↑
             ╱     │                            ↑
   Start ●──────────────────────────────────────┘
         └───── no more than 250 m forward ─────┘
```

A long incline spends energy on friction. A short lift needs enough force to support the entire weight. The score uses unrolled distance along the route. It cannot see whether a corner fits. For B this is a major omission, not a rounding error. For E and F the engine gives no performance credit for a counterload or water application. Both must be assessed in separate tests. The benchmark is also biased toward dry sliding by its choice of primitives; an unmodeled idea is **untested**, not defeated.

## Who competed?

| Workstream | First question | Where to inspect both versions |
|---|---|---|
| A · Traditionalists | Does a long road save enough simultaneous effort to justify building it? | [A](../teams/A/STATUS.md) |
| B · Spiralists | Where does the rope team go at a turn? | [B](../teams/B/STATUS.md) |
| C · Internalists | How does the last crew close the opening it needs to exit? | [C](../teams/C/STATUS.md) |
| D · Mechanists | What supports the load while a lever resets? | [D](../teams/D/STATUS.md) |
| E · Counterweights | Who returns the descending mass to the top? | [E](../teams/E/STATUS.md) |
| F · Hydraulists | How much water reaches the surface per delivery? | [F](../teams/F/STATUS.md) |
| G · Hybridists | What does changing systems cost? | [G](../teams/G/STATUS.md) |
| H · First Principles | What design emerges without a named method? | [H](../teams/H/STATUS.md) |

We used separate, tool-free OpenRouter requests to GPT-5.4 and Claude Sonnet 4.6. Each team retained a charter, versioned proposals, model reviews, computed cases and a decision record. These are eight roles on two families, not eight human institutions. A and C exceeded the response length on the first attempt; those incomplete attempts were archived locally and not scored. Later requests included a shorter formatting reminder. No model had to decide whether its own numbers were right.

Team H submitted first. [Its exact first brief](../competition/H-brief.txt) contained the engineering conditions and an output schema, but not the other charters, human ideas, notebook, or competing outputs. The schema itself described slide and lift equations, so this was not an unconstrained invention test. No claim of training-data independence is possible. H proposed parallel capstans, then dropped them after review. Returning to a familiar ramp under this prompt does not prove that the Egyptians used one.

Only after all eight full drafts were saved did the other model family receive each submission for review. Team labels were omitted, not the engineering details. A reviewer can infer a strategy from those details. For V002 each team saw its own earlier submission, the challenge, the common rules, and a correction brief. V002 is a revision, not an independent replication. The [reviewer instructions](../competition/reviewer.txt) and [targeted challenges](../competition/challenges.json) are preserved.

## How the screen works

For a slide of horizontal run x and vertical rise z, length `L = √(x²+z²)` and required steady force `F = mg(μx+z)/L`. A pure lift has no horizontal travel and `F = mg`. With a proposed multiplier M and efficiency η, input force is `F/(Mη)`, input travel is `ML`, and worker input work is `FL/η`. These are idealized equivalent quantities. They exclude starts, support swaps, crew rotation and construction of the infrastructure. The largest stage determines the force-equivalent crew; work is summed. A second calculation using the angle and force components checks the first. It does not validate the mechanism.

Every proposal is run with and without the submitted multipliers and efficiency factors, at μ = 0.10, 0.20 and 0.30. That gives **96 ascent cases** across the 16 submissions. Initial D and F contained invalid combinations of travel and lift. F also ended at 10.5 m. Their work figures are excluded from the comparison, not silently repaired. The initial C proposal substituted an exterior ramp; E rejected its own mechanism. A numerical result for these routes does not answer the assigned question.

## Second submissions at reference resistance

| Team | Horizontal path | Peak as submitted¹ | Direct control | Input work¹ | Key unresolved issue |
|---|---:|---:|---:|---:|---|
| A | 220 m | 31 | 31 | 1.324 MJ | Width, earthworks and site fit |
| B | 150 m | 37 | 37 | 0.981 MJ | Sledge turn and rope clearance |
| C | 63 m | 47 | 47 | 0.554 MJ | Headroom, access and closing inventory |
| D | 52 m | 52 | 123 | 0.631 MJ | 4:1 lever, load catches and resets |
| E | 70 m | 45 | 45 | 0.589 MJ | Dry control only; return stroke unresolved |
| F | 60 m | 45 | 45 | 0.540 MJ | Dry control only; wet surface not scored |
| G | 185 m | 41 | 123 | 1.185 MJ | Claimed multiplier contradicts geometry |
| H | 100 m | 53 | 40 | 0.948 MJ | Loss factor without supporting data |

¹ Recomputed from submitted stage fields, not numbers copied from the narratives. Excludes T-001. Input work is **not** total project energy. A direct control removes all multiplier and efficiency factors; a direct vertical lift is a diagnostic reference, not a build recommendation.

![The comparison screen: revised stages at reference resistance](figures/comparison.jpg)

### Where the arguments break

**G: an error we can actually fix on paper.** A 4 m lever with the load 1 m from the fulcrum leaves 3 m on the effort side. Its ideal arm ratio is 3:1, not 4:1. At 75% efficiency it requires `24,525/(3 × 0.75) = 10,900 N`, or **55** whole pullers. That fits the benchmark cap but exceeds the proposed 41. It also says nothing about whether 55 pullers can work a single lever. Changing the ratio changes the displacement accounting too.

**E: the counterweight might not descend.** On a parallel 10-in-60 sliding track the gravity component can overcome its own drag only if `μ < 10/60 ≈ 0.167`. At the reference 0.20 it will not slide down on its own in this model. A separate low-friction track changes the premise and needs its own evidence. Returning 1,500 kg through 10 m also costs at least 147,150 J before losses.

**F: a measured dose is not free.** A 3 m lane extending over 560 m has area 1,680 m². Two applications at 1.2 L/m² need 4,032 L before losses, not the 2,200 L in the revision. The reviewer also confused slope notation. Check the 60 m run and 10 m rise: 16.67%, about 9.46°. The error is why both submissions and reviews remain visible as unverified records.

**A versus C: there is no single best number.** A uses 31 people’s worth of force but 1.324 MJ. C uses 47 people’s worth of force but only 0.554 MJ for the specified ascent path. A’s ramp material calculation incorrectly applies toe width to the whole length. C’s shaft infill estimate needs a volume reconciliation. A decision that uses only one column would reward whichever omission matters most.

## Decision and next gate

The second reviews returned seven requests to revise and one rejection of a specific configuration (A). No family was eliminated. Nobody has delivered a complete, credible pyramid construction schedule. To advance to T-003, draw the pulling lanes and recovery paths, constrain crew footprints and rope lengths, record the first point of obstruction, and include start/stop and reset cycles. Before accepting an archaeological falsifier, ask whether the proposed trace could survive and be detected. A missing trace alone does not prove absence.

The program must eventually replay a load’s full journey. This first benchmark supplies ordered stages, segment distances, required forces and work. It does not yet contain elapsed dates, collision-free geometry or a continuous handoff to the chamber. The same discipline should apply when a later stage produces an attractive animation.

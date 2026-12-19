# 22 · Could a change of joint make a stone easier to install?

[Notebook](README.md) · [Previous: reading the CAD section](21-shaft-blocks.md) · [How to run](running.md)

A finished passage does not show which end was open when a stone arrived. The shaft lab asks a narrower question: **could a grooved cover reach its final seat if the next uphill stone was already there?** The answer depends on the path, not just the final fit.

![Four separated components: lower wedge, bedding, grooved cover and upper wedge](figures/shaft-assembly.jpg)

## 1. Four profiles, unequal coverage

We returned to the archived [Upuaut side drawing](https://web.archive.org/web/20090703074512id_/http://www.cheops.org/startpage/cyberdrawings/cheopsshafts.dwf). We used the channel-floor intersections of transverse marks on the cover side, not the estimated joints in the underlying floor. We selected runs with legible block numbering and continuous reference lines. This excludes interrupted, damaged and ambiguous stretches. On the Queen’s north channel especially, only a short portion is represented. This is not an inventory of every shaft stone.

| Sample | Drawing numbers | Spans | Multiple NE bands at every shift |
|---|---:|---:|---:|
| King north (KN) | 6–23 | 18 | 18 |
| King south (KS) | 6–22 | 17 | 17 |
| Queen north (QN) | 7–9 | 3 | 3 |
| Queen south (QS) | 5–28 | 24 | 22 |

All 62 cross at least one provisional NE level at the nominal drawing registration. Of these, 60 still do so at **all 201 tested offsets**, from −100 to +100 cm in 1 cm steps. QS 7 and 8 can fall inside a single band under some registrations. The sample is neither unbiased nor independent. A side projection may shorten a segment that turns in plan. A corner level is not a surveyed interior joint. Rigid translation cannot model local irregularities. Do not turn these counts into a historical probability.

## 2. The joint that changes the problem

For each sampled cover, compare its segment direction with the drawn mark at its uphill end. One mark stands out in our selection: KS 15 → 16. It departs about 45° from the usual perpendicular. The [field report](https://web.archive.org/web/20100825034819/http://www.cheops.org/startpage/thefindings/theuppersouthshaft/uppersouth.htm) describes this joint as vertical. The identification is not a new discovery. Short graphic strokes make fine angular estimates unreliable; here the contrast is large.

The investigator suggests a structural explanation. An alternative worth testing is **installation clearance**. Suppose an already placed neighbor occupies the uphill end and the delivery mechanism can only lower the cover vertically. A square end, perpendicular to the bed, and a plumb end have different swept volumes.

```text
                     ↑ vertical withdrawal
                     │
normal to bed    ↖   │   ↗ uphill axis
                  ╲  │  ╱
                   ╲ │ ╱
                    ╲│╱ θ
─────────────────────┴────────────────── horizontal
```

Reverse the motion to see the obstruction. Raising the cover through a normal height `d` requires vertical travel `d / cos θ`. It also shifts the cover uphill by `d tan θ` in bed coordinates. For a full-height parallel end obstruction, this is the minimum along-bed gap for the square-end case. A vertical face slides parallel to a vertical neighbor; it adds no such horizontal incursion. This says nothing about practical handling tolerances.

| KS 15 test | End plane | Outcome at 5 cm gap |
|---|---|---|
| Straight down | Perpendicular to bed | Blocked: nominal 52 cm needed |
| Straight down | Vertical | Clears this one obstacle in the ideal model |
| Normal to bedding | Perpendicular to bed | Clears this one obstacle; needs access from above and downhill |
| Straight down | Perpendicular, no uphill neighbor | No uphill obstruction by definition |

We hold the lower span constant, not the stone volume. The plumb variant extends the top by `d tan θ` and changes both the cover volume and upper wedge. The display recomputes these quantities. No tool clearance, rope stretch, roughness, bedding mortar, neighboring courses or rotation during insertion is solved. The animation applies an analytic stop to one motion; it is not a general rigid-body collision solver. Final-state scrubbing is allowed even when the simulated path fails.

**What would weaken the hypothesis?** If the next uphill stone was never present at installation, the plumb cut buys nothing in this test. If the crew could approach normally to the bed, both faces might work. Investigate construction marks, bedding continuity and possible room for temporary restraint before preferring a sequence. Other uses of vertical joints and their mechanical effects remain viable alternatives.

## 3. What holds a cover in place?

The default scenario uses a 0.85 m width, 0.32 m floor, 0.52 m cover depth and 2.30 t/m³ density. These are engineering assumptions. The 205 × 215 mm opening uses the [reported average for the upper pair](https://web.archive.org/web/20100221010849/http://www.cheops.org/startpage/thefindings/thefindings.htm) as a common example. Individual sections vary. The modeled floor follows the same span as the cover to simplify the demonstration; the evidence does not establish coincident floor joints. The wedges are proposed shapes, not measured exterior surfaces.

For the isolated cover, `R = max(0, W sin θ − μ W cos θ)` is the downslope force still needing restraint. At μ = 0.50 every tested projected inclination needs additional restraint under these assumptions. For KN 23 the assumed cover mass is about 4.01 t and the residual is about 4.62 kN. A lower stop, adjacent masonry, handling equipment or construction sequence could change this. It is **not** a prediction of failure in the completed pyramid.

## 4. A distance check, not a hidden-room claim

The [lower southern report](https://web.archive.org/web/20100701025017/http://www.cheops.org/startpage/thefindings/thelowersouthshaft/lowersouth.htm) describes severe floor damage near the beginning of block 26. Compare two reference marks in the side drawing, KS 15/16 (11718, 12056) and QS 25/26 (10610, 11029), using 230.3 m per 28,414 graphic units. They differ by about 8.98 m horizontally and 8.32 m vertically. The straight-line distance in projection is about 12.24 m. The marks are **not vertically aligned**. These are proxies for the features, not precise damage coordinates. This does not establish a causal load path, the full 3D distance or the presence of a void.

## 5. Checks and next experiment

The local run checked 248 individual component meshes for closure and nominal volume, 12,462 registration cases, 7,502 friction cases and the dependency order of 248 preview events. The four ordered parts are an explicit choice: of 24 permutations, one satisfies the imposed chain without temporary support. That is not a discovery of ancient chronology. The next useful test is a multi-module fixture with offset floor seams, real course obstructions and reversible placement paths.

[Station observations](../twin/shaft-stations.json) · [Assembly data](../twin/module-results.json) · [Numerical check](../twin/module-test.js) · [End-face model](../twin/seat.js)

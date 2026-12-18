# 12 · What is behind the casing?

A photograph of two casing stones meeting along a hairline joint is an extraordinary record of workmanship. It is a poor random sample of the pyramid. The builders had a reason to spend time on that particular joint: it helped define the final surface. Did they spend the same time on the hidden face of an ordinary block? And how do we know there was a block there at all, rather than an uncut piece of the plateau?

These questions lead to two different versions of a **wrapper hypothesis**:

1. **A thin layer of fine work over much rougher construction.** Here the saving is labor: fewer surfaces must be finished to the finest tolerance.
2. **A constructed shell around a large, continuous natural hill.** Here the saving is material movement: rock that stays in place need never be hauled to the site.

The first has direct support. The second has a real but unconstrained component at the base. Extending that observation to most of the volume requires an entirely different scale of evidence.

![Conceptual cross-section distinguishing casing, masonry, and uncertain lower bedrock](figures/inside.svg)

*The drawing identifies kinds of evidence, not a measured rock boundary. The chamber marks are schematic. The band of possible bedrock is not a volume estimate.*

## A short tour of surfaces we can actually inspect

### Start at the foot of the north face

In [Chapter VI, §26](https://www.ronaldbirdsall.com/gizeh/petrie/c6.html), Flinders Petrie reports an average joint thickness of 0.020 inch, about **0.51 mm**, for the particular casing joints he measured there. The joint is the space between stones, not a claim that every dimension of the stones was accurate to half a millimeter. It is especially not a measurement of every buried block.

Move away from the surviving casing. Most of the original smooth exterior has disappeared. Much of the stepped stone now visible is masonry behind it. Petrie discusses how he estimated the mean planes of this rough masonry in §§20–23. This presents an instructive combination: individual surfaces can be uneven while thousands of edges collectively follow a well-controlled plane.

### Go inward, under the Queen’s Chamber

[Chapter VII, §42, pp. 67–68](https://www.ronaldbirdsall.com/gizeh/petrie/c7.html) describes the general floor as “hopelessly irregular, consisting plainly of rough core masonry.” Around the chamber he notes a footing of fine stone. Different grades of work thus meet within the same room. The floor as observed should not be confused with an intended finished walking surface. Petrie also proposed a construction sequence to explain marks on it. We can use his observation without accepting every step of that interpretation.

### Look above the King’s Chamber

The spaces above the King’s Chamber expose parts of the structure never intended as decorated rooms. In §63 Petrie distinguishes the sloping roof slabs of the fifth, uppermost space from its end walls, which he identifies as rough core masonry. Here we have a direct observation of built fabric **well inside and high above the foundation**. That matters more to the wrapper question than an exterior photograph.

### Follow the descending passage in the other direction

In §35 Petrie records the transition from the built passage to rock. In §37 he describes subterranean spaces cut into rock. The latter show excavation below the base; they must not automatically be counted as evidence for rock *above* the base. A reconstruction needs the elevation of the actual contact, not just the fact that someone encountered limestone.

| Observation | What it constrains | What remains unknown |
|---|---|---|
| Tight north casing joints | Selected finish quality | Typical buried joint thickness |
| Fine stone beside rough masonry | Differentiated workmanship | Proportions of each grade |
| Rough upper end walls | Masonry exists at an interior location | How far the masonry extends in every direction |
| Built-to-rock transition | Local geological contact | Full relief of the buried surface |

## How big would a hill have to be to account for most of the mass?

First test **volume**. Use the same ideal pyramid as [Chapter 4](04-lift.md). In the most generous case imaginable, fill every cubic meter below a horizontal cut with intact rock. The fraction below height z is `1 − (1 − z/H)³`. Solving backward for a proposed fraction f gives:

`minimum height = 146.6 × [1 − (1 − f)^(1/3)]`.

| Proposed share of volume | Absolute minimum height above base |
|---:|---:|
| 25% | 13.4 m |
| 50% | 30.2 m |
| 75% | 54.2 m |
| 90% | 78.6 m |

These are **necessary heights, not estimates of actual height**. A column of rock 31 m tall would not suffice for half the pyramid. It would have to extend almost across the lower structure. Leave space for masonry on the flanks and the hill must reach higher still. By comparison, even filling the entire lower 20 m gives just **35.6%** of gross volume. The 20 m proposal discussed in [Chapter 11](11-bedrock.md) is not an observed upper limit.

Volume and mass shares coincide only for equal bulk densities. If rock density is R and the bulk density of the remaining material is M, the rock mass fraction is `Rf / [Rf + M(1−f)]`. Joints and voids affect M. We must not quietly substitute a percentage of stone mass for a percentage of geometric volume.

## What has actually been scanned?

| Study | Finding | Scope |
|---|---|---|
| [Morishima et al., *Nature* (2017)](https://doi.org/10.1038/nature24647) | A low-density region above the Grand Gallery, at least 30 m long, detected with three muon detector technologies | Detects a large contrast; it does not establish the feature’s purpose or resolve every masonry joint. |
| [Procureur et al., *Nature Communications* (2023)](https://doi.org/10.1038/s41467-023-36351-0) | North Face Corridor, about 9 m long and roughly 2 × 2 m in cross-section | A different feature behind the north chevrons, not a second measurement of the Big Void. |
| [*Scientific Reports* (2025)](https://doi.org/10.1038/s41598-025-91115-8) | Combined ground-penetrating radar, ultrasound and electrical resistivity results for three profiles over the chevrons | Local confirmation, not a combined scan of the entire pyramid. |

### Why a void is easier to see than a quarry joint

Muons reaching a detector from a given direction have passed through a column of material. A useful simplification of the relevant quantity is **opacity**, the integral of density along that path. Real reconstructions also account for the incoming energy and direction distribution and detector acceptance.

```text
Illustrative 100 m paths; assumed limestone density 2.3 t/m³

A   [ continuous limestone ............................ ]  230 t/m²
B   [ limestone blocks, equivalent to 1 m total air gap ]  227.7 t/m²
C   [ limestone ............ 10 m void ................ ]  207 t/m²
```

B and C are deliberately artificial contrasts, not measured joint or cavity fractions. Replacing the gaps with mortar reduces the contrast further. A measurement that sees C need not distinguish A from B. If continuous and assembled stone have identical integrated density along a ray, that ray alone cannot assign a construction history. Multiple angles help locate contrasts; they do not turn density into a unique label for rock origin.

## What observation would change the decision?

Trace contacts at known elevations. Look for bedding or fossil bands **continuing in place** through adjacent exposures, versus dressed faces, mortar seams, discontinuous bedding and tool marks. A fissure is not automatically a masonry joint, and stones cut from one quarry bed can look very similar. Use accessible, documented exposures to calibrate any proposed remote method before extrapolating.

**Model decision:** preserve separate categories for native rock, ordinary built core, backing and casing, specialized internal masonry, joints and voids. Do not assume the entire core has casing tolerances. Do not replace unmapped regions with solid bedrock by default. The question that most immediately changes the labor model is how much stone needed fine dressing, even if the delivered volume stays exactly the same.

[Notebook](README.md) · [Previous: The missing mountain](11-bedrock.md) · [Sources](sources.md)

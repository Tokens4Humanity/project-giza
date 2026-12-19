# 14 · Before we lift a beam, weigh the evidence

[Notebook](README.md) · [Previous: The hill that disappears](13-synthetic.md) · [Reproduce the checks](../campaign_checks.py)

What would change our engineering problem more: a faster way to haul a 60-tonne beam, or finding out that we have assigned the wrong weight to that beam? Campaign 001 starts by checking the inputs. Three investigations used selected passages from two publications. A different model family reviewed each draft against the same excerpts. These are independent readings of shared sources, **not six independent surveys**. The review below uses the original tables and local calculations rather than votes.

## 1. The missing mountain: how much space is left for construction?

[Raynaud et al. (2008), printed pp. 18–20](https://hal.science/hal-00319586/document) describe localized natural exposures on three sides. The west face has no visible outcrops in their account. That does not prove a rock-free west side. The authors use an earlier 12.5 m profile to estimate a minimum volume of about 600,000 m³ and separately discuss a taller hypothetical formation. We want to know what the former combination would require **without relying on a hand trace of the contour map**.

A rectangular box 230.3 m square and 12.5 m high holds 662,976 m³. The first model reported 662,816; its reviewer proposed 650,476. Neither is the product of the stated dimensions. More importantly, **the box includes air outside the pyramid**. Slice the pyramid at height z and its available width is `B × (1 − z/H)`, not B. Filling the whole tapered envelope up to 12.5 m gives 608,053 m³. That leaves only 8,053 m³ for everything other than retained rock under this interpretation.

### The one-meter test

Imagine leaving an uninterrupted strip of width d for masonry at all four edges, measured horizontally inward on each slice. Give every remaining cubic meter to the hill. This is deliberately generous: no passages, no voids, no irregularities. The inner square has side `B × (1 − z/H) − 2d`.

```text
One horizontal slice, not to scale
┌──────────────────────────┐  Outside of pyramid at this height
│ ┌──────────────────────┐ │
│ │                      │ │
│ │   Maximum rock area  │ │
│ │                      │ │
│ └──────────────────────┘ │
└──────────────────────────┘
 ↑ horizontal edge allowance d on each side
```

| Required uninterrupted strip | Maximum rock below 12.5 m |
|---|---:|
| None | 608,053 m³ |
| Approximately 0.733 m | 600,000 m³ |
| 1.000 m | 597,079 m³ |

**0.733 m is a threshold in this idealization, not a measured casing thickness.** A one-meter strip would miss the nominal target by only about 0.5%, easily relevant to rounding. The test is conditional on the same base plane, a 12.5 m hard ceiling, and a continuous strip. Localized exposures warn against simply assuming such a strip. It does not refute the paper. The useful next datum is the actual extent of masonry around each low course, not another assumed percentage.

## 2. Three different locations were being treated as one

[Petrie, Chapter VII, §§35, 37 and 64](https://www.ronaldbirdsall.com/gizeh/petrie/c7.html) distinguishes the beginning of the entrance passage, its change from built passage to rock, and the lower end of the descending route. A negative sign mistakenly attached to the first elevation drastically shortens the apparent descent.

| Survey anchor, relative to pavement | Inches | Meters |
|---|---:|---:|
| Original entrance | +668.2 | +16.97 |
| Lower end of entrance passage | −1,181 | −30.00 |
| Queen’s Chamber NE corner | +834.4 | +21.19 |
| King’s Chamber floor | +1,692.8 | +43.00 |
| King’s Chamber roof reference | +1,921.6 to +1,923.7 | +48.81 to +48.86 |

The vertical difference from entrance to lower end is **46.97 m**. Neither endpoint locates the first rock contact. In §35 the beginning of rock on the east side of the roof is at station 1,350.7 inches, **34.31 m along the passage**, not 34.31 m vertically. Different surfaces need not change material at the same station. Before using this to constrain a hill, recover the roof offset, passage inclination, station origin and uncertainty. Do not impose one contact across the entire structure.

A second error is subtler: §42 describes the irregular floor in the **Queen’s** Chamber. It is not a description of the King’s Chamber floor. A region of rough masonry, a room corner and a geological contact are three different observation types.

## 3. Nine beams, eighteen end measurements, no unique weight

Petrie’s §53 table runs from east to west. Reading the original columns matters: the cumulative totals are not additional stone widths. The outside pieces extend into supports, indicated by `+ x`. Below are the **numeric parts** in inches. IDs are our east-to-west indexing, not ancient identifiers.

| Beam | N side | S side | Mean exposed breadth (m), interior pieces only |
|---:|---:|---:|---:|
| 1 | 22.4 + x | 17.8 + x | — |
| 2 | 45.5 | 45.8 | 1.160 |
| 3 | 52.5 | 53.0 | 1.340 |
| 4 | 49.1 | 51.0 | 1.271 |
| 5 | 53.9 | 55.4 | 1.388 |
| 6 | 44.8 | 45.8 | 1.151 |
| 7 | 58.1 | 59.3 | 1.491 |
| 8 | 62.7 | 60.8 | 1.568 |
| 9 | 23.3 + x | 23.4 + x | — |

Adding the numeric parts yields **412.3 inches (10.472 m)** on each side. That is the east–west row of beams, **not** the length of a single beam. Each spans the shorter north–south opening of about 5.23 m, plus bearings. §62 describes granite beams dressed underneath but irregular above. The underside visible from a room cannot by itself give the volume of the stone.

### Reverse the calculation

At an illustrative granite density of 2.70 t/m³, a 60 t block requires 22.22 m³. Suppose beam 8 averaged 1.56845 m wide throughout. How thick would an equivalent rectangular block have to be?

| Assumed full length, including bearing | Required mean thickness |
|---:|---:|
| 7 m | 2.02 m |
| 8 m | 1.77 m |
| 9 m | 1.57 m |

None of those lengths is claimed as a survey result. They make the missing information concrete. To validate an individual mass we need full length, representative cross-sections including the uneven upper surface, and material density. **Keep 60 t as a stress case.** Do not assign it to the nine ceiling beams collectively or individually from this table.

### A clue for the construction sequence

Petrie favored a start at the west end, citing skew and the distribution of wide stones. He also records a different interpretation by Vyse concerning the spaces above. These descriptions may not concern precisely the same operation. For the beam-placement challenge, test both directions. Which sequence permits a crew to deliver the last element, seat both ends, remove temporary supports and still reach an exit? A contact or tool mark that only one sequence predicts would be more informative than the fastest ideal pull.

## Reproduction and limits

Run `python3 campaign_checks.py` at the repository root. The calculation integrates the square slice widths by a three-point rule exact for quadratics, solves the clearance threshold by bisection, checks both width sums and varies beam length. The model teams did not have a fresh field survey or access to concealed surfaces. These checks verify arithmetic and transcription, not the true hidden rock volume or construction method.

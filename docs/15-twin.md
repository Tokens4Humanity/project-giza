# 15 · One monument, two clocks

[Research notebook](README.md) · [Previous: Survey audit](14-survey-audit.md) · [Next: Nine beams](16-beams.md)

The eventual goal is a time-lapse that can be challenged. Freeze the film at the moment a granite beam arrives. Where did it come from? What supports it? Can the next crew get back down? Could tomorrow’s stones close a route that is still needed? A convincing film without answers to those questions would be an illustration, not a test.

The first integrated twin establishes an address for each feature and an order for the preview. It does **not** establish the historical schedule.

![The twin with a transparent envelope, interior volumes, native rock scenario and survey inspector](figures/twin.jpg)

## Where is a point?

One origin sits at the center of the ideal pavement square. The stored order is **south, east, height** in meters, not latitude and longitude. In the renderer those map to X = south, Y = height, Z = minus east. The markers in the feature inspector are display anchors; a room’s center is not its surveyed corner. Read the source note before treating any one coordinate as a measurement.

| Layer | Basis | What we added |
|---|---|---|
| Envelope | [Petrie VI](https://www.ronaldbirdsall.com/gizeh/petrie/c6.html) | Ideal 230.3 m square, height 146.6 m. Not the irregular surviving surface. |
| Courses | [Plate VIII](https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate8.html), NE column | 203 provisionally transcribed heights. We extend each corner height around the entire cross-section. This does not locate joints between individual blocks. |
| Chambers and passages | [Petrie VII, §§35–64](https://www.ronaldbirdsall.com/gizeh/petrie/c7.html) | Simplified volumes and centerlines. Channel bends, shaft endpoints, Grotto, stacked roof spaces, entrance connections and pit geometry are not fully surveyed here. A displayed tunnel is not a guarantee of open access. |
| Geophysical observations | [2017](https://doi.org/10.1038/nature24647) and [2023](https://doi.org/10.1038/s41467-023-36351-0) studies | The Big Void marker indicates a region above the gallery, not a measured ellipsoid. North Face Corridor dimensions follow the cuboid fit; its local chevron reference is positioned approximately. |
| Geology | [Raynaud et al., pp. 18–20](https://hal.science/hal-00319586/document) | A movable square frustum, not the real hidden surface. The model flags disagreements with a few screening points below. |
| Plateau | [AERA’s plan](https://aeraweb.org/wp-content/uploads/2009/10/GKQ5.jpg) and [quarry account](https://aeraweb.org/great-pyramid-quarry/) | In a 720 pixel copy, Khufu is centered near (532, 357). For pixel (u,v), use S ≈ (532−u) × 2.95 and E ≈ (v−357) × 2.95 m. Neighbor locations are approximate. The ground is stylized, the quarry a search marker and the later pyramids orientation aids. Do not derive transport gradients from this surface. |
| Water | [Regional environmental evidence](https://doi.org/10.1073/pnas.2202530119) | An eastward cue only. We have not mapped an ancient berth, channel or navigable depth. |

### How much trust should we put in a course line?

The NE series is a first reading of a historical plate, not a verified digital edition. The first level is 58.6 inches. Level 201 is 5,407.9 inches, matching the NE figure Petrie quotes in his discussion of the top. The last two levels reach 5,430.4 and 5,451.8 inches. The remaining rise to the ideal apex is approximately 8.12 m. We represent it with one explicit **reconstructed cap** event, not a claim of one gigantic final course. [A second transcription](../experiments/course-levels/README.md) compares both corners and marks the ambiguous readings. It differs from the model in nine levels, by up to 5 cm. The model still uses the first reading until someone reviews the difference. [See every course drawn to its thickness](../web/courses.html).

## CAM-002 · What happens if we insist that the hill match all our markers?

An apparently striking result emerged. Only **one** trial in the initial grid both fit the ideal pyramid and matched all six binary probes. Before interpreting the result as a discovery, look at how we built the question.

- Height 5–40 m in 0.5 m steps; foot width 60–100% of the ideal base in increments of 2 percentage points; summit width 20–90% of the foot in 5-point steps. East and south offsets each run from −20 to +20 m in 5 m steps.
- Reject any hill whose lower or upper square protrudes through the ideal envelope. The intermediate boundaries are linear, so checking both ends is sufficient for this family.
- Ask for rock at three approximate perimeter positions and no rock at three representative masonry points. These are hand-placed proxies, **not six independently surveyed 3D contacts**. A rock-cut opening is not itself an exclusion point. A simple solid hill also cannot represent local excavation.

| Proxy | South m | East m | Height m | Expected in the uncut model |
|---|---:|---:|---:|---|
| North | −112.3 | 106 | 3.5 | Rock |
| South | 112.6 | −85 | 3 | Rock |
| East | −105 | 112.5 | 2 | Rock |
| Queen’s footing | −2.59 | 7.82 | 21.19 | Not rock |
| King’s floor | 8.4 | 7.23 | 43 | Not rock |
| Gallery floor near top | 1.57 | 7.22 | 42.9 | Not rock |

Of 1,811,565 cases, 1,166,622 fit. The single match was centered, 14.5 m high, with the full base width and 90% summit width. Its volume fraction was 26.8%. **Do not use that as an estimate.** Two of the masonry points lie above the entire tested range and therefore discriminate nothing. Requiring a centered square to reach nearly to three faces is itself a strong shape constraint.

```text
Shift the three perimeter proxies inward, holding heights fixed
  0 m     ▏                       1 match
0.5 m     ▓▓▓▓▓                  11
  1 m     ▓▓▓▓▓▓▓▓▓▓             21
  2 m     ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ 44
```

The ranking is more fragile than its apparent precision suggests. These counts describe **this discretization**, not odds or frequencies in nature. The next discriminating work is to survey the exact rock/masonry contacts and permit irregular shoulders and locally cut surfaces, rather than sampling the same idealized shape more densely.

## The two clocks

The preview has 215 states including the start. Between them are 203 level events, one bearing preparation, nine beam placements and one summit-cap transition. The event list includes stable IDs, predecessor IDs, elevations, explicit preview frames and a gross envelope increment on course events. At 20 preview frames per second, 786 frames represent 39.3 nominal seconds at 1×. Browser rate can vary. The beam geometry is shown individually but is already within the final gross envelope; do not add the beam volumes again.

The construction clock is still missing. It must use resource availability, quarry output, route capacity, occupancy, maintenance, stoppages and removal of temporary works. It should allow simultaneous tasks and record the reasons each waited. Once those timestamps exist, the same scene can render either a fast overview or one critical day in detail. The end product should be a film with a reproducible event log, not a film offered as evidence.

[Reproduce the experiments](running.md) · [Inspect the model inputs](../twin/model.js)

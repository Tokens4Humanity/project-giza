# Could a ramp disappear by becoming part of the pyramid?

**Status: provisional, needs human review.** Claim label: Demonstrated (analytical, within the stated bounds). Answers the first test of [issue #23](https://github.com/Tokens4Humanity/project-giza/issues/23).

![Stone in the ramp against the core still to be built, by the height where the ramp stops](ramp-reuse.png)

## Result

**An external ramp can disappear into the upper courses only if it stops low. At about 49 m, 24 of 27 assumed ramps fit in the core above them. At half height (73.3 m), none do.** A volume match does not show that this happened.

| External ramp stops at | Pyramid still to build | Ramp stone / core still needed | Ramps that fit |
|---|---:|---:|---:|
| 48.8 m, the 160 ft in Rigby p. 6 | 29.7% | 0.21 to 1.35 | 24 of 27 |
| 73.3 m, half height | 12.5% | 1.39 to 9.23 | 0 of 27 |

For the reference ramp (7% grade, 20 m crest, sides spreading 0.5 m per metre of height), the limit is 51.8 m. Stopped at half height, it leaves 1.26 million m³ over, almost half the volume of the pyramid. Across all 27 shapes the limit runs from 45 to 69 m.

**This depends on the ramp being at least 10 m wide with sloping sides.** At half height a ramp with vertical sides still fits if its crest is no wider than 8 m at 7% grade, 12 m at 10%, or 15 m at 7°. With sides spreading 0.25 m per metre, the widest that fits is 4 m, and only at 7°. Whether a wall that steep and 73 m high would stand is not tested here.

## Order of work

**The recovered stone always needs a second route.** To take stone from the top of the ramp, crews must give up deliveries at that level. By then every course the ramp can still reach is finished, so each recovered block has to go higher than the ramp does. At 48.8 m, another route must carry the last 29.7% of the pyramid, whether that stone comes from the ramp or the quarry.

**Reuse saves quarrying, not lifting.** Stone in the reference ramp sits 14.5 m up on average, and its destination averages 73.3 m. That is a second lift of 58.8 m, or more if the second route starts at the base. Raising the ramp in the first place adds 8.7% to the ideal lifting work of the whole pyramid, or 35% if it reaches half height.

**Not all ramp stone is good stone.** If only half is usable in the core, the usable part of the reference ramp fits up to 60.7 m, but the other half becomes waste that must go somewhere. To supply the whole core above 48.8 m, this ramp falls short even if every block is usable: it holds 78% of what is needed.

## Closing recessed edge lanes

This is the opposite flow. The lanes consume stone. The dimensions come from [Rosell Roig](https://doi.org/10.1038/s40494-026-02405-x): 3.8 m wide, 4.26 m high, 7°.

| Lanes up to 139 m | Infill | Share of the pyramid | Closing time at 4 / 8 / 15 min per block |
|---|---:|---:|---:|
| One | 18,500 m³ | 0.7% | 0.36 / 0.72 / 1.34 years |
| Four, closed in parallel | 73,900 m³ | 2.8% | the same |

- **The order works on paper.** Closing downward, the crew stands on the lane below the gap and keeps its route to the ground. The last block goes in at the base.
- **Each lane has one working face.** About 16,100 blocks go in one after another, so more workers do not help beyond that face. Four lanes take as long as one.
- **The lanes cannot hide a large ramp.** All four would absorb about 6% of the leftover from the reference ramp at half height.

```text
Lane seen from the side, closing downward

  finished face  ######
                 ######[next block]
                          \__ crew
                              \____ open lane, still the only route
                                   \________ base: last block, placed from the ground
```

## What would count against each sequence

| Sequence | Reject it if | Trace to look for |
|---|---|---|
| Reused external ramp | The ramp had to serve levels above its volume limit, or no second route could carry the courses above it | A change in block size, stone type or tool marks at one level across the whole pyramid, with ramp mortar or fill on reused faces |
| Closed edge lane | A crew cannot set 4.26 m of infill from the lane below, or the closing time does not fit the schedule | A continuous diagonal seam near the edges, with vertical joints that do not bond to the courses on either side |

These traces are predictions, not observations. Later repairs and stone robbing could imitate both.

## Method and checks

- Pyramid: ideal, 230.3 m wide and 146.6 m high. The outer 1.5 m is kept out of reuse as fine casing. Using 0 or 3 m moves the reference limit by less than 1 m.
- Ramp: straight, on level ground, ending at the sloping face. Grades 7%, 10% and 7°. Crests 10, 20 and 30 m. Sides 0.25, 0.5 and 1 m per metre of height. **All are assumptions.** No ramp of this kind has been measured at this pyramid.
- Closing time assumes blocks of 0.71 × 1.27 × 1.27 m, 10 hours a day and 300 days a year. The third block dimension, hours, days and minutes per block are assumptions.
- **Cross-check:** a second method throws 400,000 random points at three ramps. It found a real error. The first formula ran the sloping sides on into the pyramid and overstated volume by 3 to 5%. After the correction, the methods agree within 0.4%. Both were written by the same author, so this is not an independent replication.
- For scale, Rosell Roig gives 0.24 to 0.56 million m³ for a frontal ramp to 30 to 40 m. The shapes here give 0.05 to 0.60 million m³ over the same heights.

```sh
python3 experiments/ramp-reuse/ramp_reuse.py --check   # standard library, about a second
python3 experiments/ramp-reuse/ramp_reuse.py --figure  # rewrites results.json and the chart, needs matplotlib
```

## Limits

- Spiral and zigzag ramps are not tested. They rest on the pyramid and can need far less stone.
- Loosening of stone when it is stacked, breakage, redressing hours and stockpile space are not counted.
- The ground is flat here. The real plateau slopes, which changes the ramp volume.
- The stability of the ramp and of the open lanes is not tested.
- Lanes are counted as full rectangles, which slightly overstates infill, and four lanes are carried to 139 m although the paper reduces them near the top.

## Sources

- J. Rigby, [Building the Great Pyramid at Giza](https://archaeology.brown.edu/sites/default/files/papers/Rigby2016.pdf), pp. 6–7. A student paper that reports Houdin's proposal through Brier. The original book was not inspected.
- Rosell Roig, [edge-ramp model](https://doi.org/10.1038/s40494-026-02405-x), main text. Supplement S2, which draws the stepped closure, was not inspected.

Prepared with Claude Opus 5.6.

# 16 · The last beam is the test

[Notebook](README.md) · [Previous: One monument, two clocks](15-twin.md) · [Original survey audit](14-survey-audit.md)

A beam that reaches an elevation of 48.83 m is not yet a ceiling. It must reach a pair of bearing surfaces, move across or beside an opening and come to rest without trapping the temporary equipment. The distinction between arrival and installation is why there is a separate laboratory for just nine stones.

![King’s Chamber exploded view, with the upper structural stack lifted for inspection](figures/beams.jpg)

## EXP-004A · Read the roof from both ends

The room is drawn near its surveyed position. The golden translucent volume is the interior, not a solid filling. The two opposing wall stacks visualize bearings flanking the 5.23 m clear span. The original illustration shows open ends. The revised model includes both end walls, rendered translucent in the chamber view. This is not a complete wall inventory. The thicker elements above the nine beams represent an upper stack of schematic floors and spaces, not nine more surveyed beam sets. The lift control moves the stack for display only.

Select an element. We indexed east to west, retaining different observed widths at the north and south sides where [Petrie §53](https://www.ronaldbirdsall.com/gizeh/petrie/c7.html) reports them. The rendered taper is illustrative: the table is not a scan of concealed stone faces. An edge beam with a hidden extension is flagged with an asterisk. The calculator uses the exposed mean width, while a narrow rendering seam separates pieces visually. The control for total length and mean depth applies a shared scenario across the row. Material density is an input, not a lab result for these particular stones.

Assume beam 8 is 8 m long including its bearings, averages 1.5 m deep and has density 2.70 t/m³. Its mean breadth from the exposed ends is 1.56845 m. A rectangular-equivalent calculation gives **50.82 t**. At 2 m mean depth, everything else unchanged, it gives **67.76 t**. The difference is almost 17 t from one unmeasured dimension. A transport theory should survive a range of loads.

### Reverse the order

Selecting **West** starts with beam 9; **East** starts with beam 1. In either direction the approaching beam travels from the unfilled side. The lateral motion is a staging cue. The model assumes that temporary support is available; it does not verify that assumption. A [statics study of the last beam](../experiments/roof-bed/README.md) tests when a temporary support is needed, under assumed inputs. There is no collision solver, rope model or guaranteed path for removing platforms after the last placement. Reversing the order does not change the gravitational work. It could radically change where the final crew stands.

## CAM-003 · What does a gentler approach cost?

![Illustrative retained ramp terminating at roof level](figures/ramp.jpg)

Test seven inner beams, three assumed lengths (7, 8, 9 m), three depths (1, 1.5, 2 m), three densities (2.6, 2.7, 2.8 t/m³), three sliding coefficients (0.1, 0.2, 0.3), four grades (5, 10, 15, 20%) and three effective pulls (150, 200, 250 N). That makes 6,804 deterministic combinations. Add a hypothetical 2 t sledge. Count the load and sledge together for traction; do not count the sledge as granite in the monument.

| Grade | Horizontal run | Steady pull | Person-equivalents | Mechanical work | External fill |
|---:|---:|---:|---:|---:|---:|
| 5% | 976.6 m | 129.4 kN | 647 | 126.5 MJ | 274,887 m³ |
| 10% | 488.3 m | 154.7 kN | 774 | 75.9 MJ | 131,825 m³ |
| 15% | 325.5 m | 179.3 kN | 897 | 59.0 MJ | 84,138 m³ |
| 20% | 244.2 m | 203.2 kN | 1,017 | 50.6 MJ | 60,294 m³ |

Rows hold beam 8 at its 50.82 t illustrative mass, μ = 0.20 and 200 N per puller. These are **force equivalents**, not people demonstrated to fit on a road. The road is a single 12 m wide hypothetical approach with vertical retained sides, starting at pavement elevation. At a rise h and fractional grade s, the run is h/s. The pyramid face has already receded inward by `h × 115.15/146.6`. Subtract that length from the run before calculating the triangular external wedge:

`fill = ½ × width × rise × (run − face recession)`.

The result excludes side slopes, retaining walls, delivery from quarry or harbor, pavement maintenance, material recovery and hauling from the ramp head to the chamber. In this study the route comes from the south; the beam animation runs east–west. **The handoff and turn have not been solved.** That is the next test, not a hidden assumption about route continuity.

### A decision for the next experiment

Before modeling an army of pullers, draw one complete working party on the road at 1:1 scale: rope lanes, spacing, load, handlers and a clear return path. Freeze it at the crest. Where can the pullers continue once the stone approaches the edge? If the last rope team has nowhere to stand, adding more nominal pullers does not repair the design. This is the point at which the construction clock should stop until a feasible handoff is proposed.

[Reproduction guide](running.md) · [Numerical implementation](../twin/analysis.js) · [Sweep definitions](../twin/sweep.js)

## Geometry audit: a successful render did not validate the assembly

The first room model separated five courses with display gaps: 1.140 m solids on a 1.166 m pitch left the highest bearing 13 mm below the ideal roof. The passage marker intersected a solid wall and the end walls were absent. These were modeling errors, not gaps observed at Giza. The revised room shares its wall solids, floor and nine beam outlines with the projection. It has an assumed opening at the north wall, abutting courses, and end walls. These are **idealized connections**, not verified doorway or joint measurements. The upper diagram, other shafts and surrounding mass remain separate. The model is not a validated digital twin.

![Synthetic parallel projection, chamber assembly only](figures/density.jpg)

The density view integrates horizontal ray lengths through each modeled granite solid multiplied by the selected bulk density. Brightness is a nonlinear display map of column mass, not a measured transmission signal. No X-ray spectrum, detector response, muon scattering or surrounding pyramid is included. At equal density, faces of touching pieces can disappear from the projection. No decorative joint lines were added.

The reaction calculation assumes one uniformly dense, linearly tapered beam and two flat contact patches on rigid walls. Vertical reactions act at the patch centroids. They sum to beam self-weight and balance its north–south moment. Dividing each by its nominal footprint yields a mean pressure, not a local maximum or failure criterion. No joint compliance, bedding gaps, other bearings, overhead stress, frictional slip, transverse moment or fracture are solved. Tests check the internal consistency of these assumptions only.

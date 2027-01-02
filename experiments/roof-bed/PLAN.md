# Plan, written before any run

**Question (issue #20).** Can the last of the nine roof beams of the King's Chamber be seated without hanging the whole beam, and can every temporary support leave afterwards?

**What is new.** The issue starts from a masonry bed under the beam. This test first asks when a beam needs anything under it. That depends on the direction it arrives from.

**Scope.** The beam starts at bearing level, 48.84 m above the pavement, beside the chamber. How it got there is not tested. All eight neighbors are in place. This is a test of statics and geometry. It is not evidence of what was done.

## Fixed geometry

| Quantity | Value | Source |
|---|---:|---|
| Clear span between north and south walls, S | 5.23 m | `twin/chamber.js`, after Petrie §51 |
| Chamber length, east to west | 412.3 in | Petrie §53 |
| Height from floor to ceiling, h | 230.09 in | Petrie Plate XIII, through `docs/18-walls.md` |
| Doorway, in the north wall at the east end | 1.036 m wide, 1.065 m high | `twin/chamber.js` |
| Breadth of each beam at its north and south end | table in `twin/model.js` | Petrie §53 |
| Hidden breadth of beams 1 and 9, over the end walls | unknown, x | Petrie §53 |
| Distance from the pyramid's axis to a face at bearing level | 115.15 (1 − 48.841/146.6) m | ideal envelope |
| Level difference along the north ceiling line | 0.82 in over 412.3 in | Petrie §51 |

Beams are numbered from east to west. Breadth b is the mean of the two ends, plus x for beams 1 and 9. Beams are uniform blocks, centered on the chamber, with rigid walls. g = 9.81 m/s².

## Three ways in

1. **Sideways.** The beam crosses from the open east or west end with both ends on the north and south walls. Only possible for beam 1 or 9, and only while nothing stands above bearing level on that side.
2. **End-on.** The beam slides along its own length, from the south or the north, over one wall, across the gap, onto the other wall. The ground behind that wall must be at bearing level.
3. **From above.** The beam is over its slot and comes down by its own depth, one end at a time, on packing at the two bearings. Needed when masonry stands around the slot on all sides.

## Rules

**R1, tipping.** A sliding beam is supported only where a surface is under it. It is safe when its center of mass is at least m = 0.25 m inside the outermost supports. End-on without support this needs L/2 − m ≥ S.

**R2, end beams.** Beams 1 and 9 also lie on an end wall along their whole length. End-on, they need nothing below if the center of mass across the breadth lies over that wall, so b/2 < x. With the exposed breadth e, that is x > e.

**R3, pier.** One pier under the beam, E–W breadth equal to the exposed breadth, N–S length B, height h. The two open gaps must each be at most L/2 − m. While the beam's center passes, the pier carries the whole weight W and a push F = μ k W at its top, where k is the starting factor. It stands if 1.5 F h ≤ (W + Wp) B/2, with Wp = ρs g φ B e h, where e is the exposed breadth. Take the smallest B. It must be at most S − 0.6 m, which leaves a way to the door.

**R4, full bed.** The bed fills the chamber: S × length × h × φ. It leans on the walls, so it is not checked for tipping.

**R5, leaving.** Pieces are cubes of side a. They pass the door if a + 0.05 ≤ 1.036 and a + 0.15 ≤ 1.065, the second with a 0.10 m sledge. They leave in single file, one per t minutes, 10 hours a day. Count = ceil(stone volume / a³).

**R6, letting go.** Lowering needed before a support is free: the sag of the beam 5wS⁴/(384EI), plus the squeeze of the support and of its packing under the pressure they carried, plus the unevenness of the bearing across b. Bed pressure is ρ g d. Pier pressure is W/(B e). It must be less than the packing thickness tp.

**R7, pull.** F = μ k W, people = ceil(F / pull). One meter of rope per person, files 0.75 m apart. Free length is the distance from the far side of the chamber to the face on that side, less 5 m. The party must fit in 12 m of width. Sideways, pullers stand on the far end. End-on from the south, they stand to the north.

**R8, levers, from above only.** Levers reach only under an end face, number = max(1, floor(b / pitch)). Each lifts min(n f A η, σ π D³/(32 r)). Together they must lift W/2. Lifts = 2 ceil(d / step).

**R9, taper.** In a closed slot a beam can slide end-on only toward its narrower end. Compare the two measured breadths for beams 2 to 8. Report the overlap in millimeters for the wrong direction. Not a gate.

**Bending.** Report the largest tensile stress of a beam held only at its two ends, 0.75 ρ g L² / d. Not a gate. Granite in bending is taken as about 10 MPa.

## Inputs

2,000 draws, seed 20, independent, uniform unless marked log. Written to `draws.csv`. A share of draws describes what we do not know. It is not a probability.

| Name | Meaning | Low | High | Label |
|---|---|---:|---:|---|
| L | beam length, m | 7 | 9 | assumed, `docs/16-beams.md` |
| d | depth, m | 1 | 2 | assumed, same |
| rho | granite density, t/m³ | 2.6 | 2.8 | assumed, same |
| x | hidden breadth of beams 1 and 9, m | 0.2 | 1.5 | assumed |
| mu | sliding friction | 0.15 | 0.30 | published range, whole-build inputs |
| k | starting factor | 1.0 | 1.5 | assumed |
| pull | N per person | 200 | 300 | published range, whole-build inputs |
| phi | solid share of bed or pier | 0.6 | 0.95 | assumed |
| rhos | bed stone density, t/m³ | 2.0 | 2.4 | assumed |
| a | side of a bed piece, m | 0.45 | 0.80 | assumed |
| t | minutes per piece through the door | 4 | 15 | assumed |
| Ebed | stiffness of stacked stone, GPa, log | 0.05 | 1 | assumed |
| E | stiffness of granite, GPa | 30 | 70 | assumed |
| tp | packing thickness, m | 0.1 | 0.3 | assumed |
| Ep | stiffness of timber packing, GPa, log | 0.1 | 0.6 | assumed |
| A | lever advantage | 5 | 15 | assumed |
| eta | lever efficiency | 0.6 | 0.9 | assumed |
| n | people on a lever | 4 | 8 | whole number, assumed |
| f | push of one person on a lever, N | 300 | 500 | assumed |
| pitch | space per lever, m | 0.4 | 0.7 | assumed |
| sigma | bending strength of lever timber, MPa | 30 | 60 | assumed |
| D | lever diameter, m | 0.12 | 0.20 | assumed |
| r | short arm, m | 0.2 | 0.4 | assumed |
| step | one lowering step, m | 0.05 | 0.15 | assumed |

## Outcomes

1. For each of the nine beams as the last one and each way in: the share of draws that passes every gate, and which gate stops the rest.
2. Share of draws in which beams 1 and 9 need nothing below, end-on.
3. Stone, pieces and days to clear, for the full bed and for one pier.
4. The last three moves for each way in: where the load rests, what is loose, how the crew leaves, what the next layer needs.
5. Archaeological traces that would tell the three ways apart.

## Checks, fixed now

1. A second program, written from this plan without reading the first, reads the same `draws.csv`. It finds tipping by stepping the beam in 1 cm moves, not by formula. All pass or fail decisions must match, except where a margin is under 1 cm. Numbers must agree within 0.5%.
2. The end-beam reaction model of `twin/chamber.js` must give the same total weight. For beam 8 at 8 m, 1.5 m and 2.70 t/m³ the mass must be 50.82 t.
3. Break it: a beam longer than 2(S + m) needs no support end-on. Without friction a pier needs no length. A bed piece wider than the door is trapped. A sideways beam with one wall removed must tip.

## What would change my mind

- If no way in passes without support below, the bed stays the leading idea.
- If support is needed but its pieces cannot leave or it cannot be let go, that sequence is rejected, as the issue asks.
- If one assumed input decides an outcome, say which, and do not give a share as a result without it.

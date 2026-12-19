# 18 · The floor is not the base of the walls

[Notebook](README.md) · [Plate XIII](https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate13.html) · [Petrie VII, §§51–54, 64](https://www.ronaldbirdsall.com/gizeh/petrie/c7.html)

Our earlier chamber had five equal courses beginning on the floor. That would put the first joint 1.166 m above the floor. Petrie describes a floor separate from the walls. The distinction changes every joint we draw.

The plate gives a mean course of 47.040 inches. Five courses span 235.20 inches. Subtract the floor offset of 5.11 inches and we recover the stated clear height of 230.09 inches (5.844 m). The first joint is therefore about **1.065 m** above mean floor, roughly 101 mm lower than in our earlier model. This is a correction to the model, not physical settlement. Section 54 reports a varying distance to the joint of 40.65–42.94 inches; a flat reference cannot reproduce that variation.

We tie the mean geometry provisionally to the 1,692.8-inch floor observation in §64. That gives about 42.867 m at the wall base, 42.997 m at floor and 48.841 m at ceiling, inside the reported ceiling range. It does not reproduce the actual wall base at every corner. The revised floor solid sits *between* the walls instead of extending beneath them. The top north course has three modeled pieces, the south two, the east and west one each, following the exposed joint positions in §52. Hidden depths, doorway clearances and lower vertical joints remain uncertain. The earlier ramp table used 48.83 m; the regenerated model uses the revised mean reference.

## Why we cannot extrude a scan of the plate

The original diagram draws nominal lengths at 1:50 but departures at full size. A traced line is not a physical slope. The [corner readings](../twin/plate.js) use a first manual digitization of the 2,535 × 671 reproduction. For the north elevation, roughly 722 pixels represent 412.59 inches of wall. Thus an inch of deviation occupies about `50 × 722 / 412.59 ≈ 87.5 pixels`. A 71-pixel change relative to the horizontal reference means about **20.6 mm**, not a meter. Petrie independently *describes the same survey* as a 0.82-inch rise (20.8 mm). The match checks scale, not external accuracy.

| Direction around chamber | Approximate change from the plate |
|---|---:|
| NW → NE | +20.6 mm |
| NE → SE | −35.9 mm |
| SE → SW | −10.5 mm |
| SW → NW | +25.3 mm |

The unrounded loop misses closure by about 0.45 mm. One pixel is about 0.29 mm of deviation; that residual is not evidence of a submillimeter survey. The sketch shows straight endpoint trends, not an actual fitted bearing surface. Do not force closure or tilt the nine beams to these lines. Petrie notes that upper levels are tied by corner measurements, not complete profiles across each face. The 3D load calculation still uses ideal mean planes.

## A better source to test against

The [2024 Inside the Great Pyramid report, §3 and Fig. 3](https://journals.openedition.org/baefe/13556) explicitly identifies the King’s Chamber, antechamber, top of the Grand Gallery, relieving chambers and related tunnels as targets of georeferenced high-definition 3D acquisition with photogrammetric coverage. We have the publication, not the underlying data. A useful request would seek a registered subset, coordinate conventions, scale controls, residuals, masks for inaccessible faces, and use and redistribution terms. A rendered picture of a cloud cannot replace its samples.

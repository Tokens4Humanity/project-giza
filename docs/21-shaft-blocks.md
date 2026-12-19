# 21 · Could one shaft block fit in one masonry course?

[Notebook](README.md) · [Channel evidence](20-shafts.md) · [Numerical observations](../twin/shaft-study.js)

If a builder can reach the next section of a shaft from above, the opening need not admit a worker. But what holds an inclined channel in place while horizontal masonry rises around it? The answer is not simply to cut a hole in every ordinary course.

## A two-part conduit in a four-part assembly

[Gantenbrink’s general findings](https://web.archive.org/web/20100221010849/http://www.cheops.org/startpage/thefindings/thefindings.htm) describe a grooved stone forming the ceiling and sides, a separate floor, and wedge-shaped stones fitting them into the horizontal fabric. He describes four special pieces per typical sequence, with exceptions. This is a field investigator’s interpretation of the accessible fabric. It is not a count of all concealed pieces.

```text
Cross-section, looking along the passage
        ┌───────────────┐
        │   ┌───────┐   │  Grooved cover: one piece
        │   │ void  │   │
        ├───┴───────┴───┤  Inclined contact
        │     floor     │  Separate stone
        └───────────────┘

Side profile, not to scale
upper course ──────────────────────
             upper wedge   / /
                         / /      inclined assembly
                       / /   lower wedge
lower course ──────────────────────
```

## Recovering the measurements

We retrieved the [archived Cheops Shafts drawing](https://web.archive.org/web/20090703074512id_/http://www.cheops.org/startpage/cyberdrawings/cheopsshafts.dwf) linked from the [Upuaut CAD catalog](https://web.archive.org/web/20100726032942/http://www.cheops.org/startpage/cyberdrawings/cyberdrawing.htm). This is a 2D DWF 00.36 export, not a 3D survey. Source SHA-256: `31cc26c7860d3b16e3d5b35b6b06dd746fa6428bdbdf5a2c2f9a7a7a8f634f09`. The source drawing is not redistributed.

After decoding the vector stream, we inspected the shaft, measurement and block-number layers. In the upper north run we identified 19 stations bounding the covers labeled 6 through 23. At each transverse mark take its intersection with the channel floor. The drawing explicitly warns that **floor-block joints are estimates**; we did not treat them as observed joints. This distinction matters: these are endpoints of the grooved stones, not a test of how base slabs were laid.

The drawing has no usable metric unit label in the decoded transform. We scaled the section by its ideal base width: 230.3 m across 28,414 drawing units. Use y = 4,225 as graphic zero. The two-dimensional distance for block 23 is 4.378 m, close to the [4.37 m in Gantenbrink’s field description](https://web.archive.org/web/20090809151256/http://www.cheops.org/startpage/thefindings/theuppernorthshaft/uppernorth.htm). This checks the reading against the same investigator, not independent survey accuracy. Out-of-plane bends are not recoverable from this section alone.

## The longest example

Block 23 rises about 2.36 m. Under the drawing baseline its endpoints map to about 68.38 and 70.74 m. Our provisional [Petrie NE corner levels](https://www.ronaldbirdsall.com/gizeh/petrie/photo/plate8.html) put three boundaries inside that span. Changing the offset can change which courses are crossed.

| Test | Result |
|---|---:|
| Cover spans examined | 18 |
| Projected lengths | 1.92–4.38 m |
| Vertical rises | 1.04–2.36 m |
| Largest NE course interval in the comparison zone | 0.986 m |
| Spans wholly contained in one NE band | 0 |

The shortest rise exceeds the largest corner interval by only about 5 cm. That comparison is not a measurement of actual course thickness inside the core. A common vertical shift does not test local course warping, registration scale error, or joints missing from a drawing.

## What did not survive the sensitivity test?

Our selected upper graphic endpoint maps to 79.00 m whereas the report gives 78.43 m for the north outlet. The two may refer to different points or datums. We do not assume one corrects the other. With no shift, two of nineteen joints lie within 5 cm of a corner level; with −57 cm, five do. Across 201 vertical offsets from −1 to +1 m the count ranges from zero to six. The tolerance is illustrative. This is not evidence of statistically significant synchronization. The multi-course result persists at every tested shift.

**Decision:** do not force one grooved block into each horizontal course in this run. A multi-course installation can still advance in coordination with the main build. To distinguish an ahead-of-course team from a later reserved trench, model the clearance needed to move the cover, the wedge supports, the downhill restraint and the final worker exit. Do not infer the channel’s purpose from the assembly method.

Run `node twin/shaft-test.js` or open `web/twin.html#blocks` to inspect the numerical test.

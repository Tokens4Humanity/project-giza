# 17 · Which passages are real?

[Notebook](README.md) · [Survey source: Petrie VII](https://www.ronaldbirdsall.com/gizeh/petrie/c7.html)

![Passage network with the horizontal branch highlighted](figures/routes.jpg)

The first build lost the tubular passage geometry because the renderer received a method instead of a length. Tests of the chamber arithmetic did not detect it. The **Passages** preset now isolates the routes and flags the horizontal branch. Open `twin.html#passages`. This is still a diagram of selected spaces, not a survey-grade connected solid or an accessible visitor route.

## The table that fooled both readers

In §40 Petrie measures from the foot of the Grand Gallery toward the Queen’s Chamber. Flattening the table into text removed blank cells. One draft assigned the wrong floor heights; the review then moved the step to the doorway. Read the original HTML rows rather than trusting either.

| Feature | Station from gallery | Floor level relative to pavement |
|---|---:|---:|
| Start | 0 in | 852.6 in |
| Step | 1,307 in | 854.6 → 834.9 in |
| North wall, side of doorway | 1,524.8 in | near 834.4 in at the chamber |

The step is 33.20 m down the route and about 0.50 m high. The side of the doorway is about 38.73 m from the start. The roof and floor are interpolated between sparse stations, using a simplified 1 m width and fixed east offset. Petrie did not measure the passage azimuth here. The **lower horizontal passage** is a different route, below the pavement. The rough passage to Davison’s Chamber is distinct from Vyse’s later forced ascent (§62).

## What the laser survey changes

[Monnier, Laroze and Ciavatti, pp. 94, 103, 112](https://dspace.cuni.cz/bitstream/20.500.11956/216626/1/Franck%20Monnier_-_Emmanuel_Laroze_-_Aurore_Ciavatti_93-115.pdf) report a 2024 scan of the upper chambers and an inventory of 95 red granite blocks including the King’s Chamber ceiling. In Campbell’s Chamber they report four laser points 4.18 m behind the east wall in a horizontal joint near 48-C5. That is not the surveyed length of a human-sized passage. Their temporary access and backfilled trench interpretation deserves testing; it is not rendered as a proven tunnel. The raw point cloud has not been obtained.

Likewise, [the north corridor study](https://doi.org/10.1038/s41467-023-36351-0) describes an approval process for sharing raw data. [The later imaging study](https://doi.org/10.1038/s41598-025-91115-8) offers datasets on reasonable request. A published image does not amount to access to registered geometry.

## Engineering boundary

[Hemeda and Sonbol](https://doi.org/10.1186/s40494-020-0356-9) report 12.14–15.16 MPa compressive strength and a 12.74 GPa mean elastic modulus for five Cheops backing limestone specimens. These are not granite beam properties or a measurement of in-place joint behavior. For now, do not infer an upper load path or failure threshold from these numbers.

`node twin/verify.js` checks the profile stations. `python3 twin/check_solids.py` with Node, NumPy and Trimesh checks closure and volume of individual idealized parts. Neither verifies the combined void network, the actual concealed faces or structural stability. Missing or schematic features include later intrusions, the niche conduit, shaft bends, pits and possible sealed construction access.

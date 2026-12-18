# 11 · How much of Khufu’s pyramid was already there?

**EXP-003A · Source audit, not a survey.** This chapter tests a published reconstruction against one interpretation of its own drawing. It does not measure the hidden hill or propose a new historical percentage.

## Two pyramids on consecutive pages

In [Raynaud, de La Boisse, Makroum & Bertho (2008), HAL-00319586](https://hal.science/hal-00319586/document), the printed page numbers are one less than the PDF page numbers. Use the printed numbers below.

| Location | What it tells us | What it cannot tell us |
|---|---|---|
| p. 18, Fig. 17 and text | Khufu (Kheops): visible rock on three faces, including 3.5 m over 12 m near the NE corner on the north face. The west has no visible outcrop reported. | No visible exposure does not mean no buried rock. The profile is a section, not a 3D survey. |
| pp. 18–19, Fig. 18 | Khafre (Khephren): 245,000 m³, 11.5%, estimated by the authors. | This number and the 3D sketch do **not** belong to Khufu. |
| p. 19, Fig. 19 | Site contours with **reconstructed** contours inside the monuments. | The interior lines are not independent measurements or a geophysical scan. |
| p. 20, Khufu discussion | Using Eyth’s 12.5 m height, the authors estimate a minimum of 600,000 m³, about 23%. They separately suggest a taller, roughly 20 m hypothetical hill. | Those are distinct scenarios. The authors explicitly say external observations alone are insufficient. |

The same source reports Petrie observing rock at 8 m, and shows a 6.6 m profile attributed to Dormion. A point at 8 m is not a maximum. The references and their original datums need checking before combining them.

## Reading the small map

The shaded square represents the footprint. The labels 65, 70 and 75 are read here as **elevations**, not rock heights above the pavement. The paper gives surrounding rock elevations near 62 m above sea level, 60 m at the SE corner (p. 6). Neither value establishes a uniform foundation datum. At 62 m, the labels would mean approximately 3, 8 and 13 m above the chosen plane. The last is already half a meter above 12.5 m. That is a reason to test the datum, not report centimeter precision.

Approximate fraction of the footprint enclosed by each contour, traced manually from the Khufu inset:

```text
65 m   █████████████████████████████        72%
70 m   ██████████████                       35%
75 m   █████                                14%
```

These nested areas must not be added together. They are three slices through the same assumed hill. The highest loop appears slightly left of center, but no construction sequence follows from that. The [calculation](../bedrock.py) uses polygon areas divided by the shaded footprint in the same crop, avoiding a separate scale factor on each axis. Line thickness, image reproduction and the purpose of the drawing limit the inference.

## Can the proposed volume fit?

For a square pyramid of base side B = 230.3 m and height H = 146.6 m, the gross volume below elevation z above the base is

`V(z) = B²H/3 × [1 − (1 − z/H)³]`.

At 12.5 m, this is **608,053 m³**. If 12.5 m is the maximum retained height and only material inside the above-base envelope counts, 600,000 m³ requires roughly **98.7% of that entire bottom slice** to be native rock. This is a geometric ceiling, not evidence that the slice was full.

Now give the rock every advantage. Fill the whole pyramid up to 8 m with bedrock (401,571 m³). That still leaves 198,429 m³ to fit into 4.5 m. An ordinary hill with nested contours cannot have more horizontal area above that level than it has at that level. So the 70 m contour would need to cover at least 44,095 m², **83.1% of the base**. The traced loop covers about 18,492 m², or **34.9%**.

```text
Required at 70 m   █████████████████████████████████  83%
Traced at 70 m     ██████████████                     35%
```

The resulting conditional upper bound is `401,571 + 4.5 × 18,492 ≈ 485,000 m³`. Even a deliberately generous 55% footprint at that elevation gives about 533,000 m³. At a 60 m datum and 55% coverage it gives about 568,000 m³. These sensitivity cases are not confidence limits.

## What could resolve the discrepancy?

Check the exact planes from which height and volume were counted. Did the volume include material beneath the pavement? Does the drawing represent the same 12.5 m reconstruction, rather than a generalized or taller profile? Are the contours quantitative through the interior? Obtain the original contour areas and integrate them before attributing an error to the authors. A change of zero applied equally to all elevations changes nothing; it is the **relative height of pavement and contours** that matters.

Three isolated model reviews received the same numerical brief, not the original map. One compared absolute map elevations with pyramid-relative heights, one correctly highlighted datum ambiguity but did not establish compatibility, and one offered no usable numerical bound. None independently confirmed the trace. The arithmetic above is a separate reproducible check, not a vote of the reviewers.

**Decision:** retain the reported 23% as a conditional literature scenario. Do not deduct it from our material inventory as a measured minimum. If rock replaces low courses, it reduces ideal lift work less than it reduces volume: under uniform density, the entire bottom 12.5 m accounts for just 3.88% of the reference lifting work. This says nothing about quarrying and horizontal transport savings.

[Notebook](README.md) · [Ideal lifting model](04-lift.md) · [Material origins](06-materials.md) · [Next: Behind the casing](12-inside.md)

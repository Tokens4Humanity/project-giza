# 13 · The hill that disappears

[Notebook](README.md) · [What scans actually show](12-inside.md) · [Lab guide](running.md)

Suppose the builders left nearly half a million cubic meters of stone exactly where nature put it. Would a scan necessarily show us that decision? EXP-003B starts with a case where we know the answer because we made the hill ourselves. It is a test of the information in a measurement, not a proposed survey of Giza.

![A section through the model with a vertical test ray](figures/interior-lab.png)

## Two questions, two ledgers

The cross-section is a view into a complete solid. Moving the section slider reveals different parts of the hill without removing a single tonne from the ledger. Switch to **Bedrock only** to inspect the assumed geometry. Its shape is deliberately simple: a square hill with straight sides and a flat summit. It is not a fit to Figure 19 in [the contour audit](11-bedrock.md).

The factory settings specify a 20 m hill, a foot 88% as wide as the pyramid and a summit 48% as wide as the foot. The widths are chosen for exploration, not calibrated from archaeology. The masonry density is 2.30 t/m³, so this experiment has a different baseline from EXP-001’s fixed mass. Compare like with like:

| Quantity | No hill | Illustrative hill |
|---|---:|---:|
| Delivered volume | 2,591,795 m³ | 2,123,456 m³ |
| Delivered mass | 5.961 Mt | 4.884 Mt |
| Ideal vertical work | 2.143 TJ | 2.061 TJ |

The volume falls by **18.07%**. The ideal work falls by just **3.82%**. The rock occupies space where a placed stone would have had a short climb. That does not make the saving negligible: a stone never extracted also avoids shaping and hauling. Those costs do not appear in this calculation.

For a hill of height h and full widths a at the foot and b at the summit, its width at z is `a + (b−a)z/h`. Integrate the square of that width to obtain `V = h(a² + ab + b²)/3`. Multiply the integrand by z before integrating to obtain the first moment `Q = h²(a² + 2ab + 3b²)/12`. Subtract both from the corresponding quantities for the full pyramid. Work is the remaining first moment times masonry density times g, assuming delivery from foundation level.

## A controlled disappearance

1. **Reset.** In the central section the white line runs from a hypothetical base detector toward the summit. This vertical path includes 20 m of native rock. At 2.40 rather than 2.30 t/m³ that makes the path heavier by 2.00 t/m².
2. **Match masonry density.** The hill stays visible in the cutaway but all 141 differences vanish. Change its shape. The curve remains flat.
3. **Insert the test cavity.** A 12 × 12 × 6 m box is now empty at elevations 55–61 m. The center ray loses `6 × 2.30 = 13.8 t/m²`. This invented box is not the Big Void. The comparison is still to the original solid pyramid.
4. **Move the detector.** With a lateral offset, the strongest deficit moves away from vertical. Select a ray on the plot and inspect which parts of the central section it crosses. The plot rescales, so compare numerical readouts rather than line height.

The code clips each ray against the solid boundaries. Its change in opacity is `Lrock × (ρrock − ρmasonry) − Lair × ρmasonry`. This separates two very different reasons for an unremarkable ray: it might miss the hill entirely, or it might cross rock of identical density. In either case the instrument has not identified how the stone got there.

## What can we infer?

This is an idealized forward model. The ray fan lies in one vertical plane and does not reconstruct the volume from measurements. There is no real detector placement, energy spectrum, statistical uncertainty or real chamber network. Equal-density invisibility follows from the definition of opacity. It is **not** an experimental finding that the actual buried hill is invisible to ScanPyramids.

The next test should ask which combinations of density contrast and hill shape remain distinguishable after using real viewing angles and realistic counting errors. Before fitting any geological story, test whether the same model reproduces a known space of surveyed dimensions.

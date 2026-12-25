# Ramp search in the published KEK images: rules fixed before any ramp fit

Written 2026-12-25, before fitting a ramp template to data. Only the image layout and row samples had been looked at.

**Data.** Fig. 3 of Morishima et al. 2017, arXiv source `fig_3.pdf`: lossless images of relative muon yield for H1 and H2. Panels a, b: divided by a solid-pyramid simulation. Panels c, d: divided by a simulation with the known rooms. Grey scale 0.8 to 1.4, clipped.

**Step 1, must pass before step 2.** Fit the Grand Gallery and King's Chamber template from `model.py` to panels a and b. Pass if the fitted amplitude is between 0.6 and 1.4 at both positions.

**Step 2, ramp fit on panels c and d.**
- Templates: open tunnel, 2.0 x 2.5 m and 3 x 4 m, 7% grade, depth 5, 10, 15 m behind the face, 4 starting corners, 2 directions, starting height 5 to 45 m in 10 m steps.
- Fit one amplitude A: A = 1 is the tunnel as modelled, A = 0 is none.
- Remove broad variation with a Gaussian high-pass, sigma 0.15 in tangent, on data and template alike.
- Mask the Grand Gallery, King's Chamber, Big Void region, the detector's cross-shaped artefact, and bins with fewer than 30 expected counts.
- Error on A: the spread of A over control templates. Controls are the same ramps turned by 15 to 75 degrees about the vertical, which no builder would follow, plus mirrored heights. Not from counting statistics.

**Verdicts**
- Found: combined A at least 5 control errors above zero, and consistent with 1 within 3, at both positions separately above 2.
- Excluded: A + 2 errors below 0.5 for H1 and H2 combined.
- Otherwise: inconclusive.
- Injection test: a tunnel added to the data at A = 1 must come back between 0.7 and 1.3, otherwise the verdict is inconclusive whatever the fit says.

**Not covered:** filled roads, ramps with another grade unless tested later as exploratory, and heights outside the view.

## Changes made after seeing results (the rules above are unchanged, their original text is PROTOCOL-original.md, with its sha256 in PROTOCOL.sha256. The file was not timestamped by anyone else)
1. "Mirrored heights" controls were ill-defined and were not run. Turned ramps are the only controls.
2. The step 2 grid was too coarse: a ramp 3 m away or at 6.5% grade is not covered by a template. A finer, exploratory scan was added.
3. The rim of each image was removed (|tan| above 0.65 for H1, 0.9 for H2) after a false 5 to 6 sigma tunnel appeared on the east rim, with a similar 4.6 to 4.9 on the west rim.
4. The blur for scattering was changed from a fixed 12 mrad to the mixture in `scatter.py` after an independent AI review. With it, the known rooms come back at 1.15 and 1.05 instead of 0.93 and 0.82.
5. Added after the review: spirals that stop at a height, 40 m sections, moved detectors, a shared error between H1 and H2, and the comparison with the Big Void.

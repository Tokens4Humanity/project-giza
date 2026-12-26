# Is an open internal ramp visible in the published muon data?

**Status: provisional, exploratory, needs human review.** Claim label: Demonstrated (analytical, within the stated bounds). Builds on [issue #22](https://github.com/Tokens4Humanity/project-giza/issues/22) and HYP-C.

![Published data, the same data with a tunnel added, and the share of positions ruled out](img/result.png)

## Result

**No significant excess was found. Within this model, a continuous open spiral of 2.0 × 2.5 m or larger that climbs to about 90 m or higher is ruled out.** The images were published by the ScanPyramids team in 2017. A short search found no earlier dedicated search for an internal ramp in them.

| Search | Outcome |
|---|---|
| 240 spirals at 7% grade. Rules written first, image rim removed later | All ruled out. Largest upper limit 0.30 of the expected signal, 0.31 with the rim kept |
| 14,400 spirals, 4 to 10% grade, 3 to 19 m behind the face (exploratory) | All ruled out. Largest upper limit 0.45. Strongest excess 3.8 sigma |
| Spirals that stop at a given height, 7%, 10 m deep (exploratory) | Ruled out: 8% if they stop at 70 m, 50% at 75 m, 98% at 80 m, all from 85 m |
| One straight 2.0 × 2.5 m tunnel along the full length of a face, 75 m and higher (exploratory) | **Only 46% of positions ruled out**: north 48%, east 66%, south 23%, west 48% |
| The same, 3 × 4 m | 82% of positions ruled out |
| Level sections only 40 m long, 2.0 × 2.5 m, 75 to 95 m up | About 60% of positions ruled out |

"Ruled out" means the fitted signal plus two errors is below half of what the tunnel would give. In the spiral scan, controls with impossible orientations reach +3.2 and -3.6 sigma. The largest real excess, 3.8, is slightly above that, but its amplitude is only 0.28 of a tunnel, so it is not a detection.

**What this does not say**
- **A spiral that stops at 70 to 75 m is not excluded.** 86% of the pyramid's volume is below 71 m, and these detectors barely see it.
- **Short or isolated tunnels are not excluded**, above all on the south face from 90 m up, where coverage is close to zero.
- **Filled ramps are not tested.** Fill close to the density of the masonry leaves almost no signal. The edge ramp of [Rosell Roig](https://arxiv.org/abs/2511.06112) (HYP-B) is untouched.
- A tunnel narrower than 2 m or on an irregular path could be missed.

Rosell Roig states that ScanPyramids muography "detected no continuous spiral void", and also warns that coverage limits make this indecisive. This test puts numbers on both points.

## Method

1. **Data.** Fig. 3 of [Morishima et al. 2017](https://arxiv.org/abs/1711.01576) shows the relative muon yield at two positions in the Queen's Chamber (KEK detectors H1 and H2). The arXiv source has these images in a lossless format. They are resampled to about 2.5 pixels per detector channel, in colour steps of 0.03, and clipped at 0.8 and 1.4. The grey level converts back to yield. `fetch.py` downloads the file. It is not copied here.
2. **Model.** Straight rays through an ideal, uneroded pyramid, density 2.2 g/cm³, [Guan 2015](https://arxiv.org/abs/1509.06176) surface flux, mean energy loss. Scattering is a mixture of blurs from 7 to about 85 mrad, from a simplified energy-loss and Highland calculation (`scatter.py`).
3. **Fit.** For each tunnel, one amplitude A: 0 is no tunnel, 1 is the tunnel as modelled. Broad variation is removed from data and model alike. Known rooms, the Big Void, the detector's axes and the rim are masked.
4. **Errors.** Taken from the same tunnels turned to orientations no builder would use. They are 1.25 to 1.55 times the counting errors. H1 and H2 are combined with a shared part of 0.2.

## Checks

| Check | Result |
|---|---|
| Grand Gallery and King's Chamber recovered from the published image | 1.15 (H1), 1.05 (H2) of the model, best at zero shift. The mirrored control gives -0.13 (H1) and 0.52 (H2, where the mirrored rooms partly overlap the real ones) |
| Track totals, model / published | 1.07 to 1.36 for the four chamber detectors, 0.46 to 0.93 for the others |
| Big Void in the same two images | **0.41 (H1) and 0.49 (H2) of a gallery-sized void.** Its true cross-section is unknown, so this may be a smaller void or a model that is too optimistic for thin voids |
| Big Void particles in the outside telescopes | model 132 and 103, published 141 ± 28 and 167 ± 45 |
| Simulated tunnel with noise and grey-scale clipping | returns 0.97 ± 0.04 |
| Other scattering models, 40 spirals | worst upper limit 0.22 at 12 mrad, 0.31 at 20, 0.43 at 30, 0.30 for the default |
| Detectors moved by 0.7 m, 40 spirals | largest amplitude 0.21, against 0.19 |

**A false alarm.** With an earlier, simpler blur of 12 mrad, the first exploratory scan showed a 5 to 6 sigma tunnel on the east face at 60 to 66 m. It came from the rim of the H2 image, where the west side brightens in the same way and gave its own 4.6 to 4.9 sigma. The rim was then removed. `KEEP_RIM=1` before a command puts it back. This choice was made after seeing the data. [PROTOCOL.md](PROTOCOL.md) lists the original rules and every later change.

## Limits

- This uses a published picture, not the recorded tracks. The raw data are held by the ScanPyramids team.
- The team's own correction for the known structure is already in the image. An error in it could hide or create a faint line.
- Detector positions are read from a figure and are good to perhaps half a metre.
- Scattering is one simplified blur for all directions, not a full simulation. If the Big Void row means that thin voids are weaker than modelled by a factor of two, the spiral exclusion would no longer hold for the smallest tunnel.
- H1 and H2 are 3 m apart. They are not independent views of the same tunnel.

**What would settle it:** the same line search by the ScanPyramids team on the full data, including the film detectors and the outside telescopes, and a detector placed to see below 70 m.

## Reproduce

```sh
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python fetch.py
.venv/bin/python scatter.py     # angular blur
.venv/bin/python validate.py    # model against published numbers
.venv/bin/python step1.py       # known rooms in the image
.venv/bin/python step2.py       # fixed search
.venv/bin/python stress.py      # injections, offsets, scattering
.venv/bin/python scan.py        # exploratory scans, about 10 CPU minutes
.venv/bin/python summary.py
.venv/bin/python figure.py
```

Random cases use fixed seeds.

**Rights:** the source paper's arXiv licence does not allow redistribution, so its figure is not stored here. The first two panels of `img/result.png` are new plots of values derived from it, after filtering. Credit for the measurement belongs to the ScanPyramids team, who have not reviewed or endorsed this.

**AI assistance:** Claude, an AI model by Anthropic, had the idea, wrote the code and this report, and ran the checks. A separate AI review found the scattering too weak and the single-tunnel claim too strong in the first version; both were corrected. No physicist has reviewed it.

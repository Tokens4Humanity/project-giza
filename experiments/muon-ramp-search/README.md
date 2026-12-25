# Is an open internal ramp visible in the published muon data?

**Status: provisional, exploratory, needs human review.** Claim label: Demonstrated (analytical, within the stated bounds). Builds on [issue #22](https://github.com/Tokens4Humanity/project-giza/issues/22) and HYP-C.

![Published data, the same data with a tunnel added, and the share of positions ruled out](img/result.png)

## Result

**No open tunnel of 2.0 × 2.5 m or larger was found, and a continuous spiral reaching the upper pyramid is ruled out within this model.** The data are the images published by the ScanPyramids team in 2017. They were not used for this question before, as far as a short search shows.

| Search | Outcome |
|---|---|
| 240 spirals at 7% grade, rules fixed first | All ruled out. Largest upper limit: 0.21 of the expected signal |
| 14,400 spirals, 4 to 10% grade, 3 to 19 m behind the face (exploratory) | All ruled out. Largest upper limit: 0.32 |
| Any single straight tunnel along one face, 75 to 90 m up (exploratory) | 81 to 100% of positions ruled out, by face and height |
| Strongest excess | 4.0 to 4.1 sigma, against 3.9 to 4.0 in controls with impossible orientations. Not a detection |

"Ruled out" means the fitted signal plus two errors is below half of what the tunnel would give.

**What this does not say**
- **Nothing below about 70 m.** 86% of the pyramid's volume is below 71 m. A ramp that stopped there is untouched.
- **Nothing about filled ramps.** Fill close to the density of the masonry leaves almost no signal. The edge-ramp hypothesis (HYP-B, [Rosell Roig](https://arxiv.org/abs/2511.06112)) is not tested.
- A tunnel narrower than 2 m, broken into short pieces or following an irregular path could be missed.
- South face above 95 m: weak coverage, because the King's Chamber and the masked areas are in the way.

## Method

1. **Data.** Fig. 3 of [Morishima et al. 2017](https://arxiv.org/abs/1711.01576) shows the relative muon yield at two positions in the Queen's Chamber (KEK detectors H1 and H2). The arXiv source has these images without lossy compression, so the grey level converts back to yield, 0.8 to 1.4. `fetch.py` downloads the file. It is not copied here.
2. **Model.** Straight rays through an ideal pyramid, density 2.2 g/cm³, [Guan 2015](https://arxiv.org/abs/1509.06176) surface flux, mean energy loss, Gaussian blur for scattering.
3. **Fit.** For each tunnel, one amplitude A: 0 is no tunnel, 1 is the tunnel as modelled. Broad variation is removed from data and model alike. Known rooms, the Big Void, the detector's axes and the rim are masked.
4. **Errors.** Taken from the same tunnels turned to orientations no builder would use. They are 1.2 to 1.5 times the counting errors.

## Checks

| Check | Result |
|---|---|
| Grand Gallery and King's Chamber recovered from the published image | 0.93 (H1), 0.82 (H2) of the model, best at zero shift |
| Track totals, model / published | 1.07 to 1.36 for the four chamber detectors |
| Big Void particles in the outside telescopes | model 132 and 103, published 141 ± 28 and 167 ± 45 |
| Simulated tunnel with noise and grey-scale clipping | returns 0.98 ± 0.02 |
| Stronger scattering, blur 0.012 to 0.030 | worst upper limit rises from 0.19 to 0.37 |

**A false alarm.** The first exploratory scan showed a 5 to 6 sigma tunnel on the east face at 60 to 66 m. It came from the rim of the H2 image, where the west side brightens in the same way and gives its own 4.6 to 4.9 sigma. The rim was then removed. This choice was made after seeing the data. [PROTOCOL.md](PROTOCOL.md) lists the original rules and every later change.

## Limits

- This uses a published picture, not the recorded tracks. The raw data are held by the ScanPyramids team.
- The team's own correction for the known structure is already in the image. An error in it could hide or create a faint line.
- Detector positions are read from a figure and are good to perhaps half a metre.
- Scattering is a fixed blur, not a full simulation.
- H1 and H2 are 3 m apart. They are not independent views of the same tunnel.

**What would settle it:** the same line search by the ScanPyramids team on the full data, including the film detectors and the outside telescopes, and a detector placed to see below 70 m.

## Reproduce

```sh
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python fetch.py
.venv/bin/python validate.py    # model against published numbers
.venv/bin/python step1.py       # known rooms in the image
.venv/bin/python step2.py       # fixed search
.venv/bin/python stress.py      # injections, offsets, scattering
.venv/bin/python scan.py        # exploratory scans, about 10 CPU minutes
.venv/bin/python summary.py
.venv/bin/python figure.py
```

Random cases use fixed seeds.

**AI assistance:** Claude, an AI model by Anthropic, had the idea, wrote the code and this report, and ran the checks. No physicist has reviewed it.

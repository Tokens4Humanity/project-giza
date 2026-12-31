# A diffusion model that proposes hidden tunnels for the muon images: rules fixed before any sample was drawn

Written 2026-12-29. At this point the grid, the templates of the cells and the generator of random interiors existed (`common.py`). No diffusion model had been trained and no reconstruction of any image, simulated or real, had been made.

**Question.** If a diffusion model trained on simulated interiors is asked for hidden tunnels that agree with the published muon images, does it find the tunnels that are there, and does it invent tunnels that are not?

**State.** A grid of cells 10 m behind the four faces, 50 to 110 m high: 24 rows of 2.5 m, 16 columns on each face that span its width at that height, 64 columns around the pyramid. A cell holds the share of a 2.0 x 2.5 m open tunnel present in it, from 0 to 1. Other depths, sizes and shapes are outside this test.

**Images.** For each cell, the template of `muon-ramp-search` in H1 and H2, with its blur, high-pass and masks, rim removed. An image is the sum of the cells times their templates. Simulated noise is `stress.pseudo`: counting noise per channel, clipped to the published grey scale. Before sampling, the visibility of an interior is the size of its image in units of the error of each bin (the weights of the ramp search).

**Prior.** Random interiors of two kinds: spirals at 4 to 10% that turn the corners, and straight runs or sections on one face at -10 to 10%. One or two per interior. 30% of interiors are empty. Switchbacks, ramps that zigzag up one face, are never shown in training.

**Model.** A denoising diffusion model on the 24 x 64 grid, 200 steps, a small convolutional network that wraps around the pyramid, trained on fresh random interiors on a CPU.

**Sampler.** Diffusion posterior sampling (Chung et al. 2022) with the linear image model and a Gaussian error from the weights. Its step size is chosen once on a tuning set of 20 visible interiors of the trained kinds (seeds 1000 to 1019), from the values 0.1, 0.3, 1 and 3, as the one with the highest share of true cells found minus the share of claimed cells that are false. Then it is frozen. Tests use seeds from 2000.

**Reading a result.** 16 samples per image. A cell is claimed in a sample when its value is above 0.5. A claimed tunnel is a connected group of 4 or more claimed cells. The answer for an image is the share of samples that claim each cell; a cell is found when that share is above one half.

**Baseline.** A reconstruction with no learned prior: non-negative least squares with a sparsity penalty, its penalty and threshold chosen on the same tuning set by the same score.

**Tests, 40 images each**

- **T0, gate.** Interiors of the trained kinds whose image is at least 8 errors in size. Pass if, on average, at least half of the true cells that carry signal (cell visibility 1 or more) are found. If it fails, the sampler does not work and nothing below is interpreted.
- **T1, invented tunnels.** Images with noise only. Result: the share of samples with at least one claimed tunnel. Verdict "invents tunnels" if that share is above 5%. Reported next to the same share for samples drawn with no image at all.
- **T2, a kind it never saw.** Switchbacks on the north or east face whose image is at least 8 errors in size. Result as in T0. Verdict "finds an unseen kind" if at least half of the true cells that carry signal are found.
- **T3, where the image says nothing.** Interiors whose image is below 1 error in size. Result: the share of true cells found, and the share of samples with a claimed tunnel, against the no-image share of T1. Expected: nothing found, and claims equal to the no-image share.
- **T4, the published images.** 64 samples given panels c and d of Fig. 3 of Morishima et al. 2017, with the error widened by 1.55, the largest ratio of control error to counting error in the ramp search. Repeated with the rim kept, where the ramp search met a false alarm. Result: the claimed tunnels and where they are.

**What may be said about the pyramid.** Nothing, unless T0 passes and T1 is at or below 5%. Even then a claimed tunnel is only a candidate for the template fit of `muon-ramp-search`, whose exclusions stand.

**Not covered.** Filled ramps, voids away from the 10 m shell, other detectors, errors of the ray model itself.

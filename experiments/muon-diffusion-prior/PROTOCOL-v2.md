# Second version: the answer is the agreement of the samples. Written 2026-12-29, after the first version was run and before any run of this one

The first version failed its own test T1: on images of noise only, 32% of single samples held a tunnel. Its results also showed that no cell was claimed by more than half of the 16 samples of any noise image. That was seen after the fact and was not the criterion. This version makes it the criterion and tests it on new images. Everything not named here is as in `PROTOCOL.md`. No hash by a third party proves when this file was written.

**Answer.** For an image, a cell is claimed when more than half of the 16 samples claim it. A claimed tunnel is a connected group of 4 or more claimed cells in that answer. Single samples are never read.

**Step size.** The first version chose 3, the largest value tried. Before any test of this version, 10 and 30 are tried on the same tuning set (seeds 1000 to 1019, 8 samples an image, as the first version did), and the best of all five values is frozen.

**New images.** Test seeds are those of the first version plus 4000. 40 images a test, 16 samples an image.

- **T0, gate.** As before. Pass if at least half of the true cells that carry signal are in the answers.
- **T1, invented tunnels.** Noise only. Verdict "invents tunnels" if more than 2 of the 40 answers hold a claimed tunnel. Also reported: answers with any claimed cell.
- **T2, a kind it never saw.** As before, reported with the same rule of one half.
- **T5, noise as loud as the real images.** The real images scatter more than the simulated noise: 1.58 against 0.61 in the units of the first version, a ratio of 1.61 in error. Images of noise only are multiplied by 1.61, and the sampler is told that the error is 1.61 times wider. Verdict as in T1. This is the test that says whether an answer on the real images could be trusted not to be invented.
- **T4, the published images.** 64 samples, error widened by 1.61, with and without the rim. A cell is claimed when more than half of the 64 samples claim it.

**What may be said about the pyramid.** Nothing, unless T0 passes and both T1 and T5 stay at or below 2 of 40. Even then, a claimed tunnel is a candidate for the template fit of `muon-ramp-search`, whose exclusions stand. The model of the real images is still not tested: an error of the ray model is read as signal.

**Known limits carried over.** The baseline is tuned on a coarse grid and its threshold is at the edge of that grid. The weights of the bins are not the inverse variance of the simulated noise.

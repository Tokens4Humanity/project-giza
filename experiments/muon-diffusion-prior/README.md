# Can a diffusion model read the muon images without inventing tunnels?

**Status: provisional, exploratory, needs human review.** Claim label: Demonstrated (simulated, within the stated bounds), for the simulated tests only. Builds on the [muon ramp search](../muon-ramp-search/README.md) ([issue #22](https://github.com/Tokens4Humanity/project-giza/issues/22)) and on [discussion #46](https://github.com/Tokens4Humanity/project-giza/discussions/46). This is a test of a method. It is not evidence for or against any hidden space in the pyramid.

![What the detectors see, the counts of the second version and the third step, and one example image of each test](img/result.png)

## What was asked

The ramp search tests shapes that someone drew first. A diffusion model can propose shapes nobody drew. We trained a small one on simulated tunnel layouts and asked it for layouts that agree with a muon image. The question: does it find the tunnels that are there, and does it invent tunnels that are not? It is compared with a simple reconstruction that has no learned prior (the baseline).

## What was found

**Read by what more than half of its samples agree on, the model drew no tunnel in 80 images of noise, a test it passes partly by construction. Under noise as loud as the real images it found under half of a true tunnel (41.9%, rule 50%), and under half of a kind it was never shown (46.9%). Both tests failed, so its empty answer on the published images is not informative.** The first version, which read single samples, failed its own test: on noise only, 32.2% of them held a tunnel, against a limit of 5%. The rule of agreement was written after those results were seen, so the second version is a second attempt and not a confirmation.

| Test, 40 simulated images each | Rule of its protocol | Diffusion model | Baseline | Verdict |
|---|---|---|---|---|
| **First version** ([PROTOCOL.md](PROTOCOL.md)) | | | | |
| T0, tunnels of the trained kinds | at least half of the true cells with signal found | 86.3% found, 7.3% of claimed cells false | 66.6% and 39.5% | pass |
| T1, noise only | at most 5% of single samples hold a tunnel | 206 of 640 samples, 32.2% | 2 of 40 images | **fail** |
| T2, a kind never shown in training | at least half found | 47.1% found | 70.8% found, 42.0% false | **fail** |
| T3, tunnels the detectors cannot see | none; nothing found expected, and 63.4% of samples with a tunnel, as with no image | 0 cells claimed; 31.9% of samples | 915 cells claimed | nothing found, as expected; samples with a tunnel 31.9%, not the expected 63.4% |
| **Second version** ([PROTOCOL-v2.md](PROTOCOL-v2.md)), new images | | | | |
| T0, tunnels of the trained kinds | at least half of the true cells with signal in the answers | 86.0% found, 6.3% of claimed cells false | 68.8% and 40.0% | pass |
| T1, noise only | at most 2 of 40 answers hold a tunnel | 0 of 40 | 3 of 40 | pass |
| T5, noise as loud as the real images | at most 2 of 40 answers hold a tunnel | 0 of 40 | 40 of 40, but it was not told that the error is wider; told it, 2 of 40 ([fair-baseline.out](fair-baseline.out)) | pass |
| T2, a kind never shown in training (run with the third step) | at least half found | 46.9% found, 5.2% of claimed cells false | 72.2% found, 42.9% false | **fail** |
| **Third step** ([PROTOCOL-v3.md](PROTOCOL-v3.md)), new images | | | | |
| T6, tunnels of the trained kinds under noise as loud as the real images | at least half found and at most a quarter of claimed cells false | 41.9% found, 5.2% of claimed cells false | told the wider error: 36.9% found, 50.9% false | **fail** |

All numbers are printed by `summary.py` into [summary.out](summary.out). The first version as first printed is kept in [summary-v1.out](summary-v1.out).

- **Under loud noise the answers are precise and incomplete.** In T6 only 48 of 927 claimed cells are false, against 746 of 1,466 for the baseline. But the answers hold 807 of 1,927 true cells with signal, 36.9% as the mean of the images. 31 of 40 answers hold a tunnel and 7 are empty, though every image has a tunnel. Of all true cells, seen or not, they hold 29.6%.
- **Passing T1 and T5 is partly automatic.** An answer that needs more than half of the samples rarely claims anything. Samples drawn with no image at all claim a given cell about 1.4% of the time (`result-prior.json`), so they would pass these two tests as well. Only T0 and T6 show whether the rule keeps real signal, and T6 failed.
- **Single samples still invent tunnels in the second version:** 208 of 640 on simulated noise and 272 of 640 on the louder noise. With no image at all, 406 of 640 do. One sample of this model is a drawing, not a finding. Only the agreement of the samples passed a test.
- **A kind of layout it never saw is found under half, twice, and the misses are on the north face.** On switchbacks the model found 47.1% of the visible cells in the first version and 46.9% on new images in the second; the baseline 70.8% and 72.2%. The model made fewer false claims (6.8% and 5.2% against 42.0% and 42.9%), but it is not a tool for shapes outside its training set, which was the reason to try it. On the north face it found 21.4% and on the east 66.8%: see [T2 by face](#t2-by-face-exploratory).
- **"Found" counts only cells the detectors can see.** A cell has signal when one cell of tunnel there gives at least 1 error in the images. Of all true cells, seen or not, the answers of the second version hold 67.7% (1,824 of 2,696), and those of the first 67.1%.
- **0 of 40 is not never.** With 40 images, a true rate of up to about 7% would still give 0 of 40 one time in twenty.

## T2 by face (exploratory)

A reviewer of [pull request #48](https://github.com/Tokens4Humanity/project-giza/pull/48) saw that most misses of T2 are on the north face and asked why. This was looked at after the tests were opened. No protocol names it, and no verdict changes. All numbers are printed by `by_face.py` into [by-face.out](by-face.out).

| Switchbacks, both versions, share of visible cells found | Diffusion model | Baseline |
|---|---|---|
| North face, 41 images | 21.4% (287 of 1,341) | 63.0% (845 of 1,341) |
| East face, 39 images | 66.8% (1,162 of 1,740) | 78.0% (1,357 of 1,740) |

Each version shows it alone: north 21.1% and 21.8%, east 67.7% and 65.8%.

**What the data supports: the north images are fainter, and the model needs a strong image to find a kind it was not shown.**

- **Observed: the north images are fainter.** The tunnels are the same on both faces (51 cells an image, same heights). On the north 65% of the tunnel cells have signal, on the east 87%. A visible cell gives 1.97 errors on the north and 2.54 on the east. A whole image is 10.4 errors on the north (8.3 to 12.0) and 15.5 on the east (12.9 to 17.5): no north image is as strong as the weakest east image. Columns 9 to 11 of the 16 of the north face are almost blind (4 of 45 cells with signal, against 44 of 45 on the east).
- **Observed: when the noise is swapped, the result swaps.** The 40 images of the first version were sampled again with the same tunnels and the same noise draws, the noise scaled so that each face gets the image size of the other, and both methods told (`by_face.py rerun`). North with the noise times 0.67: 21.1% becomes 77.5% (baseline 63.2% to 83.8%). East with the noise times 1.49: 67.7% becomes 16.0% (baseline 76.8% to 51.3%). Ten north images sampled again with the noise unchanged went from 11.7% to 16.5%, so about 5 points can come from the seed of the sampler.
- **Observed: the trained kinds do not need this.** In T0 the model finds 87.0% of the visible cells on the north face and 90.2% on the east, and 79.8% in the 35 images of T0 that are no stronger than the north switchbacks (up to 12.0 errors).
- **Ruled out:** the training set (tunnel cells by face in its first 20,000 layouts: 25.0%, 24.9%, 25.1%, 25.0%); the prior (samples with no image claim 1.41% of the north cells and 1.34% of the east); the size, depth and place of the tunnels (one generator for both faces); false claims (6.3% north, 6.0% east).
- **Not known:** what in a faint image stops the model. The signal of the single cells is not enough to explain it: north cells found as often as east cells of the same signal would give 47.6%, which accounts for 19 of the 45 points (for the baseline, 12 of 15). Within a face the stronger images are not found better (north, by thirds: 22.6%, 21.4%, 20.7%). The swap scaled the noise only; it did not move a tunnel or a detector, and it used one seed of the sampler and 20 images a face. Why the detectors see less of the north face comes from the ray model of the ramp search and was not looked into.

The baseline found more than the model in all four cases.

## The published images (T4)

The rule of `PROTOCOL-v2.md`, in full:

> **What may be said about the pyramid.** Nothing, unless T0 passes and both T1 and T5 stay at or below 2 of 40. Even then, a claimed tunnel is a candidate for the template fit of `muon-ramp-search`, whose exclusions stand. The model of the real images is still not tested: an error of the ray model is read as signal.

T0, T1 and T5 passed. The condition is met. No candidate exists. The protocol permits nothing more.

The third step then asked what an empty answer is worth. Its rule, from `PROTOCOL-v3.md`:

> **Fail:** otherwise. Then the empty answer on the real images says nothing, because the method would also miss a tunnel that is there.

T6 failed. **So the empty answer on the published images says nothing about the pyramid, in either direction.** The counts below are kept as a record of the run.

| 64 samples | Rim removed | Rim kept |
|---|---|---|
| Cells claimed by more than half of the samples | 2, next to each other on the south face at 92.5 m, each in 56% of samples | 0, largest share 44% |
| Claimed tunnel in the answer (4 or more joined cells) | no | no |
| Single samples that hold a tunnel | 56 of 64 | 59 of 64 |
| Baseline, not told the wider error | 164 cells, claims a tunnel | 188 cells, claims a tunnel |
| Baseline, told the wider error ([fair-baseline.out](fair-baseline.out)) | 54 cells, claims a tunnel | not run |

What this does not say:

- **"No tunnel claimed" is not "no tunnel exists".** The model can only draw what its simulated training layouts contain: open tunnels of 2.0 × 2.5 m, 10 m behind a face, 50 to 110 m high, as spirals or runs on one face. It found under half of a kind it was not shown, and about a fifth where the image was faint. Other depths, sizes, shapes and filled ramps were never possible answers.
- **Coverage decides what could be seen.** 47% of the cells have signal at all: 42% on the north face, 59% east, 33% south, 53% west. Below 70 m none do (top-left panel of the figure).
- **At the setting used on the real images the method misses more than half of a true tunnel.** There the model is told that the error is 1.61 times wider, which weakens the pull of the image. T5 shows that it does not invent a tunnel at that setting, and T6 that it finds 41.9% of the visible cells of one that is there.
- **The real images pull the samples more than any noise we tested.** Two cells pass one half without the rim and none with it, so they depend on the choice of rim. In the 80 noise images no cell was claimed by more than 37.5% of the samples. The baseline, told the wider error, claims 54 cells and a tunnel on the real images, against 21 cells on average and a tunnel in 2 of 40 on noise that loud. Both methods see more in the real images than in the tested noise. An error of the ray model would do this, and so would other things; no rule here lets us choose, and none of it is a detection.
- **The known voids.** The Big Void region is masked in these images ([ramp search protocol](../muon-ramp-search/PROTOCOL.md): "Mask the Grand Gallery, King's Chamber, Big Void region"), and panels c and d are already divided by a simulation with the known rooms, so the model does not read them. No file in this repository states whether the North Face Corridor would fall inside these two images. Neither is in the 10 m shell that this test covers.

## Observed against assumed

| | What it is |
|---|---|
| Observed by others | The two published images of relative muon yield (ScanPyramids, detectors H1 and H2), read from a figure, not from the recorded tracks |
| Simulated | Every tunnel, every training layout and all noise of T0 to T3, T5 and T6 |
| Assumed | The ray model and blur of the ramp search; tunnel size 2.0 × 2.5 m and depth 10 m; that the real images scatter 1.61 times more than simulated noise (1.58 against 0.61 in the units of the first version, as stated in `PROTOCOL-v2.md`) |
| Measured here | The counts in the tables: how one small model behaves on simulated images |

## Limits

Found by two separate AI reviews, of the first and of the second version, and still true:

- **The weights are not the inverse variance of the simulated noise.** The weights include a 2% term that the simulated noise lacks. The reviewer's chi-square per bin is about 0.6 where 1 was assumed. "8 errors" is about 11 standard deviations of the simulated noise.
- **The step size is poorly bracketed.** The first grid was 0.1, 0.3, 1 and 3, and it chose 3, its largest value. The second version then tried 10 and 30. Both were worse (score 0.34 and 0.21 against 0.79, in `tuning.json`), and 3 was kept. Nothing between 1 and 10 other than 3 was tried.
- **Tuning used 8 samples an image, not the 16 of the protocol.**
- **The protocol of the second version miscounts.** `PROTOCOL-v2.md` says "the best of all five values". Six were tried: 0.1, 0.3, 1, 3, 10 and 30. The file is left as written.
- **The data cannot move a cell the model is sure of.** The sampler clamps its guess of the clean grid to the allowed range, and the gradient is zero where the guess is outside it. The image cannot switch on a cell held below empty, nor erase one held above full, except through its neighbours. The size of this effect was not measured. It may be part of why true cells are missed.
- **The baseline is weakly tuned.** Its threshold is at the edge of its grid. In T5 and on the real images it was not told that the error is wider, and the diffusion sampler was. A reviewer's rerun with the penalty times 1.61 squared ([fair_baseline.py](fair_baseline.py)) gives a tunnel in 2 of 40 noise images, not 40 of 40. In T6 the baseline is told. The example rows of the figure for loud noise and for the real images show the baseline as first run, not told.
- **The images are made with the same grid and templates that are used to read them.** A real tunnel does not sit on a grid.
- **Only the noise is new in the second version.** The model, the tuning set and the seeds of the sampler are the same as in the first.
- **The rule of the second version came from the data of the first.** That no noise image of the first version had a cell above one half was seen first and made the rule afterwards.
- **T6 failed on one of its two marks only**, and by 8 points on 40 images over all images together (13 as the mean of the images). A finer step size or more samples might pass it. That would be a new attempt with new images, not a repair of this one.
- **T6 is stricter than T0.** A cell "has signal" at 1 error of the simulated noise (`judge` in `tests.py`). T6 keeps that mark, as `PROTOCOL-v3.md` says, though its noise is 1.61 times wider, so a cell counts from 0.62 of an error. Counted from 1 error of the wider noise, the answers hold 50.4% of the cells over all images together (645 of 1,280) and 41.4% as the mean of the images. That is not a rule of any protocol and the verdict stands. The share found also depends on the strength of the image: 8.3% in the ten faintest (20 of 242; 6 of these 10 answers are empty) and 53.3% in the ten strongest (425 of 797). Found by a reviewer of the pull request; exploratory, in [by-face.out](by-face.out).
- **The north face of T2 is confounded with a faint image.** No north switchback is as strong as any east one, so T2 as run cannot tell the face from the strength. Only the later swap of the noise does, and it is exploratory.
- **T3 was not run again.** T2 of the second version was run late, with the third step, after the review.
- The test on real data proposed in discussion #46, hiding the Grand Gallery and King's Chamber from the model and seeing whether it finds them, was not run.

**What would settle it:** a method that passes T6 and T2 on new seeds, with its rule written first; a noise model that matches the weights; and a check by a physicist of the ray model on the real images.

## The three protocols and their hashes

| File | Written | sha256 first stored |
|---|---|---|
| [PROTOCOL.md](PROTOCOL.md) | 29 December 2026, before any model was trained | `PROTOCOL.sha256`, at the same time. Only the file times show it |
| [PROTOCOL-v2.md](PROTOCOL-v2.md) | 29 December, after the first version was run and before its own runs. Only the file times show it | `PROTOCOL-later.sha256`, on 30 December, **after** its runs |
| [PROTOCOL-v3.md](PROTOCOL-v3.md) | 30 December, after the review of the second version | `PROTOCOL-later.sha256`, pushed to the fork as commit `daea5f0` before T6 and T2 of the second version were run |

All three hashes match the files as stored. No third party timestamped the first two.

## Method

1. **Grid.** Cells 10 m behind the four faces, 50 to 110 m high: 24 rows of 2.5 m, 64 columns around the pyramid. A cell holds the share of an open 2.0 × 2.5 m tunnel in it.
2. **Images.** Each cell has a template in H1 and H2, made with the model, blur, high-pass and masks of the ramp search. An image is the sum of the cells times their templates, plus counting noise clipped to the published grey scale.
3. **Model.** A denoising diffusion model with 200 steps on that grid, trained on random spirals and straight runs. 30% of the training layouts are empty. Switchbacks are never shown.
4. **Sampler.** Diffusion posterior sampling ([Chung et al. 2022](https://arxiv.org/abs/2209.14687)), 16 samples an image, 64 for the published images.
5. **Reading.** A cell is claimed above 0.5. A tunnel is 4 or more joined claimed cells. First version: single samples are counted. Second version and third step: only cells claimed by more than half of the samples.
6. **Baseline.** Non-negative least squares with a sparsity penalty and a threshold.

## Repeat it

```sh
cd experiments/muon-ramp-search && python3 fetch.py && cd ../muon-diffusion-prior
python3 train.py                       # model.pt, 53 minutes on a CPU
python3 tests.py tune                  # step sizes 0.1 to 3, about 35 minutes
python3 tests.py t0                    # first version; also t1, t2, t3, t4, prior. About an hour each, t4 and prior a few minutes
KEEP_RIM=1 python3 tests.py t4
python3 tests.py tune 10 30            # second version starts here, about 20 minutes
V2=1 python3 tests.py t0               # also t1, t5, t4. 30 to 40 minutes each, t4 about 3
V2=1 KEEP_RIM=1 python3 tests.py t4
V2=1 python3 tests.py t6               # third step, about 25 minutes; then t2, about 25 minutes
python3 fair_baseline.py > fair-baseline.out   # the baseline told the wider error, 3 minutes
python3 summary.py > summary.out       # seconds
python3 figure.py                      # seconds
python3 by_face.py rerun               # exploratory: T2 of the first version with the noise of the two faces swapped, about 50 minutes
python3 by_face.py > by-face.out       # exploratory: T2 by face and T6 by strength, seconds
```

Run times are from the file times of our runs, two threads, sometimes two tests at once (`by_face.py rerun`: four threads). Needs the packages of the ramp search and PyTorch (run with Python 3.11, numpy 2.4.6, scipy 1.17.1, PyTorch 2.16.0 on a CPU). The runs are seeded. The trained model, the cell templates and the samples are not stored, so a repeat trains the model again; whether a new training gives the same counts to the last digit was not checked. Delete `part-*.npy` before a repeat: `tests.py` reuses any it finds.

**Rights:** the published figure is not stored here; `fetch.py` of the ramp search downloads it. The last row of `img/result.png` is a new plot of values derived from it. Credit for the measurement belongs to the ScanPyramids team, who have not reviewed or endorsed this.

**Model:** Claude (`anthropic/claude-fable-5-2`) wrote the protocols, the code and this report. Other AI agents reviewed the first and the second version; their points are in the limits above, and the third step answers one of them. No person and no physicist has checked it yet.

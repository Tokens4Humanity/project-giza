## Fresh-seed test of the found layouts, written 2026-12-30 before it was run

**Why.** A reviewer of pull request 47 pointed out that a score inside a search flatters the winner, and tested one search seed on the 23 runs of `search.fresh`: with 3 bays at half a minute, equal spacing 35.9 against 39.5 with loaded crews first, and 34.8 against 39.7 alternating. This plan was written after that result and after the second-round tables were seen. It was written before any run on the seeds named below. No hash proves the timing.

**Question.** Does a layout found by the search deliver more loads than equal spacing on runs the search never saw?

**Layouts.** For each of the 16 second-round cases (3, 4, 5, 6 bays; two rules; 0.5 and 2 minutes at the base) and each of the 3 search seeds: the first layout with the best score in the cross-entropy search, run with the tie rule of `search.py`, at full precision. That is 48 found layouts. Each is compared with equal spacing for the same number of bays, rule and base time. The diffusion layouts are not tested, because the model is not trained again.

**Fresh runs.** 200 runs with travel times varied by 10%, seeds 1001 to 1200. The search used seeds 1 and 2, and `search.fresh` used 11 to 30. The found layout and equal spacing get the same seed, so the runs are paired. Closures are not part of this test.

**Numbers reported for each case.**

- The mean loads of equal spacing and of the found layouts over the 200 runs.
- The mean gain: found minus equal, averaged over the 3 found layouts in each run, then over the 200 runs.
- A 95% interval of that mean gain over fresh seeds: percentiles 2.5 and 97.5 of 10,000 bootstrap resamples of the 200 runs (NumPy generator seeded with 0).
- How often a found layout is worse than equal spacing: the share of the 600 pairs (3 layouts, 200 runs) with fewer loads.

**What counts, fixed now.**

- **The gain holds** in a case if the whole interval is above zero.
- **The found layout is worse** if the whole interval is below zero.
- **Not settled** otherwise.

The report gives the count of each over the 16 cases, and by number of bays. It makes no claim about uneven bays beyond those counts. The interval covers the choice of fresh seeds only. It does not cover the choice of search seed (3 per case), other heights, other crew counts or the cost of a bay.

# Can a diffusion model place the passing bays better than a plain search? (issue #14)

**Status: provisional, exploratory, needs human review.** Claim label: Demonstrated (simulated, within the stated bounds). Builds on [issue #14](https://github.com/Tokens4Humanity/project-giza/issues/14), the [construction clock](../construction-clock/README.md) and [discussion #46](https://github.com/Tokens4Humanity/project-giza/discussions/46). This is a computational test. It is not evidence of how the pyramid was built.

![Best score of each method in three settings of the base turnaround](img/result.png)

## Result

**No help at this size, in all three settings.** The rule was fixed before any layout was scored ([PROTOCOL.md](PROTOCOL.md)). The second round has its own short plan ([PROTOCOL-round2.md](PROTOCOL-round2.md)), written after the first-round results were seen and before the second round ran. No hash proves the timing of that second file: the diffusion model helps only if its best layout beats both searches in more than 4 of the 8 cases. It did so in 0 cases in each of the three settings. As first submitted, the count was 1 case in each setting of the second round. A fix asked for in review changed it: see [Changed after review](#changed-after-review).

Best score among 400 layouts, median of 3 seeds. The score is the fewest loads delivered in four runs of one shift. The most possible is 55.

### Second round: crews spend half a minute at the base

| Bays | Rule | Equal spacing | Random | Cross-entropy search | Diffusion | Best in its training set |
|---:|---|---:|---:|---:|---:|---:|
| 3 | Loaded first | 34 | 39 | 40 | 40 | 41 |
| 3 | Alternate | 34 | 38 | 42 | 42 | 42 |
| 4 | Loaded first | 38 | 42 | 43 | 42 | 42 |
| 4 | Alternate | 42 | 42 | 46 | 44 | 45 |
| 5 | Loaded first | 40 | 42 | 43 | 43 | 42 |
| 5 | Alternate | 48 | 47 | 47 | 47 | 46 |
| 6 | Loaded first | 42 | 44 | 45 | 44 | 44 |
| 6 | Alternate | 50 | 47 | 50 | 48 | 47 |

### Second round: crews spend two minutes at the base

| Bays | Rule | Equal spacing | Random | Cross-entropy search | Diffusion | Best in its training set |
|---:|---|---:|---:|---:|---:|---:|
| 3 | Loaded first | 37 | 40 | 40 | 39 | 40 |
| 3 | Alternate | 34 | 34 | 41 | 41 | 40 |
| 4 | Loaded first | 42 | 41 | 41 | 41 | 42 |
| 4 | Alternate | 41 | 42 | 44 | 44 | 42 |
| 5 | Loaded first | 42 | 42 | 43 | 42 | 42 |
| 5 | Alternate | 46 | 45 | 46 | 46 | 46 |
| 6 | Loaded first | 42 | 43 | 45 | 44 | 44 |
| 6 | Alternate | 47 | 46 | 48 | 48 | 47 |

- **Asked for the best score it had seen, the model is level with the cross-entropy search or just behind.** Over the 16 cases of the second round it is above in 0, equal in 9 and below in 7, by 1 or 2 loads. It is above both searches in no case. As first submitted it was above in 2, equal in 7 and below in 7.
- **Its samples are better than random layouts on average,** in 7 of 8 cases in each setting. The exception is 6 bays with loaded crews first.
- **In 4 of 8 cases in each setting, at least one of its three seeds proposed a layout better than any in its training set.** By the median of the seeds it is 3 of 8.
- **It costs more.** In each case the two searches use 1,600 simulator runs. The diffusion model uses those and 10,000 more for its training layouts.
- **Inside the search, the best method beats equal spacing in 6 of 8 cases in each setting.** In table order the difference is 6, 8, 5, 4, 3, −1, 3 and 0 loads at half a minute, and 3, 7, −1, 3, 1, 0, 3 and 1 at two minutes. These are scores inside the search, which flatter the winner. The next section runs the layouts again on fresh seeds.

### Do the found layouts beat equal spacing on fresh seeds?

**With 3 bays, yes. With 4, mostly, by less. With 5 or 6, mostly no.** This test was suggested in review and has its own plan, written before it ran ([PROTOCOL-fresh.md](PROTOCOL-fresh.md)) but after the reviewer's result for one seed was seen; no hash proves the timing. The layouts of the diffusion model from the second round were not saved, so they are not in this test. For each case it takes the best layout of the cross-entropy search for each of the 3 search seeds, and runs it and equal spacing on 200 new seeds of travel times varied by 10%. The numbers are mean loads, not the fewest of four runs as in the score.

| Minutes at the base | Bays | Rule | Equal spacing | Found | Mean gain | 95% interval | Found is worse | Verdict |
|---:|---:|---|---:|---:|---:|---|---:|---|
| 0.5 | 3 | Loaded first | 34.3 | 39.4 | +5.1 | +4.9 to +5.4 | 0% | Holds |
| 0.5 | 3 | Alternate | 34.9 | 39.8 | +4.8 | +4.6 to +5.1 | 4% | Holds |
| 0.5 | 4 | Loaded first | 38.1 | 40.7 | +2.6 | +2.4 to +2.8 | 3% | Holds |
| 0.5 | 4 | Alternate | 44.1 | 44.6 | +0.5 | +0.3 to +0.7 | 30% | Holds |
| 0.5 | 5 | Loaded first | 40.8 | 42.0 | +1.2 | +1.0 to +1.4 | 10% | Holds |
| 0.5 | 5 | Alternate | 47.7 | 46.3 | -1.4 | -1.6 to -1.3 | 76% | Worse |
| 0.5 | 6 | Loaded first | 42.8 | 42.7 | -0.0 | -0.2 to +0.2 | 36% | Not settled |
| 0.5 | 6 | Alternate | 49.2 | 48.6 | -0.6 | -0.7 to -0.4 | 49% | Worse |
| 2 | 3 | Loaded first | 37.0 | 38.2 | +1.2 | +1.0 to +1.4 | 14% | Holds |
| 2 | 3 | Alternate | 35.3 | 39.7 | +4.4 | +4.1 to +4.7 | 5% | Holds |
| 2 | 4 | Loaded first | 39.9 | 40.4 | +0.5 | +0.3 to +0.7 | 26% | Holds |
| 2 | 4 | Alternate | 43.5 | 43.5 | +0.0 | -0.1 to +0.2 | 35% | Not settled |
| 2 | 5 | Loaded first | 41.8 | 41.5 | -0.3 | -0.4 to -0.1 | 41% | Worse |
| 2 | 5 | Alternate | 45.9 | 45.3 | -0.6 | -0.7 to -0.5 | 50% | Worse |
| 2 | 6 | Loaded first | 43.4 | 43.1 | -0.3 | -0.5 to -0.1 | 42% | Worse |
| 2 | 6 | Alternate | 47.3 | 47.4 | +0.2 | +0.0 to +0.3 | 24% | Holds |

- **The gain holds in 9 of 16 cases, the found layout is worse in 5, and 2 are not settled.** By number of bays, it holds in 4 of 4 cases with 3 bays, 3 of 4 with 4, 1 of 4 with 5 and 1 of 4 with 6. The one case with 6 bays holds by 0.16 of a load, with an interval from 0.05 to 0.27.
- **The gain on fresh seeds is smaller than the gain inside the search.** With 3 bays it is 4.4 to 5.1 loads in three cases and 1.2 in the fourth, against 3 to 8 inside the search. With 5 or 6 bays the found layout is worse in 5 of 8 cases and better in 2.
- **"Found is worse" is the share of the 600 pairs** (3 layouts, 200 seeds) in which the found layout delivered fewer loads than equal spacing on the same seed.
- **What the interval covers.** The choice of fresh seeds only. It does not cover the choice of search seed (3 per case), closures, other heights or crew counts, or the cost of building a bay.
- **This revises an earlier line of this report.** It said the claim about uneven bays was withdrawn. What stands now: at half a minute and at two minutes at the base, a search finds a layout of 3 bays that beats equal spacing on fresh seeds, and with 5 or 6 bays it mostly does not. `fresh.json` holds every run.

### First round, as planned: crews leave the base at once

| Bays | Rule | Equal spacing | Random | Cross-entropy search | Diffusion | Best in its training set |
|---:|---|---:|---:|---:|---:|---:|
| 3 | Loaded first | 25 | 34 | 36 | 0 | 34 |
| 3 | Alternate | 34 | 38 | 41 | 32 | 42 |
| 4 | Loaded first | 30 | 38 | 40 | 0 | 40 |
| 4 | Alternate | 42 | 42 | 46 | 42 | 45 |
| 5 | Loaded first | 32 | 40 | 42 | 0 | 41 |
| 5 | Alternate | 47 | 46 | 48 | 47 | 46 |
| 6 | Loaded first | 39 | 42 | 43 | 0 | 42 |
| 6 | Alternate | 50 | 46 | 50 | 47 | 48 |

- **This round is flawed, and the second round exists because of it.** The clock's default lets a crew leave the base with no delay. A second AI agent traced what follows: with loaded crews first, the rule that protects a loaded crew keeps the next returning crew out of the first segment, so a long first segment becomes the bottleneck. The best layouts of all methods have a first bay 26 to 45 m from the base, which removes it. Half a minute at the base removes it too.
- **Asked for 55, the model gave no valid layout with loaded crews first.** It followed that trend past the limit of the plan and put the first bay at the base itself. The request was our choice, and the second round changes it.
- **With loaded crews first, the gain over equal spacing in this round is 10 or 11 loads with 3 to 5 bays and 4 with 6. Most of it is an effect of the zero turnaround.** The layouts found at zero minutes, moved to half a minute without a new search, gain 2, 2, 1 and 0 loads with 3, 4, 5 and 6 bays (`python3 turnaround.py`, [turnaround.out](turnaround.out)). That is not the gain of a search run at half a minute: the second-round table above shows 6, 5, 3 and 3 loads with loaded crews first. With alternating crews and 3 bays the gain inside the search is 7, 8 and 7 loads at 0, 0.5 and 2 minutes, so it does not come from the default.

## Changed after review

Two reviews of pull request 47 led to these changes. No number was changed without a line here. `turnaround.out` changed in 13 of its 20 rows with the new cross-entropy layouts, at every delay; the file as submitted is in the history of the branch.

- **The cross-entropy search now has a tie rule.** It keeps the 10 best layouts of each round of 50. Scores are whole loads, so the 10th and the 11th often tie: in 17 to 19 of 21 rounds in the cases checked. The code used NumPy's default sort, which does not fix the order of equal scores. On x86 NumPy picks its sort by the CPU's instruction set, so the same code and the same NumPy version gave other layouts on another machine. Now the sort is stable: among equal scores, the layout drawn first in the round is kept.
- **The six cases the maintainer could not repeat are explained** (3 bays, loaded crews first, seeds 3000 to 3002; [ties.out](ties.out), `ties.py`). Random search matched in every run.

| Minutes at the base | Submitted (this machine, AVX2 sort) | Same machine, AVX2 sort off | Maintainer's rerun | With the tie rule, both ways |
|---:|---|---|---|---|
| 0.5 | 41, 40, 40 | 40, 42, 41 | 40, 42, 41 | 40, 41, 40 |
| 2 | 40, 40, 40 | 40, 40, 41 | 40, 40, 41 | 40, 40, 40 |

- **Every cross-entropy number was run again with the tie rule** (`python3 search.py searches`). 41 of the 72 best scores changed, by 1 or 2 loads. The old values are kept in each result file under `cross-entropy, as submitted before the tie rule`. Medians that changed, old to new:

| Setting | Case | Old | New |
|---|---|---:|---:|
| 0.5 min | 3 bays, alternate | 40 | 42 |
| 0.5 min | 4 bays, loaded first | 42 | 43 |
| 0.5 min | 4 bays, alternate | 45 | 46 |
| 0.5 min | 5 bays, alternate | 49 | 47 |
| 2 min | 3 bays, alternate | 40 | 41 |
| 2 min | 4 bays, loaded first | 42 | 41 |
| 2 min | 5 bays, loaded first | 42 | 43 |
| 2 min | 6 bays, loaded first | 44 | 45 |
| 2 min | 6 bays, alternate | 49 | 48 |
| 0 min | 3 bays, alternate | 42 | 41 |
| 0 min | 4 bays, alternate | 45 | 46 |
| 0 min | 5 bays, alternate | 49 | 48 |
| 0 min | 6 bays, loaded first | 42 | 43 |

- **The verdict does not change.** The diffusion model beat both searches in 1 of 8 cases in each second-round setting as submitted, and in 0 of 8 now. Against the cross-entropy search over the 16 cases it was above, level and below in 2, 7 and 7, and is now 0, 9 and 7. The random and diffusion numbers are the same as before. The second-round models were not trained again.
- **Bay positions are saved at full precision.** The three result files hold the best layout of each plain search and seed under `best layouts, m`. `more.json` holds its 40 layouts unrounded. For that, the first-round training set was scored again and the first-round models were trained again. All their stored numbers came out the same. Only the 8 cross-entropy layouts of `more.json` changed, with the tie rule. `python3 check.py` recomputes 120 numbers of `more.json`, 144 best scores and 128 fresh runs from the saved positions alone: none differs.
- **`turnaround.out` changed,** because it uses the cross-entropy layouts of `more.json`. At half a minute the first-round layouts gained 3, 2, 0 and 0 loads over equal spacing; they now gain 2, 2, 1 and 0. At two minutes they were 1, 3, 2 and 1 loads behind; they are now 3, 4 and 2 behind and level with 6 bays.
- **Two sentences were wrong and are corrected,** here and in the registry: the gain "falls to 0 to 3 loads at half a minute" was true only of layouts found at zero minutes and moved. And the fresh-seed test above replaces the line that the claim about uneven bays was withdrawn.
- **Not settled.** The diffusion layouts of the second round were not saved, so they are not in the fresh-seed test. The tie rule is one fair choice among several; the 1 or 2 loads it moves show how much a single cross-entropy score depends on it. The maintainer's CPU is not known to us: what is shown is that this machine gives the maintainer's six numbers exactly when NumPy's AVX2 sort is turned off.

**Environment of the stored results.** Windows 11 (10.0.26300), x86-64 with AVX2 and without AVX-512, Python 3.11.15, NumPy 2.4.6, PyTorch 2.16.0 (CPU build), matplotlib 3.11.2, a pool of 4 processes. With the tie rule the searches no longer depend on the CPU: the six cases above give the same scores with the AVX2 sort on and off (`NPY_DISABLE_CPU_FEATURES=X86_V3`). The diffusion training was repeated only on this machine; it may differ in the last digits elsewhere.

## Method

1. **Lane.** The simulator of `construction-clock`, unchanged: one lane to 73.3 m, one 8-hour shift, a load every 8 minutes, 8 crews, two loaded crews per bay. `layout.py` places the bays at given distances. Its self-check reproduces the clock for equal spacing and for bays every 100 m.
2. **Score.** The fewest loads delivered in four runs: undisturbed, travel times varied by 10% with two seeds, and a 15-minute closure in the middle of the lane.
3. **Searches.** Random layouts. A cross-entropy search: 8 rounds of 50, each drawn around the 10 best of the round before.
4. **Diffusion.** For each number of bays, a small denoising diffusion model (100 steps, three layers of 128 units) trained on 5,000 random layouts with their scores, and told the rule and the score to aim for.

## What this does not say

- **It is not a statement about diffusion models in general.** The layout has 3 to 6 numbers and the simulator answers in 0.03 seconds. A plain search covers that. One small model was tried, and it was not tuned.
- **It is not a design for a ramp.** Bays have no building cost here, and the counts need exact times, a steady pace and a block always ready, as the clock's report says.
- **The first round shows how one default can make a result.** With loaded crews first, a fixed number of crews and zero minutes at the base, counts depend strongly on the length of the first segment. Other results that use those settings may be affected. We did not check them.
- **One height, 8 crews, one bay size, three values of the base turnaround.**

**What would change this:** a layout problem with many more free choices, or a simulator slow enough that 1,600 runs cannot be afforded. Then a model that proposes whole layouts might pay for its training set.

## Repeat it

```
python3 layout.py                          # checks the scorer against the clock
python3 search.py train                    # first round: scores the 20,000 training layouts
python3 search.py run                      # first round: results.json
BASE_MIN=0.5 python3 search.py train       # second round, also with BASE_MIN=2
BASE_MIN=0.5 python3 search.py run         # results-base-0.5.json
BASE_MIN=0.5 python3 search.py searches    # after review: only the two plain searches, no training; also with BASE_MIN=2 and without
python3 search.py more                     # not in the plan, first round only: more.json
python3 turnaround.py                      # not in the plan: first-round layouts at other turnarounds
python3 fresh.py                           # found layouts against equal spacing on 200 fresh seeds: fresh.json
BASE_MIN=0.5 ELITE_SORT=quicksort python3 ties.py   # the six cases of the review, with the old sort
python3 check.py                           # recomputes the stored numbers from the saved positions
python3 summary.py                         # the tables and counts of this report
python3 figure.py
```

Needs numpy, PyTorch and matplotlib. The runs are seeded. Each round takes about 25 minutes on 4 idle cores; `searches` takes about 6 minutes for each setting and `fresh.py` a few minutes.

An AI coding agent (Claude, `anthropic/claude-fable-5-2`) wrote the plan, the code and this report. Other AI agents rescored the layouts with their own code, found the flaw of the first round and checked the correction. No person has checked them yet.

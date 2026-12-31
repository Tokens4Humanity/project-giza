# Can a diffusion model place the passing bays better than a plain search? Rules fixed before any layout was scored

Written 2026-12-29 for [issue 14](https://github.com/Tokens4Humanity/project-giza/issues/14). At this point only one uniform layout had been run, to time the simulator of `construction-clock`.

**Question.** Issue 14 asks how return traffic limits the hauling lane. The tests so far place the bays at equal spacing. If the bays may go anywhere, does a diffusion model trained on simulated layouts propose better layouts than a plain search with the same number of simulator runs?

**Lane.** The lane of `construction-clock` to 73.3 m, one 8-hour shift, a load every 8 minutes, 8 crews, two loaded crews per bay. A layout is the positions of K bays along the lane, at least 25 m apart and 25 m from each end. K is 3, 4, 5 or 6. The rule is loaded priority or alternating. That makes 8 cases.

**Score of a layout.** The fewest loads delivered in four runs: undisturbed; travel times varied by 10% with seeds 1 and 2; and a 15-minute closure, from minute 120, of the segment that holds the middle of the lane. The most a layout can score is 55.

**Methods, 400 layouts scored in each case**

- **Random.** Bay positions drawn at random.
- **Cross-entropy search.** 8 rounds of 50. Each round draws positions around the 10 best of the round before.
- **Diffusion.** One small denoising diffusion model for each K, trained on 5,000 random layouts with their scores, half for each rule. It is asked for layouts that score 55. A sample that breaks the 25 m rule scores zero.
- **Reference.** Equal spacing with the same K.

Each method is repeated with 3 seeds. The figure for a case is the median of the best score over the seeds.

**Verdict, fixed now.** "Diffusion helps" only if both hold: its figure is above both the random and the cross-entropy figure in more than 4 of the 8 cases, and in at least one case it proposes a layout that scores above the best layout of its own training set. Otherwise: "no help at this size".

**Also reported whatever the verdict:** simulator runs used by each method, with the training set counted; the mean score of the diffusion samples against the mean of random layouts; and whether any method beats equal spacing with the same K.

**Not covered.** Bays of other capacities, other heights, more crews, the cost of building a bay, and any layout feature the simulator does not have.

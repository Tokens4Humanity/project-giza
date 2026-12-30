# Whole build: one ledger from the first day to the last (issue #14)

**Question.** Can one event log account for every stone, worker, tool, delay and dismantling task over a 20-year scenario? Can the pyramid then be finished in 20 years?

**Answer.** One log can. Twenty years is possible, but narrow, and mostly for one way up. We drew 500 sets of plausible inputs and ran five ways up on each. In 73 sets at least one was finished in 20 years. In 72 of those it was a ramp for the lower part, then levers up the faces.

**Who can use it.** Anyone with an idea of how the pyramid was built. Open `web/build.html`, choose a way up, change the numbers and see what stops the work.

**What to do differently.** Do not judge a ramp by its hauling rate alone. Count the ramp itself, the walk back and the corners. And time two loaded sleds at one corner: with 40,000 people and the best layout, that one unknown moves the wrapping ramp from 10 to 37 sets in 100, and the edge ramps from 1 to 17. A brief search found no trial that measured it.

**Status: provisional, needs human review.** Claim label: Demonstrated (simulated, under stated assumptions). A schedule that works on paper is not evidence that it happened. The shares below describe what we do not know. They are not chances.

![A straight ramp in year 16 of the replay](img/replay.png)

## Results

Years from the first day of clearing to the day the last ramp is gone and the last face is dressed.

| Way up | 8 in 10 draws | Middle | Done in 20 years, of 500 | Best layout and 40,000 people, of 100 |
|---|---:|---:|---:|---:|
| Straight ramp | 30 to 99 | 50 | 3 | 35 |
| Wrapping ramp | 29 to over 100 | 49 | 4 | 10 |
| Recessed edge ramps | 28 to 55 | 39 | 1 | 1 |
| Internal ramp | 59 to over 100 | 84 | 0 | 0 |
| Ramp, then levers | 18 to 49 | 28 | 72 | 75 |

The last column was added after the first results. Lanes, boats and crews were choices, so a random layout is unfair. It takes the best of a few layouts for each draw.

**Where each one breaks**

- **Straight ramp: its own ramp.** It needs 2.5 to 6.3 million m³ of fill in 8 of 10 draws, about as much as the pyramid or more. Without building and removing it, the middle case drops from 48 to 27 years (first 100 draws). Above 80 m the work mostly waits for the ramp.
- **Wrapping ramp: room.** More people do not help. The number of ramps that wind up together explains two thirds of the spread.
- **Recessed edge ramps: room, then corners.** Three lanes go up and one comes down. At the hours and pace of the published study, without the wait at corners, the ledger gives 19 years, against 13.8 to 20.6 published for work on site. With the wait it gives 27.
- **Internal ramp: the walk back.** One narrow passage serves both directions, with room to pass only at corners. It is the way up that loses most to return traffic: 81 years with it, 59 without.
- **Levers: people below, room on top.** The size of the roster explains a third of the spread. In the last 40 m the terrace is too small for more setting teams.

![Years for each way up, and what stops the work at each height](img/results.png)

**What leaving things out hides.** Middle years for the first 100 draws:

| Way up | Complete | No return walk | No ramp work | No clearing or finishing | None of these |
|---|---:|---:|---:|---:|---:|
| Straight ramp | 48 | 47 | 27 | 42 | 26 |
| Wrapping ramp | 43 | 42 | 42 | 42 | 41 |
| Recessed edge ramps | 38 | 31 | 38 | 38 | 31 |
| Internal ramp | 81 | 59 | 81 | 81 | 58 |
| Ramp, then levers | 28 | 27 | 27 | 27 | 26 |

**How many people.** With levers, some roster of up to 100,000 finished in 20 years in 27 of 100 draws. For the straight ramp it was 4. For the other three, none. With the lanes as drawn, more people soon stop helping.

**An order?** Levers were fastest in 403 of 500 draws and the internal ramp slowest in 392. The middle three trade places with the roster, the number of ramps and the corner wait. We give them no order.

## Checks

| Check, fixed in the [plan](PLAN.md) | Result |
|---|---|
| Separate audit of the postings | 100 full ledgers, 36 million postings, no mismatch |
| Bay limits of the return-traffic test | 109.6 m and 206.5 m, repeated |
| Its 42 verdicts | 42 of 42 |
| Lifting work in `docs/04-lift.md` | Within 1% of 2.121 TJ |
| Second model, no days or stocks | Middle difference 1.6%. Within 25% in 98.9% of 2,268 pairs |
| Voyages against Merer's log | Predicted 3.5 to 9.3 days, middle 5.4. Logged 5.4. Not blind, and the range is wide |
| Rock cut at Giza against the quarry | **Too much.** 3.1 to 4.1 million m³. The quarry is missing 2.76 million |
| No return walk is never slower | **Failed by a day.** 4 of 500 runs were about one day slower |
| No boats | Never finishes |
| A changed posting | Caught: a lost block, a skipped stage, a crew counted twice |

We also repeated the arithmetic of the edge ramp paper: 12.4 years for our 2.04 million blocks at its pace, against 13.67 for 2.3 million.

## How it works

`twin/whole/engine.js` moves whole blocks one day at a time. Each movement is a posting: day, from, to, item, quantity. Blocks keep their order, so any block can be traced from quarry to course.

1. The roster is split each day into 13 jobs, plus food and care, ill or hurt, resting and no work.
2. Work is pulled from the top. Setting goes first, then hauling up, then the tracks from the quarry, then cutting. Stone waits in the quarry, the yard and on the terrace, up to a limit.
3. A course cannot start before the ramp reaches it. Fill comes from quarry waste. If that runs out, it is dug.
4. A ramp takes as many teams as fit with 15 m between them. A turning sled holds the corner. On a shared lane a team must climb one segment, and another come down, before the next starts.
5. Where a team in line no longer fits on one side, near 123 m, every proposal finishes with levers.
6. Casing comes by boat from Tura and granite by barge from Aswan, in the flood season.
7. Roof beams go up a straight ramp if it is high enough. If not, they ride up on the terrace, course by course.
8. Ramps are removed and the casing is dressed from the top down.

The 56 inputs, with range, source and label, are in [inputs.json](inputs.json). Fixed values are at the top of the engine, with their sources. Course heights come from Petrie, through `twin/model.js`.

## Reproduce

```sh
cd twin && npm ci --ignore-scripts && cd ..
node twin/test-whole.js                      # all checks, about 10 seconds
node experiments/whole-build/study.mjs 500   # 500 draws, about 10 minutes
node experiments/whole-build/study.mjs extra # best layouts and audits, about 6 minutes
node experiments/whole-build/summary.mjs     # results.json, the tables and the page
```

Seed 4500. A full second run gave identical files. `runs.csv` has every main run and `variants.csv` every other run.

## Limits

- **The winner is the least tested.** Lifting about two million tonnes by lever up the faces rests on one modern trial of a 2.5-tonne block. The faces would need steps to stand on while the casing goes up. Lifts six times slower moved the middle case from 28 to 33 years on 40 draws (`study.mjs levers`). Many lines work at once. Whether they can work at once is not known.
- Labor for shaping, setting, dressing, placing fill and removing it has no measured value. The ranges are wide and assumed. So are the life of a sledge and a rope.
- Too much rock is cut. The waste share, or the rock left inside the pyramid, may be wrong. Less cutting would help every way up.
- Inputs are drawn independently. Real ones were linked.
- The straight ramp gets its own tracks for fill. That is generous.
- The internal ramp is one layout, after Houdin. The straight ramp is one shape.
- Left out: temples, causeway, smaller pyramids, boat pits, the subterranean chamber, housing and farming. A shared workforce for those would add time.
- Timber for levers, cribbing and tracks is not counted. Sledges, rope, copper and water are.
- The second model has the same author. It can share the same mistakes.

## Changes from the plan

- Before the first run, granite voyages were widened from 3 to 15 a season to 5 to 40. The narrow range alone would have fixed the answer.
- The rules were debugged on middle values and on draws 1000 to 1023, which are not in the results. The second model was compared there first. One rule in it, the spacing of fill sledges, was corrected then.
- "Best layout" and the corner question were added after the results.
- One leave-out run for the wrapping ramp never finished because of a bug. It was fixed and only those runs were repeated.

## Credit

Rules and numbers come from this repository's [return-traffic](../return-traffic/README.md), [construction clock](../construction-clock/README.md), [bedrock](../bedrock-makespan/README.md), [Merer](../merer-logbook/README.md) and [lane tools](../lane-tools/README.md) studies. The five ways up follow earlier authors: Rosell Roig (edge ramps), Houdin through Brier (internal ramp), Hodges (levers), and the wrapping and straight ramps in `docs/10-ramps.md`. Course heights: Petrie 1883. Voyages: Tallet 2017. Quarry: Ancient Egypt Research Associates. Quarry labor: Burgos and Laroze 2020. Hauling and labor: De Haan 2009.

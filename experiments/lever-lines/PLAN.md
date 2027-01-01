# Plan, written before any run

**Question.** The [whole-build ledger](../whole-build/README.md) finds that a ramp followed by levers finishes more often than any other way up. It also calls levers the least tested way. Can the lever lines stand on the faces, and does their lead survive once they are charged for the room, the waiting and the stones they need left out?

**Seen before this plan.** The published whole-build results. One quick look at geometry: a square block rests with its middle on the step on about 7% of the courses above the handover (middle of 500 draws). No whole-build run has been made with the rules below.

## What the published ledger leaves out

1. Hodges moved his block 190 mm sideways in 20 s, as reported by De Haan 2009, p. 6. The ledger charges those 20 s for each 813 mm of rise. At Khufu's slope that rise needs 640 mm sideways.
2. A step is only as deep as the course is high times R/H (115.15/146.6 = 0.785). A block needs its center of mass over the step.
3. The face length for one line is a drawn number, not tied to the block or the levers.
4. Crews climb with their block and the ledger charges no walk back down.
5. Every lift takes its average time. In a line with no room to wait, one slow lift stops the lines below it.
6. Casing is set with its course, on the same faces that the levers use as stairs.

## Rules to test

`k = R/H`. All rules apply to every proposal wherever it uses levers, including the top of the ramps. The published ranges and draws stay as they are.

- **Sideways (S).** Each lift moves `k × rise` sideways at 190 mm per 20 s. Vertical time stays 200 s per 813 mm, times max(1, mass / 2.5 t). The sideways time gets the same mass factor.
- **Stages (G).** From the handover upward, courses are grouped into the fewest that make a step of depth `k × (sum of rises) ≥ b / 2 + margin`, with `b = sqrt(footprint)`, a square block. One stage is one lift, one sideways move and one reset. A last group that is too shallow joins the one below. A line needs `b + 2 × reach` of face, with a lever team at each end. This replaces the drawn `leverSpace`. Lines stand on half the perimeter, as published.
- **Return (D).** The crew of eight walks back down the stairs at 1 m of height every `walk` seconds.
- **Uneven lifts (U).** Each stage time is multiplied by an independent lognormal factor with mean 1 and coefficient of variation `spread`. A block can only move up when the stage above is empty. A crew stays with its block. The long-run interval between blocks replaces the slowest stage, and the average time from first lift to last, waiting included, replaces the sum. New blocks enter as soon as the first stage is free.
- **Open faces (O).** On the two lever faces, above the point where levers take over, casing is left out, and so is core behind it where a stage has more than one course. For a course in a stage the missing strip is `k × (rises of the courses above it in the same stage)` deep along the two faces. These stones are set last, from the top down. Each is lifted up the remaining stages. Setting room is one team for each line.

New inputs, drawn from their own stream with seed 4501. All are assumed. No measured value was found.

| Input | Range | Scale |
|---|---|---|
| margin | 0.05 to 0.15 m | linear |
| reach | 1 to 3 m at each end | linear |
| walk | 3 to 6 s per metre of height | linear |
| spread | 0.1 to 0.6 | linear |

## Runs

All 500 published draws, seed 4500, five proposals each.

1. Published rules. Must repeat `../whole-build/runs.csv` exactly.
2. Rules added one at a time in this order: S, SG, SGD, SGDU, SGDUO. The last is called **full**.
3. Full without each rule in turn, on the first 100 draws, ramp then levers only.
4. Two other ways to run the lines, with full rules, all 500 draws, ramp then levers only:
   - **Over the ramp.** Lines only across the width of the ramp at the handover. The published lines are spread over two faces and nothing says how stone reaches them along a narrow step.
   - **Human chain.** A crew stays at each stage and blocks pass from hand to hand, as De Haan describes. Every crew on the line is paid for the whole interval.
5. Timber standing on the faces at the busiest time: stages × lines × (levers + supports). Reported as a range, not charged.

## Outcomes and the rule for the verdict

Years as in the whole-build study. Counts of 500 at 20 and 27 years, middle draw, and the fastest proposal in each draw.

- **The lead survives** if, with full rules, ramp then levers is still the fastest in more than half of the 500 draws and finishes in 27 years in more draws than any other proposal.
- **The lead is lost** if neither holds. Otherwise it is **weakened**.
- The over-the-ramp and human-chain runs are reported beside the verdict and do not decide it.

## Checks and tolerances, fixed now

1. With no new rule the engine repeats all published years for 500 draws and five proposals.
2. The full ledger audit finds no mismatch with full rules, for ten draws and five proposals. Every stone is placed.
3. With `spread` zero, the interval equals the slowest stage and the time up the line equals the sum of the stages, when blocks enter at that interval. A line of one stage has an interval equal to its mean within 2%.
4. A separate Python program, written from this plan and not from the engine code, repeats stages, line counts, intervals and left-out stones for 20 draws at five heights. Stages and lines must match exactly. Intervals and times within 3%. Left-out volume within 1%.
5. The same program adds up years for all 500 draws without days. Middle difference at most 10%, and at least 90% of finished pairs within 25%.
6. Each of S, D and U must never make the middle draw faster. G can go either way, because fewer resets help.

## What would change my mind

- If the two programs disagree beyond the tolerance, no count is reported as a result.
- If leaving out one assumed input alone decides the verdict, say so first.
- If the lead survives, say so as plainly as if it did not.
- None of this can show what was done at Khufu. It tests whether one idea fits its own space.

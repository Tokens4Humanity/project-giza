# Plan, written before any run

**Question.** Can one event log account for every stone, worker, tool, delay and dismantling task over a 20-year scenario? If it can, which proposals still fit into 20 years when nothing is left out, and what stops them?

## The ledger

Every movement is one posting: day, from, to, quantity. Each block belongs to one course and one type. Stones pass each stage in order, so a block's number gives its date at every stage.

- Core stone: bedrock, quarry stock, base yard, terrace, placed.
- Casing: Tura, river bank, base yard, terrace, placed.
- Granite: Aswan, base yard, terrace, placed.
- Waste and ramp fill: quarry waste, ramp, removed. Fill beyond the waste is dug and charged.
- People: each day the roster is split into named tasks, absent, resting and idle. The parts add up to the roster.
- Sledges, rope, copper, water: made or fetched, in use, worn out. The labour is charged.

Rules: nothing moves faster than its crew or lane. A lift is hauled or levered and paid for. A course waits for its ramp. Returning crews use the lane or a return path. Crews on a terrace, ramp or quarry floor cannot exceed the room.

The clock runs from the first day of site clearing to the day the last temporary work is gone and the last face is dressed. Not included: temples, causeway, queens' pyramids, boat pits, the subterranean chamber, farming and food production outside the site.

## Five access proposals

Same draws, same first ramps, same grade, crews, yard and people. All must finish by levers where a sled team no longer fits on one side.

| Key | Proposal | Above the first ramps |
|---|---|---|
| straight | Straight external ramp | One ramp, 2 to 8 loaded lanes, raised with the building |
| wrap | Wrapping ramp | 1 to 4 ramps against the faces. Fewer as the sides shorten |
| edge | Recessed edge ramps (Rosell Roig) | Up to four recesses, three up and one down. The stones left out are placed at the end, from the top down |
| internal | Internal ramp (Houdin) | Straight ramp to the lower third, then one shared passage with corner openings |
| levers | Ramp, then levers | Straight ramp to the lower third, then lever lines on half the perimeter |

Beams go up a straight ramp if there is one at that height. Otherwise they ride up with the terrace, one course at a time, and must be on it before the first ramps close.

## Outcomes

1. Years from first to last day, and the share of draws at 20 years or less, for each proposal.
2. The smallest roster that finishes in 20 years, for a subset of draws.
3. The constraint that stopped more blocks from being set, for each day and each height.
4. The inputs that explain most of the spread: variance of the mean across ten equal bins of each input, divided by the total variance, with a shuffled control.
5. What leaving things out hides: the same draws without return traffic, without ramp building and removal, without site preparation and finishing.

500 draws for each proposal from `inputs.json`, seed 4500, independent across inputs. A run stops at 100 years and counts as more than 100. Draws describe our ignorance. A share of draws is not a probability that something happened.

## Checks and tolerances, fixed now

1. **Conservation.** A separate audit reads only the postings. No account may go below zero, and every total must balance, after each posting. Zero failures allowed.
2. **Two published results.** The lane rule must give the bay limits 109.6 m and 206.5 m within 0.1 m, and all 42 sustained or not verdicts of the return-traffic test.
3. **Energy.** With no rock, no mortar and 5.9 million t, lifting work must be within 1% of the 2.121 TJ in `docs/04-lift.md`.
4. **Second model.** A Python model that adds up courses with yearly averages, without days or stocks, is written from the description. For all five proposals together, the median difference in years must be at most 10%, and at least 90% of draws within 25%.
5. **Outside check, not tuned.** The voyage time is built from quarry distance, crew, sled and river. Compare it with Merer's log: 3 and 5 days between loaded departures, 27 days for 5 deliveries. It passes if 5.4 days lies in the middle 80% of the predicted range. I have already seen Merer's numbers. No input was chosen to match them, but this is not a blind test.
6. **Second outside check.** Rock cut at Giza against the 2.76 million m³ missing from the quarry (AERA). Reported without a pass mark.
7. **Break it.** No return traffic must never be slower. More people must not make the median slower. No boats must never finish. A changed posting must fail the audit.

## What would change my mind

- If the two models disagree beyond the tolerance, no share of draws is reported as a result.
- If one unmeasured input decides the order of the proposals, no order is given.
- If every proposal passes in most draws, the clock does not tell them apart. Say so.
- If all fail, look first for a mistake in the shared rules.

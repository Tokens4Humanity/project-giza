# Construction clock: one hauling lane, one shift (issue #14)

**Status: provisional, needs human review.** Claim label: Demonstrated (simulated, within the stated bounds). This is a computational test. It is not evidence of how the pyramid was built, and it gives no duration for the whole build.

[The twin notes](../../docs/15-twin.md) say the construction clock is still missing, and ask for one that allows simultaneous tasks and records why each waited. This experiment supplies that for the smallest useful case: one lane to 73.3 m, over one 8-hour shift. It also cross-checks the [return-traffic test](../return-traffic/README.md).

## Results

**Read the counts of 55 loads and eight crews as a best case.** They need exact times, a steady 0.30 m/s, no fatigue and a block always ready. [Under stress](#under-stress) shows how quickly they fall.

1. **The published verdicts hold.** All 42 cases agree on whether the interval is sustained. Departures, deliveries and returns match exactly in 39. The other three differ by one returned crew.
2. **The bay limit holds.** The simulated threshold is 109.61 m at 8 minutes and 206.54 m at 15 minutes. The formula with a 5 s margin gives 109.62 m and 206.54 m.
3. **With a fixed number of crews, wide bay spacing slows the lane but does not stop it.** At 150 m the published case, with unlimited crews, returns nobody. With 8 crews, 29 loads arrive instead of 55: once no crew is left at the base, the lane clears and crews can descend.
4. **Eight crews is a minimum with no slack.** Under loaded priority, bays at 100 m, seven crews deliver 34 loads and eight deliver 55. A 15-minute closure cuts eight crews to 38–46 loads, depending on where and when it falls. Twelve crews absorb the same closure in all 48 placements.
5. **The priority rule matters as much as the crew count.** If crews alternate instead, eight crews deliver 54–55 loads with that same closure.

Loads delivered in one shift, out of 60 dispatched. At most 55 can arrive before the shift ends.

| Bay spacing | Rule | 6 crews | 7 | 8 | 12 | 16 |
|---|---|---:|---:|---:|---:|---:|
| 100 m | Loaded priority | 31 | 34 | 55 | 55 | 55 |
| 100 m | Alternating | 44 | 51 | 55 | 55 | 55 |
| 150 m | Loaded priority | 27 | 29 | 29 | 31 | 33 |
| 150 m | Alternating | 40 | 46 | 46 | 42 | 42 |
| No bays | Loaded priority | 13 | 14 | 15 | 18 | 21 |
| No bays | Alternating | 42 | 13 | 13 | 13 | 13 |

The last row is not an error. Six crews are few enough that all go up before the first comes down, so they travel as a convoy. With seven, a crew is still waiting at the base and the rule switches to one up, one down. Convoys need room at the summit for the whole group, which is not costed here.

Loads delivered with 8 crews, bays at 100 m and one closed segment. Each range covers 48 placements: 8 segments and 6 start times.

| Closure | Loaded priority | Alternating |
|---|---:|---:|
| 15 min | 38–46 | 54–55 |
| 30 min | 36–45 | 53–54 |
| 60 min | 34–43 | 49–51 |

## Which assumptions matter

`sensitivity.py` changes one of five assumed inputs at a time and tries 1 to 24 crews. With bays at 100 m and loaded priority, the fewest crews that deliver all 55 loads are:

| Input | Values tried | Fewest crews |
|---|---|---|
| Summit turnaround | 0–5, 6–10, 15–20, 30 min | 8, 9, 10, 12 |
| Base turnaround | 0, 1–5, 10–15, 20, 30 min | 8, 9, 10, 11, 12 |
| Crew gap | 5–80 m | 8 throughout |
| Returning crews per bay | 1–4 | 8 throughout |
| Loaded crews per bay | 1–4 | 8 throughout |

The two turnarounds set how many crews are needed. They never lower the ceiling of 55, because these runs let any number of crews unload or load at once. The next section limits unloading. The other three have no effect at 100 m while the lane runs undisturbed.

With one 15-minute closure they can matter. Twelve crews under loaded priority still deliver 55 in all 48 placements at the base values, but the minimum falls to 43 with room for one loaded crew per bay, and to 44 with an 80 m gap. With bays at 150 m, several inputs change the totals and more crews do not always help, so those rows should not be read as trends. Inputs were not varied together.

## Limited space at the summit

`summit.py` limits how many crews can unload at once, with bays at 100 m and 6 to 24 crews. The figures count loads **unloaded** by the end of the shift, not loads that reached the summit. This table is for 12 crews under loaded priority with no room to queue at the summit, so a loaded crew waits in the last bay until a place is reserved for it.

| Summit turnaround | 1 place | 2 | 3 | 4 | No limit |
|---|---:|---:|---:|---:|---:|
| 5 min | 55 | 55 | 55 | 55 | 55 |
| 8 min | 39 | 54 | 54 | 54 | 54 |
| 10 min | 34 | 54 | 54 | 54 | 54 |
| 15 min | 25 | 44 | 54 | 54 | 54 |
| 20 min | 20 | 36 | 53 | 53 | 53 |
| 30 min | 13 | 26 | 35 | 52 | 52 |

- **Too few places set a ceiling that extra crews cannot lift.** At 10 minutes, one place unloads at most 43 loads even with 24 crews and unlimited room to queue.
- **Room to queue helps.** For that same place, 12 crews unload 43 loads with unlimited room and 34 with none, because the queue then backs up onto the lane.
- **Rule of thumb:** with room to queue, the places needed are the turnaround divided by the dispatch interval, rounded up. Without room, an exact fit is not enough: at 8 minutes one place fails and two suffice.

Crews that have unloaded wait to descend without using a place. That is favorable, and the space they need is not counted.

## Setting the blocks

After unloading, a block can now go to a setting team. If every team is busy it waits on the working level, and when that space is full the crew keeps its unloading place. `setting.py` varies the time per block, the number of teams and the waiting space.

**No measured time for setting an ordinary core block was found.** The search was short and mostly online; Hodges's book was not consulted directly. The nearest figures cover other tasks:

| Source | Figure | What it is |
|---|---|---|
| Hodges, reported by [De Haan 2009](https://www.leatherandshoes.nl/wp-content/uploads/2020/12/De_Haan_2009_6_2.pdf), p. 6 | 2.5 t raised 813 mm in 200 s and moved 190 mm sideways in 20 s, by six people | Measured, secondhand. One lift, not a full setting |
| [NOVA, *This Old Pyramid*](https://www.pbs.org/wgbh/nova/transcripts/1915mpyramid.html) | One-ton block levered up one step in about two hours | Filmed first attempt at raising, not setting |
| De Haan 2009, p. 7 | 20 min to load and unload a sledge, fastening included | Assumption, called safe by its author |
| [Rosell Roig](https://arxiv.org/pdf/2511.06112), supplement | 10 min (5–15) for seating and wedging | Assumption for granite megaliths, not ordinary blocks |
| [Lehner, NOVA interview](https://www.pbs.org/wgbh/nova/article/who-built-the-pyramids/) | Four to six people can work on one block | Observation from the NOVA build. Limits speeding up by adding people |

The runs therefore cover 5 to 120 minutes. With 12 hauling crews, 10 minutes to unload, two places, room for six waiting blocks and loaded priority:

| Time to set one block | Teams needed to keep up | Blocks set with those teams | With half the teams |
|---|---:|---:|---:|
| 10 min | 2 | 53 | 42 |
| 30 min | 4 | 50 | 28 |
| 60 min | 8 | 47 | 26 |
| 120 min | 16 | 39 | 24 |

- **The teams needed are the setting time divided by the dispatch interval, rounded up.** At 120 minutes that is 15; 16 is the nearest count tested.
- **Space to wait hides the problem but does not solve it.** With two teams at 30 minutes, 28 blocks are set whether there is room for none, six or any number.
- **Without enough teams the queue reaches the lane.** In that case only 37 loads reach the summit, against 55 with four teams.

Moving a block from the unloading place to its seat, trimming, mortar and leveling are all inside the single setting time. Any number of teams can work side by side.

## Under stress

`stress.py` adds slower sleds, fatigue, a quarry that must supply the lane, and times that vary. Cases with random times are run with 100 seeds and give the median. Bays are at 100 m unless stated. All rows, with the 10th and 90th percentiles, are in `stress.csv`.

| Input | Values | Basis |
|---|---|---|
| Loaded speed | 0.14–0.34 m/s | Calculated by [Ayrinhac 2016](https://www.jstage.jst.go.jp/article/trol/11/3/11_466/_article) for the Djehutihotep statue. [De Haan 2009](https://www.leatherandshoes.nl/wp-content/uploads/2020/12/De_Haan_2009_6_2.pdf), p. 7, calculates about 980 m/hour (0.27 m/s) for blocks. Neither is a timed haul |
| Fatigue and heat | Output about 20% lower after lunch and 17% lower in hour six, even when cool; further loss with heat | Measured by [Smallcombe et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9684271/): nine young men on a treadmill for six one-hour cycles |
| Quarry output | 0.05 or 0.071 blocks of 1 m³ per man-day | Estimated by [Burgos and Laroze 2020](https://web.ujaen.es/investiga/egiptologia/journalarchitecture/downloads/JAEA4/JAEA4_Burgos_Laroze.pdf), p. 92, from an extraction with copper chisels: a first block, and an open face |
| Quarry output, high | 0.26 blocks per man-day | Lehner's reduction of the NOVA result with steel tools, reported on the same page |
| Spread of trip times | 0–30% | **No measured value found.** Assumption |
| Time lost restarting a sled | 0–240 s | **No measured value found.** Used only to find a limit |

**Speed matters most.** Under loaded priority the lane keeps up at 0.267 m/s and fails at 0.265 m/s, where a segment no longer clears between departures. Loads delivered by 12 crews:

| Loaded speed | Loaded priority | Alternating | Loaded priority, bays 50 m | Alternating, bays 50 m |
|---|---:|---:|---:|---:|
| 0.14 m/s | 23 | 31 | 31 | 44 |
| 0.20 m/s | 30 | 43 | 41 | 53 |
| 0.27 m/s | 55 | 55 | 55 | 55 |
| 0.34 m/s | 56 | 56 | 56 | 56 |

**Eight crews need perfect timing.** Loads delivered when each trip is a little faster or slower than average:

| Spread | 8 crews, loaded priority | 12 crews, loaded priority | 8 crews, alternating | 12 crews, alternating |
|---|---:|---:|---:|---:|
| None | 55 | 55 | 55 | 55 |
| 5% | 41.5 | 50 | 53 | 55 |
| 10% | 42 | 50 | 50 | 55 |
| 20% | 41 | 49 | 46.5 | 54 |

The bay limit has no margin either. At 10% spread, 12 crews under loaded priority deliver 47 loads with bays at 109 m and 55 with bays at 75 m.

**Fatigue costs loads even in cool weather.** Loads delivered by 12 crews, by wet-bulb globe temperature (WBGT):

| Conditions | Loaded priority | Alternating |
|---|---:|---:|
| Cool | 45 | 53 |
| WBGT 25 °C | 32 | 48 |
| WBGT 30 °C | 27 | 36 |

**One lane needs about 845 to 1,200 quarry workers**, at 0.071 and 0.05 blocks per man-day. With blocks finished at random intervals and only one in stock, the median is still 55 loads but one run in ten delivers 46 or fewer. Eight blocks in stock raise that to 53. A stock delays a shortage; it does not cure one.

**Restarting a sled decides the priority rule.** At 10% spread, 12 crews that alternate deliver 55 loads if each restart loses up to a minute, 50 at two minutes and 42 at four. Loaded priority then delivers 49.

**Everything together.** Median blocks **set** in one shift, alternating:

| Case | 8 crews | 12 | 16 | 24 | 12, bays 50 m |
|---|---:|---:|---:|---:|---:|
| Favorable | 49 | 54 | 54 | 54 | 54 |
| Middle | 33 | 43 | 45 | 45 | 47.5 |
| Hard | 19 | 23.5 | 25 | 25 | 26 |

The favorable case uses 0.34 m/s, a block every 7 minutes and 10 minutes to set each. The middle case uses 0.27 m/s, cool-weather fatigue, a block every 8 minutes and 30 minutes to set. The hard case uses 0.20 m/s, fatigue at 25 °C, a block every 10 minutes and 60 minutes to set. The mixes are choices made here, not estimates of what happened; `MIXES` in `stress.py` lists every input.

How to read this section:

- Crews act on planned times and do not foresee delays. A faster crew cannot pass a slower one.
- Trip, unloading and setting times are lognormal with the stated mean. One draw covers a whole trip.
- Fatigue slows loaded hauling only. Hours seven and eight repeat hour six, and output is assumed to scale speed directly. No typical WBGT for Giza was found, so 25 and 30 °C are scenarios.
- Gaps between quarry blocks are exponential-like (standard deviation equal to the mean), as expected when many teams finish independently. This is an inference, not a measurement.

## A boundary case in the earlier script

In 9 of the 42 published cases, `return_traffic.py` lets a returning crew enter a segment at the instant a loaded crew stands exactly on its lower edge. The check for approaching crews uses `u.x < bottom`, so a crew at `bottom` counts as neither inside nor approaching. The two then share a segment.

Changing the comparison to `<=` in a scratch copy removed every overlap. **All 42 verdicts stayed the same**, and one returned count changed from 28 to 27 (73.3 m, 15 min, bays 150 m). The original file is not modified here.

The three one-crew differences above have another cause. At 15 minutes and 73.3 m, the first returning crew clears the 600 m mark, where the next loaded crew is due, with under 3 s to spare after the margin, which a 5 s time step cannot resolve. A turnaround of 5.05 minutes instead of 5 gives 28 returns in this model too.

## The math

Inputs: height 73.3 m, 10% grade, loaded speed 0.30 m/s, return speed 1.0 m/s, dispatch interval Δ = 480 s, summit turnaround 5 min, safety margin m = 5 s.

**Lane length**

$$L = 73.3\sqrt{101} \approx 736.7\ \text{m}$$

**Maximum bay spacing.** A loaded crew holds a segment of length $s$ for $s/v_{up}$. A returning crew must clear it before the next loaded crew arrives:

$$\frac{s}{v_{up}} + \frac{s}{v_{down}} + m < \Delta \quad\Rightarrow\quad s < \frac{\Delta - m}{1/v_{up} + 1/v_{down}} = \frac{475}{4.333} \approx 109.62\ \text{m}$$

Without the margin the limit is 110.77 m. The simulation gives 109.61 m.

**Minimum crews.** One round trip takes 40.9 min up, 5 min at the summit and 12.3 min down:

$$N \ge \left\lceil \frac{40.9 + 5 + 12.3}{8} \right\rceil = \lceil 7.3 \rceil = 8$$

This is a lower bound, because it ignores waiting. With 5 more minutes at the base it still gives 8, but the simulation needs 9.

**Most loads that can arrive in a 480-minute shift**

$$\left\lfloor \frac{480 - 40.9}{8} \right\rfloor + 1 = 55$$

The formulas do not cover waiting, a crew shortage or a closed segment. The simulation does.

## Method

Time jumps from one event to the next and is stored in whole milliseconds. The lane is a chain of segments joined by bays, and only one direction may use a segment at a time. There is no randomness.

- **Loaded priority:** a returning crew enters only if it can clear the segment before the next loaded crew is due, plus 5 s. A loaded crew held by a full summit is not due until a place frees.
- **Alternating:** when both directions wait, the segment goes to the direction that did not use it last. A crew yields only if the other has a free bay ahead. Loaded crews may therefore stop in bays.
- **Summit limits (optional):** a fixed number of crews unload at once, first come, first served. Queue room is unlimited or fixed. Crews on the last segment hold a reserved place.
- **Closure:** no crew may enter the segment. Crews already inside finish it.

| Input | Value | Basis |
|---|---|---|
| Grade, speeds, intervals | 10%, 0.30 m/s up, 1.0 m/s down, 8 or 15 min | `sprint/report.py`, `sprint/schedule.py` |
| Summit turnaround, crew gap, entry margin | 5 min, 20 m, 5 s | Assumptions kept from the return-traffic test |
| Returning crews per bay | 2 | Assumption kept from the return-traffic test |
| Loaded crews per bay | 2 | New assumption; unlimited in the comparison |
| Base turnaround | 0 min | New assumption; favorable |

With a 5-minute base turnaround, eight crews deliver only 39 loads under either rule and nine deliver 55. Unlimited loaded bays do not change the 150 m totals for 8, 9, 10, 12 or 16 crews.

## Event log

Each file in `logs/` holds the inputs, bay positions, totals and every event in order: `dispatch`, `enter`, `wait` with its reason, `deliver` (reached the summit), `unload` (took a place, only when places are limited), `return` (finished unloading), `home`, `close` and `open`. With setting teams, `set-start` and `set` follow each block. With a limited quarry, `block` marks a block ready at the base. Times are milliseconds from the start of the shift.

[`web/replay.html`](../../web/replay.html) reads the position of every crew from the log alone, so it can run forward or backward. The lane is the 10% ramp from `twin/analysis.js`, in the twin's coordinates. Markers are larger than scale, and set blocks take schematic positions.

## Limits

- One lane, one height and one shift, starting empty. Crews still on the lane at the end are not brought home.
- No crew size, corners or cost of bays. Quarry supply, fatigue and varying times appear only in the stress runs.
- Outside the stress runs, stopping and restarting a loaded sled costs nothing. That favors alternating priority and needs a source or a test.
- Closures are single and hypothetical, not based on a measured failure rate.

What would change these results: evidence that crews could pass anywhere on the lane, a timed haul on a comparable slope, a measured spread of trip times, a measured cost for restarting a sled, or a failed rerun.

## Reproduce

Python 3.12 or later, standard library only. From this directory:

```sh
python3 study.py --check
python3 sensitivity.py --check
python3 summit.py --check
python3 setting.py --check
python3 stress.py --check
python3 -m unittest test_clock
```

To watch any other case, write a log and open it with "Open a log" in `web/replay.html`. `python3 make_log.py --help` lists the inputs:

```sh
python3 make_log.py my-case.json --set 60 --teams 5
python3 make_log.py hot-day.json --speed 0.27 --heat 25 --vary 0.1 --supply 8 --vary-supply 1
```

Without `--check`, `study.py` rewrites `comparison.csv`, `extensions.csv` and `logs/`. One test audits the logs without using simulator state: no opposing crews in a segment, no jumps, no entry to a closed segment, no more crews at the summit than allowed, and totals that match.

**Disclosure.** Claude, an AI model by Anthropic, wrote the code and this report and ran the checks. It had read the earlier script first, so this is a separate implementation but not a blind or human replication under the [research charter](../../RESEARCH_CHARTER.md). Code Apache-2.0; prose and data CC BY 4.0, per [LICENSING.md](../../LICENSING.md).

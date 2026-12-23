# Vibration stick-slip feeder — a question with a decisive measurement

Status: **provisional · needs review · replication pending.** Simulated result only; no historical inference. A
passing simulation is not by itself evidence for historical use, and this one passes only inside declared premises,
several of them invented. The contribution is the question, the bound, the conditional basin with its cliffs, and the
bench measurement that would kill or keep it.

## The question

Sound was tested as a lifting mechanism and failed by orders of magnitude. The sister force is mechanical vibration of
the substrate itself. Every vibration-transport hypothesis is the same mechanism in different clothing —
rectification: correlating friction capacity `mu * N(t)` with substrate velocity so the stone grips while the
substrate moves uphill and slips while it returns. The paradox is structural: friction is both the enemy (it
dissipates) and the only handle (without grip there is no climb). At `mu = 0.20` on a 10% grade, `mu / tan(theta) =
2.0`; with constant normal force the grip duty cycle needed to climb is ~72% against kinetic slip, ~50% with free
flight. A sinusoidal drive cannot reach that duty cycle and does not climb. Harmonics plus a normal-force component
can reshape the duty cycle — that is the only door this experiment explores.

## Currency (same for every arm)

`eta = P_potential / P_in(r)`, where `P_in(r) = mean(P_actuator+) - r * mean(|P_actuator-|)` and `P_actuator =
F_actuator . v_substrate`, measured on the coupled substrate: finite mass, finite actuator stiffness, reaction of the
stone included, start transient included in peak force. `r` is the fraction of returned energy the drive recovers; it
is reported, never assumed silently. Means are taken over a whole number of drive cycles in the second half of the
run, so stored energy at the window endpoints cancels and the balance residual closes (~0 W nominal; a partial-cycle
window inflates eta and was corrected after review). Human-traction benchmark in the same currency:
`eta_h = 1 / (1 + mu/grade) = 0.333` at `mu = 0.20`, grade 0.10 (friction+gravity term only; no return trip or
positioning cost).

## Result (conditional, cliffs below)

![Where it wins, where it dies](https://raw.githubusercontent.com/santleme/project-giza/vibration-stick-slip-assets/experiments/vibration-stick-slip/figure.png)

![Performance per round and per generation](https://raw.githubusercontent.com/santleme/project-giza/vibration-stick-slip-assets/experiments/vibration-stick-slip/performance.png)

Vector versions, hosted outside this diff:
[figure.svg](https://github.com/santleme/project-giza/blob/vibration-stick-slip-assets/experiments/vibration-stick-slip/figure.svg)
·
[performance.svg](https://github.com/santleme/project-giza/blob/vibration-stick-slip-assets/experiments/vibration-stick-slip/performance.svg).
Figure images are not committed here; `make_figure.py` and `make_performance_figure.py` regenerate the PNGs locally.

Candidate found by differential evolution under the corrected evaluator (Ka fixed absolute, whole-cycle window, smoothstep start ramp; seed 20261224, 28 x 20 generations, seeded from the previous seed-99 candidate)
against a pre-declared kill bar: 12 combined scenarios (`zeta x kc x mu` together, not one at a time, including the
combinations that killed earlier candidates, plus the substrate/actuator frontier `alpha = 0.10` with softer actuator
combined with them), 1%-of-range gene perturbation inside the fitness, and peak actuator force magnitude (including
the start transient) `<= 75 kN` as a hard constraint. The previous candidate (eta 0.479, worst combined margin +0.044) was re-searched under the corrected evaluator because its search fitness had co-varied `Ka` with scenario `kc` and used a partial-cycle window; the fitness also penalised marginal contact (min normal force), energy circulation (recovery burden) and perturbation capture spikes. A tail-robust alternative (eta 0.442, survives soft-`kc`/force-cap tails) was found and **not** selected: its worst core margin was near zero. The candidate below trades those extreme tails (declared below) for double the worst combined margin. Fresh-seed perturbation outside the fitness is reported, not hidden.

`f = 8.90 Hz`, tangential amplitude 9.56 mm, normal amplitude 3.15 mm, harmonics in both axes, substrate 105 kg per
segment (`alpha = 0.042`), actuator stiffness `Ka = 3.85e9 N/m` absolute (`ka = 1.73` is only the ratio against the
nominal invented `kc`; `Ka` does not scale when scenario `kc` varies), `Q = 10.8`, 0.5 s smoothstep (C1) start ramp — replacing the linear ramp, whose derivative kink spiked capture force (previous candidate nominal peak 52.5 -> 45.8 kN, ramp threshold 0.15 -> 0.05 s at same candidate). Tangential amplitude sits near the declared 10 mm plausibility bound; that bound is a premise, not a discovery.

Nominal (2,500 kg, 10% grade, `mu = 0.20`, `r = 0.8`, whole-cycle window): **v = 0.289 m/s, eta = 0.537 vs traction
0.333, P_in = 1,313 W (P+ = 2,353 W, P- = -1,300 W), peak actuator force 55 kN (2.2x stone weight), balance residual
~0 W; `T = 16 s` and finer dt give the same eta.** Contact is permanent but marginal: minimum normal force 2.2 kN (9% of weight, up from 6%),
minimum penetration 1.0 um vs 11 um static — the cycle nearly unloads, which is why `zeta` barely matters here and why
perturbation can break contact. Recovery needed to tie traction: **r\* = 0.18** (eta = 0.300 at r = 0, 0.414 at r = 0.5,
0.670 at r = 1; circulation P+/P_potential fell 3.60 -> 3.34). Worst margin over the 12 combined kill-bar scenarios: **+0.089**
over traction (double the previous +0.044), minimum v = 0.270 m/s, maximum peak force 58 kN, contact 1.00 throughout. It also wins at 15% grade (eta 0.584 vs traction 0.429) and dies at 20%. Fresh perturbation outside
the fitness (simultaneous 1%-of-range, seed 20261223): **7/8 pass** (the failing sample descends with a 173 kN spike — contact breaks; this tail is not solved). Wider sample (seed 1234): 39/40 pass at 1% (median eta 0.503), 28/40
at 2%, 24/40 at 3%; two extra fresh seeds at 1%: 39/40 and 40/40. "1%-of-range" in physical units is sigma ~2.3% in frequency, ~3.6 degrees in phases, 0.10 mm in
tangential amplitude — waveform precision at that level is a requirement, not a detail. Ablations: no harmonics
eta = 0.136; no normal drive the stone descends (v = -0.288 m/s). The mechanism is harmonics plus phase, not resonance.

## Cliffs and invented premises (read before the number)

| premise | value | source | if wrong |
|---|---|---|---|
| contact stiffness `kc` | 8.9e5 (per unit mass) | **invented** | with `Ka` fixed: eta 0.563-0.580 for `kc x0.03`-`x0.05`, 0.536 at `x10`-`x100`, but **dies at `kc x0.01`** (contact 0.31, Fa 134 kN) where the previous candidate survived — a declared tail trade for margin; bench must pin `kc` within ~30x |
| contact damping `zeta` | 0.08 | **invented** | insensitive here only because contact never breaks in the model (damping power ~0); if real contact breaks, zeta matters again — bench measurement, not a guarantee |
| friction `mu` | 0.20 | repo anchor | **frontier moved: transports at mu = 0.12** (v = 0.091, loses to traction), crosses traction at mu ~0.129 (0.13: eta 0.472 vs 0.435); descends at mu <= 0.11 |
| friction smoothing `v0` | 5 mm/s | **invented** | no stiction state (`mu_s > mu_k` not modelled); eta 0.515 at 25 mm/s, 0.485 at 50 mm/s, 0.423 at 100 mm/s — still beats traction; untested at bench scale |
| substrate mass | 105 kg per segment | gene, inside declared bounds alpha 0.03-0.10 | heavier substrate erodes eta; frontier 250 kg + softer actuator (`Ka = 1.56e9 N/m`) still wins alone (eta 0.486) and inside the combined grid |
| actuator | PD drive, `Ka = 3.85e9 N/m` absolute, gravity feedforward exact | **invented, idealised** | transport survives `Ka x0.02` (7.7e7 N/m, eta 0.562, Fa 60 kN, contact 1.00) and `x0.1`; dies at `x0.01`. The cliff is `Ka` between 3.9e7 and 7.7e7 N/m at stone scale, ~50x below nominal — measurable, unlike `kc` |
| recovery `r` | 0.8 headline | protocol, not hardware | r\* = 0.18 to tie (was 0.32); below that traction wins; no regenerative source named for a pre-industrial setting |
| start ramp / force cap | 0.5 s smoothstep / 5x weight per axis | protocol | capture needs the ramp: no ramp transports but spikes 173 kN; 0.05 s spikes 121 kN; **0.10 s is within budget** (57 kN); force cap 2x weight/axis now **descends** (nominal peak magnitude 55 kN needs >2x per-axis headroom; previous candidate survived 2x) — declared tail |
| contact model | point contact, 2 DOF, no rotation/area/wear/substrate modes | model | validity outside the model is unmeasured |
| waveform precision | exact | protocol | 1%-of-range perturbation: 7/8 fresh (one descends, contact breaks), 39/40 + 39/40 + 40/40 wider/fresh seeds; 3%: 24/40 |

## Ramp-scale account (declared premises, not simulated)

The model is one segment under one stone. At 73.3 m height and 10% grade the slope is 737 m; transit at 0.289 m/s
takes ~43 min, so at 8 min dispatch ~5.3 stones are on the ramp and active mechanical power is ~7.0 kW at `r = 0.8`. But
the substrate runs the whole ramp: at a declared 2 m segment premise that is 0.5 actuators/m, 368 actuator units, 52
kg/m of moving substrate (~39 t over the slope) and ~0.66 kW/m net mechanical power on occupied segments (P+ ~1.18
kW/m). Segment length is the lever nobody has modelled: longer segments cut unit count linearly but substrate mass per stone and handoff dynamics are untested, so no saving is claimed. Segment length, stone spacing, handoff between segments and the power source are **not modelled**. Recovery `r
>= 0.18` needs a regenerative drive; with a human source at an assumed sustained 75 W/person, net input is ~18 people
per stone before conversion losses vs ~28 for traction at the same speed — an advantage that exists only with
recovery, and evaporates without it. Who vibrates, and with what, is part of the question, not an assumption.

## The decisive measurement (bench protocol)

Small scale, closed balance, kill criteria declared before running. 25 kg block (1:100 in mass, same
frequency/amplitudes/speed/grade, so forces and powers scale with mass): peak-force budget 750 N, expected peak force
~551 N, expected net input ~13.1 W at `r = 0.8` (P+ ~23.5 W). Declared absolute subsidies at this scale: substrate
plate 1.05 kg, actuator stiffness `Ka = 3.85e7 N/m` nominal (transport in the model survives down to between 3.9e5 and 7.7e5 N/m, the
scaled `Ka` cliff), static penetration 11 um, min penetration ~1 um. Two-axis force cells under the actuator, laser
displacement of the plate, block encoder, electrical power analyser on the drive, sampling >= 5 kHz.

1. Measure first, independently: `mu` (sled test, stone on track material), contact stiffness/damping `kc`/`zeta`
   (impact/decay) and drive stiffness `Ka` absolute (static deflection under load) — before any transport claim. In
   the model `kc` barely decides and `Ka` does, so `Ka` is the premise to pin down.
2. Replay the waveform with the declared 0.5 s smoothstep start ramp; capture from rest, peak force / weight.
3. Measure total actuator power under the moving block: electrical power in (including electronics), mechanical
   `P+`/`P-` from force . plate velocity, recovery `r` measured, not assumed, so eta is computed in the currency above
   with the balance closed (residual < 5% or the run is void). Gravity feedforward and ideal tracking become measured
   drive cost, not subsidy.
4. Kill criteria, pre-declared — any one kills it at bench scale: (a) measured `Ka` below the scaled cliff
   (~4e5 N/m at 25 kg) or measured `kc` more than ~30x softer than nominal (the declared soft-contact tail); (b) eta at measured `r` does not
   beat `eta_h` at measured `mu` by >= 0.03 (model worst-case combined margin is +0.089, nominal +0.204); (c) capture
   needs peak force > 3x block weight, or a smoothstep start ramp longer than ~0.5 s to stay in budget; (d) 1%-of-range waveform
   perturbation (sigma f 2.3%, phases 3.6 deg, At 0.10 mm) kills transport in > 1/4 of trials. Passing all four earns
   the next scale, not a historical claim.

Three numbers decide it: (1) `Ka` absolute of the real drive (and `zeta`/`kc` of the contact), (2) eta at measured
recovery versus `eta_h` at measured `mu`, (3) peak force / weight during capture.

## Reproduction

```
python3 experiments/vibration-stick-slip/vibration_stick_slip.py
```

Needs numpy and a C compiler (compiles `core.c` on first run). Deterministic, ~14 s. Writes `results.csv` (generated,
not committed), including the 12 combined scenarios, the fresh-perturbation check and the cliffs. The search that
found the candidate is not re-run; genes are embedded in the script.

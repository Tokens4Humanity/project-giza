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
is reported, never assumed silently. Human-traction benchmark in the same currency: `eta_h = 1 / (1 + mu/grade) =
0.333` at `mu = 0.20`, grade 0.10.

## Result (conditional, cliffs below)

![Where it wins, where it dies](https://raw.githubusercontent.com/santleme/project-giza/vibration-stick-slip-assets/experiments/vibration-stick-slip/figure.png)

![Performance per round and per generation](https://raw.githubusercontent.com/santleme/project-giza/vibration-stick-slip-assets/experiments/vibration-stick-slip/performance.png)

Vector versions, hosted outside this diff:
[figure.svg](https://github.com/santleme/project-giza/blob/vibration-stick-slip-assets/experiments/vibration-stick-slip/figure.svg)
·
[performance.svg](https://github.com/santleme/project-giza/blob/vibration-stick-slip-assets/experiments/vibration-stick-slip/performance.svg).
Figure images are not committed here; `make_figure.py` and `make_performance_figure.py` regenerate the PNGs locally.

Candidate found by differential evolution (seed 99, 598 candidates x 18 rows = 10,764 evaluations at `T = 8 s`)
against a pre-declared kill bar: 12 combined scenarios (`zeta x kc x mu` together, not one at a time, including the
combinations that killed earlier candidates, plus the substrate/actuator frontier `alpha = 0.10`, `ka = 0.7` combined
with them), 1%-of-range gene perturbation inside the fitness, and peak actuator force magnitude (including the start
transient) `<= 75 kN` as a hard constraint. An earlier candidate with higher nominal eta (0.514) was **rejected**
because it failed fresh-seed perturbation outside the fitness (6/8, one sample descending); the candidate below is the
more defensible, lower number.

`f = 8.11 Hz`, tangential amplitude 9.40 mm, normal amplitude 3.11 mm, harmonics in both axes, substrate 116 kg per
segment (`alpha = 0.046`), actuator stiffness ratio `ka = 1.53` against the modelled contact, `Q = 7.2`, 0.5 s start
ramp. Tangential amplitude sits near the declared 10 mm plausibility bound; that bound is a premise, not a discovery.

Nominal (2,500 kg, 10% grade, `mu = 0.20`, `r = 0.8`): **v = 0.242 m/s, eta = 0.494 vs traction 0.333, P_in = 1,199 W
(P+ = 2,104 W, P- = -1,132 W), permanent contact, peak actuator force 52 kN (2.1x stone weight), balance residual -41
W.** Window dependence is declared: `T = 16 s` gives eta = 0.477, residual +8 W; the claim is eta ~0.47-0.49 in this
model, not a point value. Recovery needed to tie traction: **r\* = 0.29** (eta = 0.281 at r = 0, 0.385 at r = 0.5,
0.609 at r = 1). Worst margin over the 12 combined kill-bar scenarios: **+0.060** over traction, minimum v = 0.221
m/s, maximum peak force 60 kN, contact 1.00 throughout. Fresh perturbation outside the fitness (simultaneous
1%-of-range, seed 20261223): **7/8 pass** (eta 0.406-0.506, min v = 0.210 m/s; the failing sample still transports but
spikes to 126 kN peak force in capture). Wider sample (seed 1234): 39/40 pass at 1%, 27/40 at 2%, 23/40 at 3% —
waveform precision ~1% is a requirement, not a detail. Ablations: no harmonics eta = 0.031; no normal drive the stone
descends (v = -0.262 m/s). The mechanism is harmonics plus phase, not resonance.

## Cliffs and invented premises (read before the number)

| premise | value | source | if wrong |
|---|---|---|---|
| contact stiffness `kc` | 8.9e5 (per unit mass) | **invented** | candidate dies at `kc x0.03` (peak force 133 kN); `x0.05` survives at eta 0.459 / 70 kN; `x10` hits the 75 kN force budget; `ka` is a ratio against this invented number |
| contact damping `zeta` | 0.08 | **invented** | insensitive here only because contact never breaks in the model (damping power ~0); if real contact breaks, zeta matters again — bench measurement, not a guarantee |
| friction `mu` | 0.20 | repo anchor | **bound: dies at mu <= 0.12, barely wins at 0.14** (eta 0.441 vs traction 0.417); grip paradox frontier |
| friction smoothing `v0` | 5 mm/s | **invented** | included at 25 mm/s in one combined scenario (the worst-margin one); untested at bench scale |
| substrate mass | 116 kg per segment | gene, inside declared bounds alpha 0.03-0.10 | heavier substrate erodes eta; frontier 250 kg + softer actuator (`ka = 0.7`) still wins alone (eta 0.461) and inside the combined grid |
| actuator | PD drive, tracking error ~5 um, gravity feedforward exact | **invented, idealised** | real drive stiffness/recovery is the open question; both are subsidies a real drive must pay for |
| recovery `r` | 0.8 headline | protocol, not hardware | r\* = 0.29 to tie; below that traction wins; no regenerative source named for a pre-industrial setting |
| start ramp / force cap | 0.5 s / 5x weight per axis | protocol | **capture is binary**: no ramp or 0.05 s ramp, stone descends at 168-173 kN peak (chaotic capture); >= 0.25 s captures; cap 1.5x weight/axis descends, 2x suffices |
| contact model | point contact, 2 DOF, no rotation/area/wear/substrate modes | model | validity outside the model is unmeasured |
| waveform precision | exact | protocol | 1% gene perturbation: 7/8 fresh, 39/40 wider sample; 3%: 23/40 |

## Ramp-scale account (declared premises, not simulated)

The model is one segment under one stone. At 73.3 m height and 10% grade the slope is 737 m; transit at 0.242 m/s
takes ~51 min, so at 8 min dispatch ~6 stones are on the ramp and active mechanical power is ~7.6 kW at `r = 0.8`. But
the substrate runs the whole ramp: at a declared 2 m segment premise that is 0.5 actuators/m, 368 actuator units, 58
kg/m of moving substrate (~43 t over the slope) and ~0.60 kW/m net mechanical power on occupied segments (P+ ~1.05
kW/m). Segment length, stone spacing, handoff between segments and the power source are **not modelled**. Recovery `r
>= 0.29` needs a regenerative drive; with a human source at an assumed sustained 75 W/person, net input is ~16 people
per stone before conversion losses vs ~24 for traction at the same speed — an advantage that exists only with
recovery, and evaporates without it. Who vibrates, and with what, is part of the question, not an assumption.

## The decisive measurement (bench protocol)

Small scale, closed balance, kill criteria declared before running. 25 kg block (1:100 in mass, same
frequency/amplitudes/speed/grade, so forces and powers scale with mass): peak-force budget 750 N, expected peak force
~524 N, expected net input ~12 W at `r = 0.8` (P+ ~21 W). Two-axis force cells under the actuator, laser displacement
of the plate, block encoder, electrical power analyser on the drive, sampling >= 5 kHz.

1. Measure first, independently: `mu` (sled test, stone on track material) and contact stiffness/damping `kc`/`zeta`
   (impact/decay), so the invented premises become measured ones — before any transport claim.
2. Replay the waveform with the declared 0.5 s start ramp; capture from rest, peak force / weight.
3. Measure total actuator power under the moving block: electrical power in (including electronics), mechanical
   `P+`/`P-` from force . plate velocity, recovery `r` measured, not assumed, so eta is computed in the currency above
   with the balance closed (residual < 5% or the run is void). Gravity feedforward and ideal tracking become measured
   drive cost, not subsidy.
4. Kill criteria, pre-declared — any one kills it at bench scale: (a) measured `zeta`/`kc` put the pair in a dead
   island of the combined map; (b) eta at measured `r` does not beat `eta_h` at measured `mu` by >= 0.05; (c) capture
   needs peak force > 3x block weight; (d) 1% waveform perturbation kills transport in > 1/4 of trials. Passing all
   four earns the next scale, not a historical claim.

Three numbers decide it: (1) `zeta`/`kc` of the real contact, (2) eta at measured recovery versus `eta_h` at measured
`mu`, (3) peak force / weight during capture.

## Reproduction

```
python3 experiments/vibration-stick-slip/vibration_stick_slip.py
```

Needs numpy and a C compiler (compiles `core.c` on first run). Deterministic, ~14 s. Writes `results.csv` (generated,
not committed), including the 12 combined scenarios, the fresh-perturbation check and the cliffs. The search that
found the candidate is not re-run; genes are embedded in the script.

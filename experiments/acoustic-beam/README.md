# Single-pass acoustic beam: lift support and ramp traction

**Status: exploratory · needs review · replication pending.** Claim label for the numbers below: **Demonstrated (analytical, within stated bounds)**, label claimed by the author, pending a reviewer. The result is a candidate counterexample for one configuration (a single-pass plane beam). It is not labelled Falsified, which needs independent review, and it says nothing about other acoustic arrangements (resonant cavities, near-field squeeze films), which are out of scope. Computational test only; no site access, hazards or permits involved.

This tests physics, not history. Acoustic levitation of building stone is a claim found in ancient-technology literature; no source for that claim is cited or examined here, and no Old Kingdom evidence for it is asserted or tested.

## Question

How much incident sound power must a single-pass plane beam deliver to carry the charter's 2,500 kg stone, and how much does a smaller beam reduce the pull on a 7° ramp?

## Result

| Case (2,500 kg, R = 1, c = 343 m/s) | Number |
|---|---|
| Level hover, beam carries the full weight 24,525 N | **4.206 MW incident** |
| Same, as intensity on a 1.3 × 1.3 m (1.69 m²) underside | 2.49 MW/m², 184.1 dB rms plane-wave |
| Full normal unload on 7° (normal load 24,342 N) | 4.175 MW incident |
| 7° ramp, μ = 0.075, no beam | 4,815 N, 25 pullers at 200 N |
| + 100 kW incident beam | normal force 583 N, pull −43.7 N → 4,771 N, 24 pullers |
| + full normal unload | 2,989 N, 15 pullers (slope component of gravity remains) |
| Sensitivity μ = 0.20, no beam / + 100 kW | 7,857 N, 40 pullers / −116.6 N, 39 pullers |
| Route length for +73.3 m at 7° | 601 m |

100 kW of incident sound saves about 0.22 puller-equivalents at μ = 0.075 and 0.58 at μ = 0.20. The required power does not depend on the footprint: a larger underside lowers intensity and SPL but not total power. A beam that removed all contact friction would still leave 2,989 N of pull on a 7° ramp.

`results.csv` holds the sweep: θ ∈ {0°, 7°} × μ ∈ {0.075, 0.20} × incident power 0 W to full unload, with beam normal force, fraction of normal load carried, pull, pull reduction, puller-equivalents and rounded pullers.

## Reproduce

From the repository root (Python 3.12+, standard library only, deterministic, no seed, under 1 s):

```sh
python3 experiments/acoustic-beam/acoustic_beam.py
python3 -m unittest discover -s experiments/acoustic-beam -p 'test_*.py'
```

The script prints the table above and rewrites `results.csv`. The tests check the physics identities, the numbers in the table and that the committed CSV matches a fresh run.

## Method

**Radiation force.** Fick & Ruggles (2006), Eq. (1): a target in a steady-state ultrasound field is subjected to F = e_T W / c, with W the time-averaged spatially integrated power intercepted by the target and c the speed of sound. Eq. (2), attributed there to Borgnis: e_T = 1 − β² cos 2φ for a conical target of half-angle φ, β the amplitude reflection coefficient. A flat target facing the beam is the φ = 90° limit, so e_T = 1 + β² = 1 + R: F = 2P/c for a perfect reflector, F = P/c for a perfect absorber. Fick & Breckenridge (1996), Eq. (1), states F = W/c for the absorbing case. The flat-plate limit is our derivation from Eq. (2), not a statement in the paper.

**Ramp.** pull = m g sin θ + μ · max(0, m g cos θ − F_n), with the beam force F_n normal to the ramp. The beam reduces only the friction term. Pullers = ⌈pull / 200 N⌉.

**SPL.** Plane progressive wave, p_rms = √(I ρ c), ρ = 1.204 kg/m³, re 20 µPa. Reported only to show the regime.

## Ending scenario: ideal 1 m vertical lift

An illustrative trajectory for animation, under the same ideal model. The block starts at rest on level ground and the beam rises 1 m in 4 s, then holds.

| Phase | Time | Acceleration | Beam force m(g+a) | Incident power (R = 1) |
|---|---|---|---|---|
| Accelerate | 0–2 s | +0.25 m/s² | 25,150 N | 4,313,225 W |
| Brake | 2–4 s | −0.25 m/s² | 23,900 N | 4,098,850 W |
| Hold | 4–6 s | 0 | 24,525 N | 4,206,037.5 W |

Peak speed is 0.5 m/s at 0.5 m (t = 2 s); the block arrives at 1 m with zero velocity at t = 4 s. Beam work equals kinetic plus potential energy at every sample and totals 24,525 J (m g × 1 m). Peak mechanical power into the block is 12.6 kW, while incident power is 4.3 MW: in this relation the ratio of incident to mechanical power is c/((1+R)v), 343 at peak speed and unbounded in the hold, where the beam does no work.

```sh
python3 experiments/acoustic-beam/lift_scenario.py
```

This writes `lift_timeseries.csv`: 601 rows at 0.01 s from 0 to 6 s, with phase, acceleration, velocity, height, beam force, incident power, mechanical power into the block, kinetic and potential energy, and cumulative beam work. Kinematics are closed-form, not integrated. `test_lift_scenario.py` checks the phase powers, the boundary states at 0, 2, 4 and 6 s, continuity, velocity against the height derivative, the work-energy balance at every sample and the committed CSV.

What this scenario does not show:

- **Control.** The profile needs incident power stepped between three set points only ±2.5 % apart, held accurately, with the beam following the block. A 1 % power error at hold is about 245 N net, ±0.1 m/s² on the block. No controller, sensing, actuator lag or transducer response is modelled; the profile is prescribed, not achieved.
- **Stability.** Lateral position, tilt and spin are not modelled. A plane beam pushing on a flat underside gives no restoring force sideways or in rotation; nothing here shows the block would stay on the beam.
- **Stationary-target relation.** Power uses F = (1+R)P/c for a stationary reflector. The Doppler correction for a target moving at up to 0.5 m/s is of order v/c (below 0.15 %) and is ignored, as is the change of beam path with height.
- **Air at this amplitude.** As above, 184 dB is far outside linear acoustics. No nonlinear model of air was run and no measurement validates any number here.

## Assumptions

| Input | Value | Source or status |
|---|---|---|
| Moving mass, rise | 2,500 kg, +73.3 m | Charter, "Ordinary stone" challenge (`RESEARCH_CHARTER.md`). Treated as stone plus carrier, as in T-001; the charter asks for carrier mass explicitly, so a separate carrier would add to it |
| Ramp angle | 7° | Assumed; the angle of the local T-006 four-start model (`expedition/brief.py`). No historical ramp angle is implied |
| Track resistance | μ = 0.075 | Assumed hypothetical track; the T-003A crane-carriage track resistance (`experiments/T-003A.md`), not a sledge measurement |
| Sliding sensitivity | μ = 0.20 | Middle of the first-tournament screen's μ = 0.10/0.20/0.30 (`docs/23-first-tournament.md`) and the `docs/05-haul.md` illustration |
| Pull per worker | 200 N | T-003A: 22 people deliver 4.40 kN |
| Reflection | R = 1 | Best case for the claim: maximises force per watt |
| Footprint | 1.3 × 1.3 m | Assumed; affects intensity and SPL only |
| Air | c = 343 m/s, ρ = 1.204 kg/m³ | Dry air near 20 °C, 101.3 kPa |
| Geometry | All beam power lands on the underside, normal to it | Idealisation; how a beam reaches the underside of a block resting on a track is not modelled |

## Limits and omissions

- **Linear acoustics at a nonlinear amplitude.** 184 dB rms is p_rms ≈ 32 kPa, about 0.32 atm. Linear plane-wave theory is not valid there: the wave steepens into shocks and the radiation pressure depends on amplitude and boundary conditions. The 4.2 MW figure is an idealised estimate for a single-pass beam, not a proven minimum for every acoustic method.
- **Omitted, each of which can only raise the power needed:** R < 1, beam spreading beyond the near field, air absorption, transducer and drive losses. No electrical power figure is given because no transducer efficiency was measured.
- **Out of scope:** standing-wave and resonant-cavity levitation, near-field squeeze films, vibration-assisted friction reduction. These are different mechanisms and need their own records.
- No lab measurement was used for validation; checks are analytical identities and regression of the committed output.
- Archaeological signature: none predicted or sought (Unknown).

## Charter record

- Base commit: `71e533e37a576775c2a2f6202891aa8abb53ff49`
- Control: same ramp, no beam (25 pullers at μ = 0.075, 40 at μ = 0.20).
- Negative result: 100 kW, a large continuous acoustic power, removes less than one puller on this ramp.
- Replication: none yet; independent review requested.

## References

- Fick, S. E. and Ruggles, D. (2006). In-situ attenuation corrections for radiation force measurements of high frequency ultrasound with a conical target. *Journal of Research of the National Institute of Standards and Technology* 111(6), 435–442. doi:[10.6028/jres.111.034](https://doi.org/10.6028/jres.111.034). Eqs. (1) and (2), Introduction and Sec. 2.1. Underwater ultrasound metrology; the application to air is our extrapolation.
- Fick, S. E. and Breckenridge, F. R. (1996). Ultrasonic power output measurement by pulsed radiation pressure. *Journal of Research of the National Institute of Standards and Technology* 101(5), 659–669. doi:[10.6028/jres.101.064](https://doi.org/10.6028/jres.101.064). Eq. (1).

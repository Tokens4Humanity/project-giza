#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Single-pass acoustic beam: lift support and ramp traction for a 2,500 kg block.

Question: how much incident sound power must a single-pass plane beam deliver
to carry the charter's 2,500 kg stone, and how much does a smaller beam reduce
the pull on a 7 degree ramp?

Physics (linear, time-averaged, plane wave at normal incidence):

    F = e_T * P / c,  e_T = 1 + R   (R = beta**2, power reflection coefficient)

Fick & Ruggles (2006), Eq. (1) gives F = e_T W / c and Eq. (2) gives
e_T = 1 - beta**2 cos(2 phi) for a cone of half-angle phi. A flat target facing
the beam is the phi = 90 deg limit, so e_T = 1 + beta**2: 2 for a perfect
reflector, 1 for a perfect absorber. The flat-plate case and the use in air
are our extrapolation.

Ramp: pull = m g (sin theta + mu * max(0, m g cos theta - F_n) / (m g)), with
the beam force F_n acting normal to the ramp. It reduces friction only; the
slope component of gravity is untouched.

Standard library only, deterministic, no seed. Run from the repository root:

    python3 experiments/acoustic-beam/acoustic_beam.py

It prints the headline numbers and rewrites results.csv next to this file.
"""

import csv
import io
import math
from pathlib import Path

G = 9.81
C_AIR = 343.0
RHO_AIR = 1.204
P_REF = 20e-6

MASS_KG = 2500.0
RISE_M = 73.3
FOOTPRINT_M2 = 1.3 * 1.3
THETA_DEG = 7.0
MU_TRACK = 0.075
MU_SLIDING = 0.20
PULL_PER_WORKER_N = 200.0
REFLECTION = 1.0

POWERS_W = (0.0, 1e3, 1e4, 3e4, 1e5, 3e5, 1e6, 2e6, 3e6, 4e6)
THETAS_DEG = (0.0, THETA_DEG)
MUS = (MU_TRACK, MU_SLIDING)

OUT_CSV = Path(__file__).with_name("results.csv")


def radiation_force(power_w, reflection=REFLECTION, c=C_AIR):
    return (1.0 + reflection) * power_w / c


def power_for_force(force_n, reflection=REFLECTION, c=C_AIR):
    return c * force_n / (1.0 + reflection)


def plane_wave_spl_db(intensity_w_m2, rho=RHO_AIR, c=C_AIR):
    p_rms = math.sqrt(intensity_w_m2 * rho * c)
    return 20.0 * math.log10(p_rms / P_REF)


def normal_load(mass_kg, theta_deg):
    return mass_kg * G * math.cos(math.radians(theta_deg))


def pull_force(mass_kg, theta_deg, mu, beam_normal_n=0.0):
    th = math.radians(theta_deg)
    contact = max(0.0, normal_load(mass_kg, theta_deg) - beam_normal_n)
    return mass_kg * G * math.sin(th) + mu * contact


def pullers(force_n, per_worker_n=PULL_PER_WORKER_N):
    return math.ceil(force_n / per_worker_n - 1e-9)


def route_length(rise_m, theta_deg):
    return rise_m / math.sin(math.radians(theta_deg))


def beam_case(power_w, theta_deg=THETA_DEG, mu=MU_TRACK, mass_kg=MASS_KG):
    fn = radiation_force(power_w)
    n0 = normal_load(mass_kg, theta_deg)
    f = pull_force(mass_kg, theta_deg, mu, fn)
    f0 = pull_force(mass_kg, theta_deg, mu)
    return {
        "theta_deg": theta_deg,
        "mu": mu,
        "incident_power_W": power_w,
        "beam_normal_force_N": fn,
        "normal_load_fraction_carried": min(fn / n0, 1.0) if n0 > 0 else 1.0,
        "pull_N": f,
        "pull_reduction_N": f0 - f,
        "puller_equivalents": f / PULL_PER_WORKER_N,
        "pullers": pullers(f),
    }


def headline():
    weight = MASS_KG * G
    hover_w = power_for_force(weight)
    hover_i = hover_w / FOOTPRINT_M2
    ramp_unload_w = power_for_force(normal_load(MASS_KG, THETA_DEG))
    base = beam_case(0.0)
    assist = beam_case(1e5)
    full = beam_case(ramp_unload_w)
    slide = beam_case(0.0, mu=MU_SLIDING)
    slide_assist = beam_case(1e5, mu=MU_SLIDING)
    return {
        "weight_N": weight,
        "hover_incident_power_W": hover_w,
        "hover_intensity_W_m2": hover_i,
        "hover_spl_db_rms": plane_wave_spl_db(hover_i),
        "ramp_full_unload_power_W": ramp_unload_w,
        "baseline_pull_N": base["pull_N"],
        "baseline_pullers": base["pullers"],
        "assist_100kW_normal_force_N": assist["beam_normal_force_N"],
        "assist_100kW_pull_reduction_N": assist["pull_reduction_N"],
        "assist_100kW_pull_N": assist["pull_N"],
        "assist_100kW_pullers": assist["pullers"],
        "full_unload_pull_N": full["pull_N"],
        "full_unload_pullers": full["pullers"],
        "sliding_mu020_pull_N": slide["pull_N"],
        "sliding_mu020_pullers": slide["pullers"],
        "sliding_mu020_100kW_pull_reduction_N": slide_assist["pull_reduction_N"],
        "sliding_mu020_100kW_pullers": slide_assist["pullers"],
        "route_length_m": route_length(RISE_M, THETA_DEG),
    }


def sweep():
    rows = []
    for theta in THETAS_DEG:
        for mu in MUS:
            full = power_for_force(normal_load(MASS_KG, theta))
            for p in sorted(set(POWERS_W + (full,))):
                rows.append(beam_case(p, theta, mu))
    return rows


def csv_text(rows):
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=list(rows[0]), lineterminator="\n")
    w.writeheader()
    for r in rows:
        w.writerow({k: (f"{v:.6g}" if isinstance(v, float) else v) for k, v in r.items()})
    return buf.getvalue()


def write_csv(rows, path=OUT_CSV):
    path.write_text(csv_text(rows), encoding="utf-8")


def main():
    h = headline()
    print(f"Weight: {h['weight_N']:.0f} N")
    print(f"Level hover, single pass, R = 1: {h['hover_incident_power_W'] / 1e6:.3f} MW incident"
          f" ({h['hover_intensity_W_m2'] / 1e6:.2f} MW/m2 on {FOOTPRINT_M2:.2f} m2,"
          f" {h['hover_spl_db_rms']:.1f} dB rms plane-wave)")
    print(f"Full normal unload on {THETA_DEG:.0f} deg: {h['ramp_full_unload_power_W'] / 1e6:.3f} MW incident")
    print(f"Ramp {THETA_DEG:.0f} deg, mu {MU_TRACK}: {h['baseline_pull_N']:.0f} N, {h['baseline_pullers']} pullers"
          f" over {h['route_length_m']:.0f} m")
    print(f"  + 100 kW beam: normal {h['assist_100kW_normal_force_N']:.0f} N,"
          f" pull -{h['assist_100kW_pull_reduction_N']:.1f} N -> {h['assist_100kW_pull_N']:.0f} N,"
          f" {h['assist_100kW_pullers']} pullers")
    print(f"  + full unload: {h['full_unload_pull_N']:.0f} N, {h['full_unload_pullers']} pullers (slope term remains)")
    print(f"Sensitivity mu {MU_SLIDING}: {h['sliding_mu020_pull_N']:.0f} N, {h['sliding_mu020_pullers']} pullers;"
          f" 100 kW: -{h['sliding_mu020_100kW_pull_reduction_N']:.1f} N, {h['sliding_mu020_100kW_pullers']} pullers")
    rows = sweep()
    write_csv(rows)
    print(f"Wrote {len(rows)} rows to {OUT_CSV}")


if __name__ == "__main__":
    main()

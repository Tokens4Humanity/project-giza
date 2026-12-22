#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Ideal single-pass beam lift: 2,500 kg raised 1 m vertically in 4 s, then held.

Profile: from rest, accelerate at +0.25 m/s^2 for 2 s, brake at -0.25 m/s^2
for 2 s (arriving at 1 m with zero velocity), then hold.

Beam force needed: F = m (g + a). Incident power from the stationary-target
relation F = (1 + R) P / c, with R = 1. The Doppler correction for a moving
reflector (order v/c, below 0.15 % here) is ignored.

Standard library only, deterministic, closed-form kinematics sampled every
DT seconds. Run from the repository root:

    python3 experiments/acoustic-beam/lift_scenario.py

It prints the phase powers and checks and rewrites lift_timeseries.csv.
"""

import csv
import io
from pathlib import Path

import acoustic_beam as ab

MASS_KG = ab.MASS_KG
ACCEL = 0.25
T_ACCEL = 2.0
T_BRAKE = 2.0
T_HOLD = 2.0
DT = 0.01

OUT_CSV = Path(__file__).with_name("lift_timeseries.csv")

PHASES = (
    ("accelerate", T_ACCEL, ACCEL),
    ("brake", T_BRAKE, -ACCEL),
    ("hold", T_HOLD, 0.0),
)


def phase_power(accel, mass_kg=MASS_KG):
    return ab.power_for_force(mass_kg * (ab.G + accel))


def state(t):
    t0, z0, v0 = 0.0, 0.0, 0.0
    for name, dur, a in PHASES:
        if t <= t0 + dur + 1e-12 or name == PHASES[-1][0]:
            s = t - t0
            return name, a, z0 + v0 * s + 0.5 * a * s * s, v0 + a * s
        z0 += v0 * dur + 0.5 * a * dur * dur
        v0 += a * dur
        t0 += dur
    raise AssertionError


def beam_work(t):
    t0, w, z0, v0 = 0.0, 0.0, 0.0, 0.0
    for name, dur, a in PHASES:
        s = min(t - t0, dur) if name != PHASES[-1][0] else t - t0
        if s <= 0:
            break
        w += MASS_KG * (ab.G + a) * (v0 * s + 0.5 * a * s * s)
        z0 += v0 * dur + 0.5 * a * dur * dur
        v0 += a * dur
        t0 += dur
    return w


def timeseries():
    total = sum(d for _, d, _ in PHASES)
    n = round(total / DT)
    rows = []
    for i in range(n + 1):
        t = i * DT
        name, a, z, v = state(t)
        force = MASS_KG * (ab.G + a)
        p = ab.power_for_force(force)
        ke = 0.5 * MASS_KG * v * v
        pe = MASS_KG * ab.G * z
        rows.append({
            "t_s": round(t, 6),
            "phase": name,
            "accel_m_s2": a,
            "velocity_m_s": v,
            "height_m": z,
            "beam_force_N": force,
            "incident_power_W": p,
            "beam_mechanical_power_W": force * v,
            "kinetic_J": ke,
            "potential_J": pe,
            "beam_work_J": beam_work(t),
        })
    return rows


def csv_text(rows):
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=list(rows[0]), lineterminator="\n")
    w.writeheader()
    for r in rows:
        w.writerow({k: (f"{v:.10g}" if isinstance(v, float) else v) for k, v in r.items()})
    return buf.getvalue()


def main():
    for name, dur, a in PHASES:
        print(f"{name:10s} {dur:.0f} s  a = {a:+.2f} m/s2  incident {phase_power(a):,.1f} W")
    rows = timeseries()
    end = state(T_ACCEL + T_BRAKE)
    print(f"At t = {T_ACCEL + T_BRAKE:.0f} s: height {end[2]:.6f} m, velocity {end[3]:.6f} m/s")
    last = rows[-1]
    print(f"Beam work {last['beam_work_J']:.3f} J vs kinetic + potential"
          f" {last['kinetic_J'] + last['potential_J']:.3f} J")
    peak = max(r["beam_mechanical_power_W"] for r in rows)
    print(f"Peak mechanical power delivered to the block {peak:,.1f} W"
          f" (ratio incident/mechanical at peak {phase_power(ACCEL) / peak:,.0f})")
    OUT_CSV.write_text(csv_text(rows), encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {OUT_CSV}")


if __name__ == "__main__":
    main()

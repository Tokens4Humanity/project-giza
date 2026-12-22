# SPDX-License-Identifier: Apache-2.0
import math
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import acoustic_beam as ab


class Physics(unittest.TestCase):
    def test_force_power_round_trip(self):
        for r in (0.0, 0.5, 1.0):
            self.assertAlmostEqual(ab.radiation_force(ab.power_for_force(1234.5, r), r), 1234.5, places=9)

    def test_reflector_doubles_absorber(self):
        self.assertAlmostEqual(ab.radiation_force(1e5, 1.0), 2 * ab.radiation_force(1e5, 0.0), places=9)

    def test_power_independent_of_footprint(self):
        weight = ab.MASS_KG * ab.G
        for area in (0.5, 1.69, 10.0):
            intensity = ab.power_for_force(weight / area)
            self.assertAlmostEqual(intensity * area, ab.C_AIR * weight / 2, places=6)

    def test_spl_reference(self):
        z = ab.RHO_AIR * ab.C_AIR
        self.assertAlmostEqual(ab.plane_wave_spl_db(ab.P_REF ** 2 / z), 0.0, places=9)
        self.assertAlmostEqual(ab.plane_wave_spl_db(1.0 / z), 93.98, places=2)

    def test_level_ground_has_no_slope_term(self):
        self.assertAlmostEqual(ab.pull_force(100, 0, 0.2), 0.2 * 100 * ab.G, places=9)


class FilmNumbers(unittest.TestCase):
    def setUp(self):
        self.h = ab.headline()

    def test_hover(self):
        self.assertAlmostEqual(self.h["weight_N"], 24525.0, places=6)
        self.assertAlmostEqual(self.h["hover_incident_power_W"] / 1e6, 4.206, places=3)
        self.assertAlmostEqual(self.h["hover_intensity_W_m2"] / 1e6, 2.49, places=2)
        self.assertAlmostEqual(self.h["hover_spl_db_rms"], 184.1, delta=0.1)
        self.assertAlmostEqual(self.h["ramp_full_unload_power_W"] / 1e6, 4.175, places=3)

    def test_ramp_baseline(self):
        self.assertAlmostEqual(self.h["baseline_pull_N"], 4814.5, delta=0.5)
        self.assertEqual(self.h["baseline_pullers"], 25)
        self.assertAlmostEqual(self.h["route_length_m"], 601.5, delta=0.1)

    def test_100kW_assist(self):
        self.assertAlmostEqual(self.h["assist_100kW_normal_force_N"], 583.1, delta=0.1)
        self.assertAlmostEqual(self.h["assist_100kW_pull_reduction_N"], 43.7, delta=0.05)
        self.assertEqual(self.h["assist_100kW_pullers"], 24)

    def test_full_unload_keeps_slope(self):
        slope = ab.MASS_KG * ab.G * math.sin(math.radians(7))
        self.assertAlmostEqual(self.h["full_unload_pull_N"], slope, places=6)
        self.assertEqual(self.h["full_unload_pullers"], 15)

    def test_sliding_sensitivity(self):
        self.assertEqual(self.h["sliding_mu020_pullers"], 40)
        self.assertAlmostEqual(self.h["sliding_mu020_100kW_pull_reduction_N"], 116.6, delta=0.1)
        self.assertEqual(self.h["sliding_mu020_100kW_pullers"], 39)


class Sweep(unittest.TestCase):
    def test_monotone_and_capped(self):
        rows = ab.sweep()
        for theta in ab.THETAS_DEG:
            for mu in ab.MUS:
                sub = [r for r in rows if r["theta_deg"] == theta and r["mu"] == mu]
                pulls = [r["pull_N"] for r in sub]
                self.assertEqual(pulls, sorted(pulls, reverse=True))
                floor = ab.MASS_KG * ab.G * math.sin(math.radians(theta))
                self.assertTrue(all(p >= floor - 1e-9 for p in pulls))
                self.assertTrue(all(0 <= r["normal_load_fraction_carried"] <= 1 for r in sub))

    def test_committed_csv_matches(self):
        self.assertEqual(ab.OUT_CSV.read_text(encoding="utf-8"), ab.csv_text(ab.sweep()))


if __name__ == "__main__":
    unittest.main()

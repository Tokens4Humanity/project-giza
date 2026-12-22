# SPDX-License-Identifier: Apache-2.0
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import acoustic_beam as ab
import lift_scenario as ls


class PhasePowers(unittest.TestCase):
    def test_values(self):
        self.assertAlmostEqual(ls.phase_power(+0.25), 4313225.0, places=3)
        self.assertAlmostEqual(ls.phase_power(-0.25), 4098850.0, places=3)
        self.assertAlmostEqual(ls.phase_power(0.0), 4206037.5, places=3)

    def test_hold_equals_hover(self):
        self.assertAlmostEqual(ls.phase_power(0.0), ab.headline()["hover_incident_power_W"], places=6)


class Kinematics(unittest.TestCase):
    def test_boundaries(self):
        name, a, z, v = ls.state(0.0)
        self.assertEqual((z, v), (0.0, 0.0))
        _, _, z, v = ls.state(2.0)
        self.assertAlmostEqual(z, 0.5, places=12)
        self.assertAlmostEqual(v, 0.5, places=12)
        _, _, z, v = ls.state(4.0)
        self.assertAlmostEqual(z, 1.0, places=12)
        self.assertAlmostEqual(v, 0.0, places=12)
        _, _, z, v = ls.state(6.0)
        self.assertAlmostEqual(z, 1.0, places=12)
        self.assertAlmostEqual(v, 0.0, places=12)

    def test_series_continuous_and_bounded(self):
        rows = ls.timeseries()
        self.assertEqual(len(rows), 601)
        for p, q in zip(rows, rows[1:]):
            self.assertLessEqual(abs(q["velocity_m_s"] - p["velocity_m_s"]), 0.25 * ls.DT + 1e-12)
            self.assertGreaterEqual(q["height_m"], p["height_m"] - 1e-12)
        self.assertTrue(all(0.0 <= r["velocity_m_s"] <= 0.5 + 1e-12 for r in rows))
        self.assertTrue(all(0.0 <= r["height_m"] <= 1.0 + 1e-12 for r in rows))

    def test_velocity_is_derivative_of_height(self):
        rows = ls.timeseries()
        for i in range(1, len(rows) - 1):
            if rows[i - 1]["phase"] == rows[i + 1]["phase"]:
                dzdt = (rows[i + 1]["height_m"] - rows[i - 1]["height_m"]) / (2 * ls.DT)
                self.assertAlmostEqual(dzdt, rows[i]["velocity_m_s"], places=9)


class Energy(unittest.TestCase):
    def test_work_energy_every_sample(self):
        for r in ls.timeseries():
            self.assertAlmostEqual(r["beam_work_J"], r["kinetic_J"] + r["potential_J"], delta=1e-6)

    def test_totals(self):
        last = ls.timeseries()[-1]
        self.assertAlmostEqual(last["potential_J"], 24525.0, places=6)
        self.assertAlmostEqual(last["kinetic_J"], 0.0, places=9)

    def test_hold_does_no_work(self):
        hold = [r for r in ls.timeseries() if r["phase"] == "hold"]
        self.assertTrue(all(abs(r["beam_mechanical_power_W"]) < 1e-9 for r in hold[1:]))


class Output(unittest.TestCase):
    def test_committed_csv_matches(self):
        self.assertEqual(ls.OUT_CSV.read_text(encoding="utf-8"), ls.csv_text(ls.timeseries()))


if __name__ == "__main__":
    unittest.main()

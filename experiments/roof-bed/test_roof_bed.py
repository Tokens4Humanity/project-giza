"""Checks 2 and 3 of PLAN.md, boundaries, monotonic behaviour and hand-computed cases."""
import json
import math
import shutil
import subprocess
import unittest
from pathlib import Path

import cross_check as cc
import roof_bed as rb

DRAW = dict(L=8, d=1.5, rho=2.7, x=1.0, mu=0.2, k=1.25, pull=250, phi=0.8, rhos=2.2, a=0.6, t=6,
            Ebed=0.2, E=50, tp=0.2, Ep=0.3, A=10, eta=0.75, n=6, f=400, pitch=0.5, sigma=45,
            D=0.16, r=0.3, step=0.1)


def draw(**changes):
    return {**DRAW, **changes}


class Weight(unittest.TestCase):                       # check 2
    def test_beam_8_mass(self):
        self.assertAlmostEqual(rb.weight(DRAW, 8) / rb.G / 1000, 50.82, places=2)

    @unittest.skipUnless(shutil.which("node"), "node is needed to load twin/chamber.js")
    def test_same_weight_as_chamber_model(self):
        url = (Path(__file__).resolve().parents[2] / "twin" / "chamber.js").as_uri()
        script = (f"import({json.dumps(url)}).then(m => console.log(JSON.stringify("
                  "[0,1,2,3,4,5,6,7,8].map(i => m.support({length:8,depth:1.5,density:2.7}, i).weight))))")
        out = subprocess.run(["node", "-e", script], capture_output=True, text=True, check=True).stdout
        for beam, theirs in enumerate(json.loads(out), 1):
            hidden = 0 if beam not in rb.END_BEAMS else DRAW["x"]
            exposed_only = rb.weight(DRAW, beam) * rb.exposed(beam) / (rb.exposed(beam) + hidden)
            # That model works in kN and has no hidden breadth.
            self.assertAlmostEqual(theirs * 1000 / exposed_only, 1, places=9)


class BreakIt(unittest.TestCase):                      # check 3
    def test_long_beam_needs_no_support(self):
        limit = 2 * (rb.S + rb.M)
        self.assertTrue(rb.r1_tipping(limit + 0.001))
        self.assertFalse(rb.r1_tipping(limit - 0.001))
        self.assertTrue(rb.decide(draw(L=11), 4, "endon_south_none")["gates"]["tipping"])

    def test_no_friction_needs_no_pier_length(self):
        self.assertEqual(rb.r3_pier(draw(mu=0), rb.weight(DRAW, 4), rb.exposed(4))["B"], 0)

    def test_wide_piece_is_trapped(self):
        self.assertFalse(rb.r5_leaving(draw(a=1.0), 10)["ok"])

    def test_sideways_beam_with_one_wall_removed_tips(self):
        bearing = (DRAW["L"] - rb.S) / 2
        north, south = (-bearing, 0), (rb.S, rb.S + bearing)
        self.assertTrue(rb.supported(rb.S / 2, [north, south]))
        self.assertFalse(rb.supported(rb.S / 2, [north]))
        self.assertFalse(rb.supported(rb.S / 2, [south]))


class AddedAfterResults(unittest.TestCase):
    def test_end_beam_support_area_by_formula_and_by_stepping(self):
        for beam in rb.END_BEAMS:
            for L, x in ((7, 0.2), (8, 0.7), (9, 1.5)):
                by_formula = rb.full_support_margin(draw(L=L, x=x), beam)
                self.assertAlmostEqual(cc.hull_margin(L, rb.exposed(beam), x), by_formula, places=3)

    def test_end_beam_worst_case(self):
        # Shortest beam, least hidden: still supported, but by less than 0.25 m.
        margin = rb.full_support_margin(draw(L=7, x=0.2), 1)
        self.assertTrue(0 < margin < rb.M)
        self.assertFalse(rb.r2_end_beam(0.2, rb.exposed(1)))      # the plan's rule says no

    def test_too_short_to_help_would_tip(self):
        # With no hidden breadth and a beam no longer than the gap, the centre leaves the area.
        self.assertLess(cc.hull_margin(5.0, 0.5, 0.01), 0)

    def test_pier_sliding(self):
        self.assertFalse(rb.pier_slides(draw(mu=0.2, k=1.3), 0.4))   # 0.39
        self.assertTrue(rb.pier_slides(draw(mu=0.2, k=1.4), 0.4))    # 0.42


class Boundaries(unittest.TestCase):
    def test_door(self):
        # The height limit binds: a + 0.15 <= 1.065, so a <= 0.915.
        self.assertTrue(rb.r5_leaving(draw(a=0.9149), 10)["ok"])
        self.assertFalse(rb.r5_leaving(draw(a=0.9151), 10)["ok"])

    def test_end_beam(self):
        self.assertTrue(rb.r2_end_beam(0.52, 0.51))
        self.assertFalse(rb.r2_end_beam(0.50, 0.51))

    def test_sideways_only_for_end_beams(self):
        self.assertIsNone(rb.decide(DRAW, 2, "sideways"))
        self.assertIsNotNone(rb.decide(DRAW, 9, "sideways"))

    def test_decision_matches_gates(self):
        for way in rb.WAYS:
            result = rb.decide(DRAW, 1, way)
            self.assertEqual(result["passes"], all(result["gates"].values()))


class Monotonic(unittest.TestCase):
    W = rb.weight(DRAW, 4)

    def test_pier_length(self):
        length = lambda **c: rb.r3_pier(draw(**c), self.W, rb.exposed(4))["B"]
        self.assertLess(length(mu=0.15), length(mu=0.30))
        self.assertLess(length(k=1.0), length(k=1.5))
        self.assertGreater(length(phi=0.6), length(phi=0.95))

    def test_pull_and_letting_go(self):
        people = lambda **c: rb.r7_pull(draw(**c), self.W, "north")["people"]
        self.assertLess(people(mu=0.15), people(mu=0.30))
        self.assertGreater(people(pull=200), people(pull=300))
        lower = lambda **c: rb.r6_letting_go(draw(**c), 4, 1e5)["lower"]
        self.assertGreater(lower(Ebed=0.05), lower(Ebed=1))

    def test_levers(self):
        needed = lambda **c: rb.r8_levers(draw(**c), 4, self.W)["needed"]
        self.assertGreaterEqual(needed(A=5), needed(A=15))


class ByHand(unittest.TestCase):
    def test_pier_balances_overturning(self):
        W, e = rb.weight(DRAW, 4), rb.exposed(4)
        B = rb.r3_pier(DRAW, W, e)["B"]
        pier_weight = 2200 * rb.G * 0.8 * B * e * rb.H
        self.assertAlmostEqual(1.5 * 0.2 * 1.25 * W * rb.H / ((W + pier_weight) * B / 2), 1)

    def test_weightless_pier(self):
        B = rb.r3_pier(draw(phi=1e-9), 1e5, 1.0)["B"]
        self.assertAlmostEqual(B, 3 * 0.2 * 1.25 * rb.H, places=5)

    def test_people(self):
        # 0.2 * 1.25 * 100 000 N / 250 N = 100 people, 7 in each of 16 files.
        self.assertEqual(rb.r7_pull(DRAW, 1e5, "north"), dict(people=100, ok=True))

    def test_pieces_and_days(self):
        # 8 m3 in 0.5 m cubes: 64 pieces, 6 minutes each, 600 minutes a day.
        result = rb.r5_leaving(draw(a=0.5), 8)
        self.assertEqual((result["pieces"], result["days"]), (64, 0.64))

    def test_levers(self):
        # People give 4*300*5*0.6 = 3600 N; the timber allows more.
        result = rb.r8_levers(draw(n=4, f=300, A=5, eta=0.6, sigma=30, D=0.12, r=0.4), 4, 72000)
        self.assertEqual((result["needed"], result["lifts"]), (10, 30))

    def test_taper_and_bending(self):
        self.assertEqual(rb.r9_taper(8), dict(wrong_from="south", overlap_mm=48.3))
        self.assertAlmostEqual(rb.bending_mpa(DRAW), 0.75 * 2700 * 9.81 * 64 / 1.5 / 1e6)


class Volume(unittest.TestCase):
    def test_pieces_hold_the_stone(self):
        for volume in (0.1, 15.7, rb.r4_bed(DRAW)):
            pieces = rb.r5_leaving(DRAW, volume)["pieces"]
            self.assertGreaterEqual(pieces * DRAW["a"]**3, volume)
            self.assertLess((pieces - 1) * DRAW["a"]**3, volume)

    def test_bed_and_pier(self):
        chamber = rb.S * rb.CHAMBER * rb.H
        self.assertAlmostEqual(rb.r4_bed(DRAW) + chamber * (1 - DRAW["phi"]), chamber)
        pier = rb.r3_pier(DRAW, rb.weight(DRAW, 4), rb.exposed(4))
        self.assertAlmostEqual(pier["volume"], math.prod((DRAW["phi"], pier["B"], rb.exposed(4), rb.H)))


if __name__ == "__main__":
    unittest.main()

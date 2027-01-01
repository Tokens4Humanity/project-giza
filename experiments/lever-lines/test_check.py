"""Hand-computed cases for check.py.

Run: python3 experiments/lever-lines/test_check.py
"""
import json
import math
import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check  # noqa: E402
import second_model  # noqa: E402

# A block 1.2 m square with a 0.1 m margin needs a step 0.7 m deep.
P = {"footprint": 1.44, "margin": 0.1, "reach": 1.4, "leverReset": 2}


def sim(times, spread=0.0, blocks=200):
    return check.simulate(times, spread, blocks, 50, random.Random("test"))


class Stages(unittest.TestCase):
    def test_need(self):
        self.assertAlmostEqual(check.need_depth(P), 0.7)

    def test_courses_join_until_deep_enough(self):
        # With k = 0.5 the step needs 1.4 m of rise.
        self.assertEqual(check.group([.8, .8, 1.5, .5, .5, .5], .7, k=.5),
                         [[.8, .8], [1.5], [.5, .5, .5]])

    def test_shallow_last_group_joins_the_one_below(self):
        self.assertEqual(check.group([.8, .8, 1.5, .5], .7, k=.5), [[.8, .8], [1.5, .5]])

    def test_only_group_stays_when_shallow(self):
        self.assertEqual(check.group([.5], .7, k=.5), [[.5]])
        self.assertEqual(check.group([], .7), [])

    def test_slope(self):
        self.assertAlmostEqual(check.K, 115.15 / 146.6)


class Spacing(unittest.TestCase):
    def test_lines_on_half_the_perimeter(self):
        # Face for one line: 1.2 + 2 x 1.4 = 4 m. Side at half height: 115.15 m.
        self.assertEqual(check.line_count(73.3, P), 57)   # 230.3 / 4 = 57.6

    def test_never_less_than_one(self):
        self.assertEqual(check.line_count(146.5, P), 1)

    def test_stage_time(self):
        # 0.813 m rise moves 0.6386 m sideways: 200 s + 67.23 s, then 120 s reset.
        sideways = 20 * (115.15 / 146.6 * .813) / .19
        self.assertAlmostEqual(check.stage_time(.813, 2.0, P), 200 + sideways + 120)
        # A 5 t block doubles the lift and the move, not the reset.
        self.assertAlmostEqual(check.stage_time(.813, 5.0, P), 2 * (200 + sideways) + 120)


class Strips(unittest.TestCase):
    def test_depth_is_k_times_the_rises_above_in_the_stage(self):
        got = check.strip_depths([[.6, .7, .8], [1.0]], k=.5)
        for a, b in zip(got, [.75, .4, 0, 0]):
            self.assertAlmostEqual(a, b)
        self.assertEqual(len(got), 4)

    def test_volume_of_one_course(self):
        rows = check.courses()
        i = check.first_course(40)
        volumes = [(100.0, 1e9)] * len(rows)
        stages = [[rows[i][1], rows[i + 1][1]]]
        out = check.left_out([i, i + 1], stages, P, volumes)
        a, h = rows[i]
        side = 230.3 * (1 - (a + h / 2) / 146.6)
        self.assertAlmostEqual(out[i][0], 2 * side * h * check.K * rows[i + 1][1])
        self.assertEqual(out[i][1], 50.0)          # casing of two faces of four
        self.assertEqual(out[i + 1][0], 0.0)       # top course of the stage


class ZeroSpread(unittest.TestCase):
    def test_one_stage(self):
        interval, up = sim([7.0])
        self.assertAlmostEqual(interval, 7)
        self.assertAlmostEqual(up, 7)

    def test_slow_stage_on_top_makes_blocks_wait(self):
        # Stage 1 takes 1, stage 2 takes 3. A block is ready after 1 but
        # stage 2 frees only 3 after the last move, then needs 3: 6 in all.
        interval, up = sim([1.0, 3.0])
        self.assertAlmostEqual(interval, 3)
        self.assertAlmostEqual(up, 6)

    def test_slow_stage_at_the_bottom(self):
        interval, up = sim([3.0, 1.0])
        self.assertAlmostEqual(interval, 3)
        self.assertAlmostEqual(up, 4)

    def test_equal_stages(self):
        interval, up = sim([2.0] * 5)
        self.assertAlmostEqual(interval, 2)
        self.assertAlmostEqual(up, 10)


class Uneven(unittest.TestCase):
    def test_one_stage_keeps_its_mean(self):
        interval, up = sim([100.0], .6, 100000)
        self.assertLess(abs(interval - 100), 2)
        self.assertLess(abs(up - 100), 2)

    def test_two_equal_exponential_like_stages_slow_down(self):
        interval, up = sim([100.0, 100.0], .6, 20000)
        self.assertGreater(interval, 110)
        self.assertGreater(up, 200)

    def test_same_stream_same_answer(self):
        self.assertEqual(sim([1.0, 2.0], .4), sim([1.0, 2.0], .4))


class SecondModel(unittest.TestCase):
    def test_patched_copy_with_published_rules_is_exact(self):
        inputs = json.loads((Path(check.__file__).resolve().parents[1]
                             / "whole-build/inputs.json").read_text())["inputs"]
        p = {}
        for row in inputs:
            mid = (row["low"] + row["high"]) / 2
            p[row["id"]] = round(mid) if row["scale"] in ("int", "logint") else mid
        years = check.patched_years(check.Published)
        for kind in check.KINDS:
            self.assertEqual(years(kind, p), second_model.years(kind, p))


if __name__ == "__main__":
    unittest.main()

# SPDX-License-Identifier: Apache-2.0
"""Checks on the re-read course levels and on the table in web/courses.html.

Expected values come from Petrie's printed text or were worked by hand from the plate.
Run python3 experiments/course-levels/test_courses.py from the repository root.
"""
import re
import unittest
from html.parser import HTMLParser

import courses

TWIN = (courses.ROOT / "twin/model.js").read_text(encoding="utf-8")


class Table(HTMLParser):
    """Body rows of the only table on the page, as lists of cell text."""

    def __init__(self, content):
        super().__init__()
        self.rows, self.body, self.cell = [], False, False
        self.feed(content)
        self.close()

    def handle_starttag(self, tag, attrs):
        self.body = self.body or tag == "tbody"
        if self.body and tag == "tr":
            self.rows.append([])
        self.cell = self.body and tag in ("th", "td")
        if self.cell:
            self.rows[-1].append("")

    def handle_endtag(self, tag):
        self.body = self.body and tag != "tbody"
        self.cell = False

    def handle_data(self, data):
        if self.cell:
            self.rows[-1][-1] += data


class LevelTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = courses.load()
        cls.course = {row["course"]: row for row in cls.rows}

    def test_every_northeast_course_and_no_invented_southwest_level(self):
        self.assertEqual([row["course"] for row in self.rows], list(range(1, 204)))
        self.assertNotIn(None, [row["ne_in"] for row in self.rows])
        missing = [row["course"] for row in self.rows if row["sw_in"] is None]
        self.assertEqual(missing, [202, 203])
        for n in missing:
            self.assertIsNone(self.course[n]["thick_sw_m"])

    def test_levels_rise_at_both_corners(self):
        for corner in ("ne_in", "sw_in"):
            levels = [row[corner] for row in self.rows if row[corner] is not None]
            self.assertTrue(all(b > a for a, b in zip(levels, levels[1:])), corner)

    def test_numbers_petrie_also_prints_in_his_text(self):
        # Chapter VI, section 25: the level near the top at both corners, in inches.
        self.assertEqual(self.course[201]["ne_in"], 5407.9)
        self.assertEqual(self.course[201]["sw_in"], 5409.2)
        # Section 32: the 19th course is 38.1 inches thick at N.E. and 39.1 at S.W.
        for corner, thick in (("ne_in", 38.1), ("sw_in", 39.1)):
            self.assertAlmostEqual(self.course[19][corner] - self.course[18][corner], thick, places=6)
        # Same section: none so large for 11 courses before it and 14 after it.
        northeast = {n: self.course[n]["thick_ne_m"] for n in self.course}
        self.assertTrue(all(northeast[n] < northeast[19] for n in [*range(8, 19), *range(20, 34)]))

    def test_course_levels_petrie_prints_in_section_146(self):
        # Page 184: "The 25th course is at 885.0", "The 50th course is at 1697.6".
        self.assertEqual(self.course[25]["ne_in"], 885.0)
        self.assertEqual(self.course[50]["ne_in"], 1697.6)
        # Same page, "Mean course level". The base of a course is the top of the one below.
        printed = {180: 4954.3, 164: 4620.6, 143: 4138.3, 115: 3445.9, 116: 3472.6, 97: 2945.8, 89: 2711.2,
                   90: 2749.6, 73: 2317.8, 66: 2112.4, 67: 2146.9, 43: 1460.9, 34: 1137.7, 35: 1187.2}
        for n, level in printed.items():
            mean = (self.course[n]["ne_in"] + self.course[n]["sw_in"]) / 2
            # The mean of two tenths can end in 0.05, which he rounds either way.
            self.assertLessEqual(abs(mean - level), 0.05 + 1e-9, n)

    def test_disputed_levels_match_a_reading_published_in_2006(self):
        # Northeast thickness in cm, transcribed from the same plate by someone else:
        # https://www.cheops-pyramide.ch/khufu-pyramid/stonecourses-pyramid.html
        published = {36: 104.4, 37: 97.0, 50: 71.1, 51: 67.6, 73: 64.3, 74: 77.2, 75: 73.7, 89: 57.7, 90: 97.8,
                     105: 67.1, 106: 63.5, 121: 73.9, 122: 66.0, 125: 63.0, 126: 58.4, 135: 53.8, 136: 60.2,
                     137: 56.6, 138: 65.3, 157: 53.8, 158: 54.9, 159: 52.3, 160: 54.6, 161: 52.6, 175: 51.6, 176: 52.1}
        for n, thick in published.items():
            self.assertAlmostEqual(self.course[n]["thick_ne_m"] * 100, thick, delta=0.07, msg=n)

    def test_southwest_levels_fit_the_lines_drawn_on_the_plate(self):
        # Thickness in inches, measured on the scan at the nearest of the four lines in each bar.
        for n, line in {101: 32.3, 102: 29.4, 157: 21.4, 158: 20.9, 162: 23.3, 163: 22.9}.items():
            self.assertAlmostEqual(self.course[n]["thick_sw_m"] / courses.INCH, line, delta=0.2, msg=n)

    def test_worked_by_hand(self):
        # 58.6 in x 0.0254 = 1.48844 m
        self.assertAlmostEqual(self.course[1]["top_m"], 1.48844, places=6)
        self.assertAlmostEqual(self.course[1]["thick_ne_m"], 1.48844, places=6)
        # 1187.4 - 1137.6 = 49.8 in = 1.26492 m, and 1186.9 - 1137.7 = 49.2 in = 1.24968 m
        self.assertAlmostEqual(self.course[35]["thick_ne_m"], 1.26492, places=6)
        self.assertAlmostEqual(self.course[35]["thick_sw_m"], 1.24968, places=6)
        # 1137.6 - 1111.4 = 26.2 in = 0.66548 m
        self.assertAlmostEqual(self.course[34]["thick_ne_m"], 0.66548, places=6)
        # 30.15996 / 146.6 = 0.20573, 1 - 0.79427 cubed = 0.49892
        self.assertAlmostEqual(self.course[35]["below"], 0.49892, places=5)

    def test_volume_below_a_level(self):
        # Halfway up, the pyramid that is left has half the size, so one eighth of the volume.
        self.assertAlmostEqual(courses.below(courses.HEIGHT / 2), 7 / 8)
        self.assertEqual(courses.below(0), 0)
        self.assertEqual(courses.below(courses.HEIGHT), 1)
        # Independent of the closed form: add up 20,000 square slices.
        slices, z = 20000, self.course[101]["top_m"]
        total = sum((1 - (k + .5) / slices) ** 2 for k in range(slices))
        under = sum((1 - (k + .5) / slices) ** 2 for k in range(slices)
                    if (k + .5) / slices * courses.HEIGHT < z)
        self.assertAlmostEqual(self.course[101]["below"], under / total, places=3)

    def test_only_the_reported_levels_differ_from_the_3d_model(self):
        first = [float(x) for x in re.search(r"levels = \[(.*?)\]", TWIN, re.S)[1].split(",") if x.strip()][1:]
        self.assertEqual(len(first), 203)
        reported = {36: 1229.5, 50: 1697.0, 73: 2317.8, 74: 2348.6, 89: 2710.5, 105: 3201.5, 125: 3721.6,
                    135: 3955.3, 137: 3997.3, 157: 4462.1, 159: 4505.0, 160: 4528.8, 175: 4845.7}
        self.assertEqual({n: row["earlier_ne_in"] for n, row in self.course.items()
                          if row["earlier_ne_in"] is not None}, reported)
        # The model may adopt a corrected level later. Any other difference is an error here.
        for row, level in zip(self.rows, first):
            self.assertIn(level, (row["ne_in"], row["earlier_ne_in"]), row["course"])
        self.assertIn(f"differs from this table in {len(reported)} levels", courses.PAGE.read_text(encoding="utf-8"))

    def test_same_ideal_pyramid_as_the_3d_model(self):
        self.assertEqual(courses.HEIGHT, float(re.search(r"H = ([\d.]+)", TWIN)[1]))
        self.assertEqual(courses.SIDE, 2 * float(re.search(r"R = ([\d.]+)", TWIN)[1]))


class PageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = courses.load()
        cls.html = courses.PAGE.read_text(encoding="utf-8")
        cls.table = Table(cls.html).rows

    def test_table_is_built_from_the_csv(self):
        self.assertEqual(courses.render(self.html, self.rows), self.html)
        self.assertEqual(len(self.table), 203)

    def test_cells_a_reader_can_check(self):
        # Plate in inches, top in m, thickness at each corner in m, volume below.
        self.assertEqual(self.table[34], ["35", "1187.4", "30.16", "1.26", "1.25", "49.9%"])
        self.assertEqual(self.table[202], ["203", "5451.8", "138.48", "0.54", "not given", "99.98%"])

    def test_doubtful_levels_carry_a_question_mark(self):
        self.assertEqual([row[0] for row in self.table if "?" in row[1]], ["74", "105", "121", "135", "137", "157"])

    def test_corner_agreement_quoted_on_the_page(self):
        inches = {c: [0] + [r[c] for r in self.rows if r[c] is not None] for c in ("ne_in", "sw_in")}
        gaps = [abs((inches["ne_in"][n] - inches["ne_in"][n - 1])
                    - (inches["sw_in"][n] - inches["sw_in"][n - 1])) * 2.54 for n in range(1, 202)]
        close = sum(gap <= 5 for gap in gaps)
        self.assertIn(f"{close} of the {len(gaps)} courses", " ".join(self.html.split()))

    def test_opening_words_match_course_35(self):
        # The page is readable before the script runs.
        text = " ".join(re.sub(r"<[^>]+>|&nbsp;", " ", self.html).split())
        self.assertIn("1.26 m", text)
        self.assertIn("The one below it is 0.67 m", text)
        self.assertRegex(text, r"50% of the volume is below this level\. Part of it is natural rock")


if __name__ == "__main__":
    unittest.main()

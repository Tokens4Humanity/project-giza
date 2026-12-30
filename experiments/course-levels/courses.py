# SPDX-License-Identifier: Apache-2.0
"""Rebuild the table in web/courses.html from the re-read levels in plate8.csv.

python3 experiments/course-levels/courses.py          write the table
python3 experiments/course-levels/courses.py --check  fail if it is out of date
"""
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGE = ROOT / "web/courses.html"
START, END = "<!-- courses:start -->", "<!-- courses:end -->"
INCH = 0.0254
HEIGHT, SIDE = 146.6, 230.3  # ideal pyramid in metres, as in twin/model.js


def below(z):
    """Share of the ideal pyramid's volume under height z."""
    return 1 - (1 - z / HEIGHT) ** 3


def load():
    """One record per course. Levels keep Petrie's inches, the rest is in metres."""
    with open(Path(__file__).with_name("plate8.csv"), newline="", encoding="utf-8") as file:
        rows = [{key: value or None for key, value in row.items()} for row in csv.DictReader(file)]
    before = {"ne": 0, "sw": 0}
    for row in rows:
        row["course"] = int(row["course"])
        for key in ("ne_in", "sw_in", "earlier_ne_in"):
            row[key] = row[key] and float(row[key])
        for corner in before:
            level = row[corner + "_in"]
            row[f"thick_{corner}_m"] = level and (level - before[corner]) * INCH
            before[corner] = level
        row["top_m"] = row["ne_in"] * INCH
        row["below"] = below(row["top_m"])
    return rows


def cells(row):
    southwest = "not given" if row["thick_sw_m"] is None else f'{row["thick_sw_m"]:.2f}'
    return (f'{row["ne_in"]:.1f}{" ?" if row["reading"] == "doubtful" else ""}', f'{row["top_m"]:.2f}',
            f'{row["thick_ne_m"]:.2f}', southwest, f'{row["below"] * 100:.{2 if row["below"] > .99 else 1}f}%')


def render(page, rows):
    before, _, rest = page.partition(START)
    _, end, after = rest.partition(END)
    if not end:
        raise ValueError("Missing table markers in " + PAGE.name)
    table = "\n".join(f'<tr><th scope="row">{row["course"]}</th>' + "".join(f"<td>{text}</td>" for text in cells(row)) + "</tr>"
                      for row in rows)
    return before + START + "\n" + table + "\n" + end + after


if __name__ == "__main__":
    page = PAGE.read_text(encoding="utf-8")
    fresh = render(page, load())
    if "--check" in sys.argv[1:]:
        if fresh != page:
            raise SystemExit("Run python3 experiments/course-levels/courses.py and commit web/courses.html")
    else:
        PAGE.write_text(fresh, encoding="utf-8")
    print("203 courses in web/courses.html")

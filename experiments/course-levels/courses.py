# SPDX-License-Identifier: Apache-2.0
"""Petrie's course levels at two corners, read again from Plate VIII into plate8.csv."""
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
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

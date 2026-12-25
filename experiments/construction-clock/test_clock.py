# SPDX-License-Identifier: Apache-2.0
"""Checks on the clock. The log audit does not use simulator state."""
import json
import statistics
import subprocess
import sys
import tempfile
import unittest
from collections import defaultdict
from pathlib import Path

from clock import SHIFT, Config, Sim, bound_m, simulate
from stress import capacity, pace
from study import HERE, comparison, outputs


def audit_summit(log):
    """Check unloading places, queue room and turnaround from the log."""
    c, n = log["config"], len(log["edges_m"]) - 1
    if c["top_slots"] is None:
        return
    busy, waiting, coming = {}, set(), set()
    for e in log["events"]:
        crew = e.get("crew")
        if e["event"] == "enter" and e["dir"] == "up" and e["seg"] == n - 1:
            coming.add(crew)
            if c["top_room"] is not None:
                assert len(coming) + len(waiting) + len(busy) <= \
                    c["top_slots"] + c["top_room"], "summit overfull"
        elif e["event"] == "deliver":
            coming.remove(crew)
            waiting.add(crew)
        elif e["event"] == "unload":
            waiting.remove(crew)
            busy[crew] = e["t"]
            assert len(busy) <= c["top_slots"], "too many crews unloading"
        elif e["event"] == "return":
            spent = e["t"] - busy.pop(crew) - round(c["top_min"] * 60000)
            assert c["vary_work"] or spent == 0 or (spent > 0 and c["stock_max"] is not None)


def audit_setting(log):
    """Follow every block from the sled to its seat, from the log alone."""
    c = log["config"]
    stock, teams, done = [], {}, 0
    if c["set_teams"] is None:
        return
    for e in log["events"]:
        if e["event"] == "return":
            stock.append(e["load"])
        elif e["event"] == "set-start":
            assert stock.pop(0) == e["load"], "blocks out of order"
            assert e["team"] not in teams, "team in two places"
            teams[e["team"]] = (e["load"], e["t"])
            assert len(teams) <= c["set_teams"]
        elif e["event"] == "set":
            load, start = teams.pop(e["team"])
            assert load == e["load"]
            if not c["vary_work"]:
                assert e["t"] - start == round(c["set_min"] * 60000)
            done += 1
        # A block handed straight to a free team passes through the stock.
        if c["stock_max"] is not None:
            assert len(stock) <= c["stock_max"] + (e["event"] == "return")
    assert done == log["summary"]["set"]


def audit(log):
    """Re-derive safety and totals from the event log alone."""
    c, n = log["config"], len(log["edges_m"]) - 1
    legs, where, count = defaultdict(list), {}, defaultdict(int)
    shut, last = {}, 0
    steady = not (c["vary_move"] or c["pace"] or c["restart_s"])
    for e in log["events"]:
        assert e["t"] >= last, "log out of order"
        last = e["t"]
        count[e["event"]] += 1
        if e["event"] in ("close", "open"):
            shut[e["seg"]] = e["event"] == "close"
        if e["event"] != "enter":
            continue
        seg, up, crew = e["seg"], e["dir"] == "up", e["crew"]
        assert not shut.get(seg), "entered a closed segment"
        node = seg if up else seg + 1
        old, free = where.get(crew, (0, 0))
        assert old == node, "crew jumped"
        assert e["t"] >= free, "crew in two places"
        speed = c["v_up"] if up else c["v_down"]
        span = log["edges_m"][seg + 1] - log["edges_m"][seg]
        if steady:
            assert abs((e["until"] - e["t"]) / 1000 * speed - span) < 0.01
        if up and seg == 0 and c["supply_min"]:
            count["taken"] += 1
            assert count["taken"] <= c["supply_start"] + count["block"]
        where[crew] = (seg + 1 if up else seg, e["until"])
        legs[seg].append((e["t"], e["until"], up))
    for seg, items in legs.items():
        for i, (a, b, up) in enumerate(items):
            for x, y, other in items[i + 1:]:
                if x >= b:
                    continue
                if up != other:
                    assert c["dedicated"], "opposing crews in one segment"
                else:
                    speed = c["v_up"] if up else c["v_down"]
                    assert (x - a) / 1000 * speed >= c["gap_m"] - 0.01
                    assert (y - b) / 1000 * speed >= c["gap_m"] - 0.01, \
                        "overtaking"
    if c["crews"]:
        assert len(where) <= c["crews"]
    assert all(0 <= node <= n for node, _ in where.values())
    s = log["summary"]
    assert count["deliver"] == s["delivered"]
    assert count["home"] == s["returned"]
    assert count["return"] == s["unloaded"]
    audit_summit(log)
    audit_setting(log)
    assert count["dispatch"] == s["dispatched"]


class ClockTest(unittest.TestCase):
    def test_published_verdicts(self):
        rows = comparison()
        self.assertEqual(len(rows), 42)
        for r in rows:
            self.assertEqual(r["sustains"], r["published_sustains"], r)
            self.assertEqual(r["delivered"], r["published_delivered"], r)
            self.assertLessEqual(
                abs(r["returned"] - r["published_returned"]), 1, r)

    def test_threshold_brackets_the_bound(self):
        for dt in (8, 15):
            edge = bound_m(dt, margin_s=5)
            self.assertTrue(
                simulate(interval_min=dt, spacing_m=edge - .1)[0]["sustains"])
            self.assertFalse(
                simulate(interval_min=dt, spacing_m=edge + .1)[0]["sustains"])

    def test_one_crew_by_hand(self):
        s, _ = simulate(crews=1, interval_min=1, spacing_m=None)
        lane = 73.3 * 101 ** .5
        cycle = lane / .3 + 300 + lane
        n = int((28800 - lane / .3) // cycle) + 1
        self.assertEqual(s["delivered"], n)

    def test_logs_are_safe_in_every_mode(self):
        for policy in ("loaded-priority", "alternating"):
            for spacing in (50, 100, 150, 333, None):
                for crews in (1, 5, 8, 13, None):
                    for bay_up in (1, 2, None):
                        for closures in ((), ((0, 60, 20), (0, 70, 30))):
                            with self.subTest(policy=policy, spacing=spacing,
                                              crews=crews, bay_up=bay_up,
                                              closures=closures):
                                audit(simulate(
                                    policy=policy, spacing_m=spacing,
                                    crews=crews, bay_up=bay_up,
                                    closures=closures)[1])

    def test_summit_limits(self):
        for policy in ("loaded-priority", "alternating"):
            for spacing in (100, 150, None):
                for slots in (1, 2):
                    for room in (0, 1, None):
                        for crews in (8, 16, None):
                            with self.subTest(policy=policy, slots=slots,
                                              spacing=spacing, room=room,
                                              crews=crews):
                                s, log = simulate(
                                    policy=policy, spacing_m=spacing,
                                    crews=crews, bay_up=2, top_min=10,
                                    top_slots=slots, top_room=room)
                                audit(log)
                                late = [e for e in log["events"]
                                        if e["event"] == "return"
                                        and e["t"] > SHIFT * .75]
                                self.assertTrue(late, "stopped unloading")

    def test_returning_crews_use_the_gap_before_a_full_summit(self):
        # A loaded crew that cannot enter must not hold crews at the summit.
        _, log = simulate(crews=12, bay_up=2, top_min=10, top_slots=1,
                          top_room=0)
        n, busy = len(log["edges_m"]) - 1, None
        for e in log["events"]:
            if e["event"] == "unload":
                busy = e["t"] + 600000
            if e["event"] == "wait" and e["node"] == n and \
                    e["dir"] == "down" and e["reason"] == "loaded crew due":
                clear = (log["edges_m"][n] - log["edges_m"][n - 1]) * 1000
                self.assertFalse(busy and busy - e["t"] > clear + 5000, e)

    def test_one_unloading_place_by_hand(self):
        # With room to queue, one place works nonstop after the first load.
        first = 73.3 * 101 ** .5 / .3 / 60
        for minutes in (10, 15, 20, 30):
            s, _ = simulate(crews=16, bay_up=2, top_min=minutes, top_slots=1)
            self.assertEqual(s["unloaded"], int((480 - first) // minutes))

    def test_setting_limits(self):
        for policy in ("loaded-priority", "alternating"):
            for teams in (1, 3):
                for stock in (0, 4, None):
                    for slots, room in ((None, None), (1, 0), (2, 1)):
                        for minutes in (7, 30):
                            with self.subTest(policy=policy, teams=teams,
                                              stock=stock, slots=slots,
                                              minutes=minutes):
                                audit(simulate(
                                    policy=policy, crews=12, bay_up=2,
                                    top_min=10, top_slots=slots,
                                    top_room=room, set_teams=teams,
                                    set_min=minutes, stock_max=stock)[1])

    def test_setting_rate_by_hand(self):
        # Two teams never idle once blocks pile up: each sets one per cycle.
        lane = 73.3 * 101 ** .5 / .3 / 60
        s, _ = simulate(crews=12, bay_up=2, top_min=10, set_teams=2,
                        set_min=30)
        hand = sum(int((480 - lane - 10 - late) // 30) for late in (0, 8))
        self.assertEqual(s["set"], hand)

    def test_ample_setting_changes_nothing_on_the_lane(self):
        free = simulate(crews=12, bay_up=2)[0]
        ample = simulate(crews=12, bay_up=2, set_teams=12, set_min=20,
                         stock_max=0)[0]
        for key in ("delivered", "unloaded", "returned", "sustains"):
            self.assertEqual(free[key], ample[key])

    def test_ample_summit_changes_nothing(self):
        for policy in ("loaded-priority", "alternating"):
            free = simulate(policy=policy, crews=12, bay_up=2)[0]
            ample = simulate(policy=policy, crews=12, bay_up=2,
                             top_slots=12, top_room=0)[0]
            self.assertEqual(free, ample)

    def test_audit_catches_a_collision(self):
        _, log = simulate(dedicated=True)
        audit(log)
        log["config"]["dedicated"] = False
        with self.assertRaisesRegex(AssertionError, "opposing"):
            audit(log)

    def test_tight_bays_never_deadlock(self):
        for spacing in (50, 100, 150, 200):
            for crews in (8, 16, 40):
                _, log = simulate(policy="alternating", spacing_m=spacing,
                                  crews=crews, bay_up=1, bay_down=1)
                late = [e for e in log["events"] if e["event"] == "deliver"
                        and e["t"] > SHIFT * .75]
                self.assertTrue(late, (spacing, crews))

    def test_every_held_crew_logs_a_reason(self):
        # A crew that finished a segment must move on, wait, or finish.
        for policy in ("loaded-priority", "alternating"):
            _, log = simulate(policy=policy, closures=((3, 120, 60),))
            rows = defaultdict(list)
            for e in log["events"]:
                if "crew" in e:
                    rows[e["crew"]].append(e)
            for items in rows.values():
                for e, after in zip(items, items[1:] + [None]):
                    if e["event"] == "enter" and e["until"] < SHIFT:
                        self.assertIsNotNone(after)
                        self.assertEqual(after["t"], e["until"])

    def test_varied_logs_are_safe(self):
        for policy in ("loaded-priority", "alternating"):
            for spacing in (50, 100, 150):
                for crews in (8, 20):
                    for seed in range(4):
                        with self.subTest(policy=policy, spacing=spacing,
                                          crews=crews, seed=seed):
                            _, log = simulate(
                                policy=policy, spacing_m=spacing,
                                crews=crews, bay_up=2, top_min=10,
                                top_slots=2, top_room=0, set_teams=4,
                                stock_max=6, vary_move=.3, vary_work=.5,
                                supply_min=8, vary_supply=1, seed=seed,
                                pace=pace(25) if seed % 2 else (),
                                restart_s=60 if seed > 1 else 0)
                            audit(log)
                            self.assertTrue(any(
                                e["event"] == "deliver" and
                                e["t"] > SHIFT * .75
                                for e in log["events"]), "stopped")

    def test_variation_keeps_the_mean(self):
        sim = Sim(Config(vary_move=.2))
        got = [sim.factor(.2, "up", load) for load in range(20000)]
        self.assertAlmostEqual(statistics.mean(got), 1, delta=.01)
        self.assertAlmostEqual(statistics.pstdev(got), .2, delta=.01)

    def test_steady_supply_by_hand(self):
        # One block every 12 minutes, the first in stock, hauled at once.
        lane = 73.3 * 101 ** .5 / .3 / 60
        s, _ = simulate(crews=12, bay_up=2, supply_min=12)
        self.assertEqual(s["delivered"], int((480 - lane) // 12) + 1)

    def test_matching_supply_changes_nothing(self):
        free = simulate(crews=12, bay_up=2)[0]
        fed = simulate(crews=12, bay_up=2, supply_min=8)[0]
        for key in ("delivered", "returned", "sustains"):
            self.assertEqual(free[key], fed[key])

    def test_steady_pace_equals_a_slower_speed(self):
        slow = simulate(crews=12, bay_up=2, v_up=.15)[0]
        paced = simulate(crews=12, bay_up=2, pace=(.5,) * 8, gap_m=20)[0]
        for key in ("delivered", "returned"):
            self.assertAlmostEqual(slow[key], paced[key], delta=1)

    def test_heat_equation_matches_the_worked_example(self):
        self.assertAlmostEqual(capacity(32), .51, delta=.005)

    def test_make_log_passes_the_stress_inputs(self):
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder) / "case.json"
            run = [sys.executable, str(HERE / "make_log.py"), str(out)]
            subprocess.run([*run, "--speed", ".27", "--heat", "25",
                            "--vary", ".1", "--vary-work", ".3",
                            "--restart", "30", "--supply", "9",
                            "--vary-supply", "1", "--ready", "4",
                            "--seed", "7"], check=True, capture_output=True)
            log = json.loads(out.read_text(encoding="utf-8"))
            bad = subprocess.run([*run, "--heat", "50"], capture_output=True)
        audit(log)
        want = dict(v_up=.27, pace=list(pace(25)), vary_move=.1,
                    vary_work=.3, restart_s=30, supply_min=9, vary_supply=1,
                    supply_start=4, seed=7)
        self.assertEqual({k: log["config"][k] for k in want}, want)
        self.assertEqual(bad.returncode, 2)

    def test_repeatable(self):
        self.assertEqual(simulate(crews=9), simulate(crews=9))

    def test_bad_inputs(self):
        for bad in ({"crews": 0}, {"spacing_m": 10}, {"policy": "none"},
                    {"v_up": 0}, {"top_slots": 0}, {"top_room": 1},
                    {"set_teams": 0}, {"stock_max": 3}, {"vary_move": -1},
                    {"supply_min": 0}, {"vary_supply": 1}, {"pace": (1, 1)},
                    {"restart_s": -1}, {"closures": ((99, 1, 1),)}):
            with self.assertRaises(ValueError):
                simulate(**bad)

    def test_stored_outputs_are_current(self):
        for name, text in outputs().items():
            self.assertEqual((HERE / name).read_text(encoding="utf-8"),
                             text, name)


if __name__ == "__main__":
    unittest.main()

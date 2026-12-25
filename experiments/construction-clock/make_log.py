# SPDX-License-Identifier: Apache-2.0
"""Write a log for any inputs, to open in web/replay.html."""
import argparse
import json
from pathlib import Path

from stress import pace
from study import replay_text

if __name__ == "__main__":
    p = argparse.ArgumentParser(
        description=__doc__,
        formatter_class=argparse.ArgumentDefaultsHelpFormatter)
    p.add_argument("output", type=Path)
    p.add_argument("--policy", default="loaded-priority",
                   choices=("loaded-priority", "alternating"))
    for flag, key, kind, default, text in (
            ("--crews", "crews", int, 12, "hauling crews"),
            ("--interval", "interval_min", float, 8, "minutes per dispatch"),
            ("--bays", "spacing_m", float, 100, "meters between bays"),
            ("--unload", "top_min", float, 10, "minutes to unload"),
            ("--places", "top_slots", int, 2, "unloading places"),
            ("--queue", "top_room", int, 0, "crews queued at the summit"),
            ("--reload", "base_min", float, 0, "minutes to reload at base"),
            ("--set", "set_min", float, 30, "minutes to set a block"),
            ("--teams", "set_teams", int, 4, "setting teams"),
            ("--stock", "stock_max", int, 6, "blocks waiting to be set"),
            ("--speed", "v_up", float, 0.30, "loaded speed in m/s"),
            ("--restart", "restart_s", float, 0,
             "seconds lost when a stopped sled moves again"),
            ("--vary", "vary_move", float, 0,
             "spread of trip times, 0.1 for 10%%"),
            ("--vary-work", "vary_work", float, 0,
             "spread of unloading and setting times"),
            ("--supply", "supply_min", float, None,
             "mean minutes per quarry block, no limit if left out"),
            ("--vary-supply", "vary_supply", float, 0,
             "spread of the time between quarry blocks"),
            ("--ready", "supply_start", int, 1,
             "blocks at the base at the start, with --supply"),
            ("--seed", "seed", int, 0, "another draw of the random times")):
        p.add_argument(flag, dest=key, type=kind, default=default, help=text)
    p.add_argument("--fatigue", action="store_true",
                   help="slow loaded crews after midday, as in stress.py")
    p.add_argument("--heat", type=float, metavar="WBGT",
                   help="add heat to the fatigue, 12.6 to 33.4 C")
    config = vars(p.parse_args())
    out, tired = config.pop("output"), config.pop("fatigue")
    heat = config.pop("heat")
    if heat is not None and not 12.6 <= heat <= 33.4:
        p.error("--heat must be between 12.6 and 33.4")
    if tired or heat is not None:
        config["pace"] = pace(heat)
    title = (f"{config['crews']} crews · {config['top_slots']} places · "
             f"{config['set_teams']} teams at {config['set_min']:g} min")
    try:
        text = replay_text(out.stem, title, {**config, "bay_up": 2})
    except ValueError as error:
        p.error(str(error))
    out.write_text(text, encoding="utf-8")
    done = json.loads(text)["summary"]
    print(f"{out}: {title}")
    print(f"{done['delivered']} reached the summit, {done['set']} set")

# SPDX-License-Identifier: Apache-2.0
"""Write a log for any inputs, to open in web/replay.html."""
import argparse
from pathlib import Path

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
            ("--stock", "stock_max", int, 6, "blocks waiting to be set")):
        p.add_argument(flag, dest=key, type=kind, default=default, help=text)
    config = vars(p.parse_args())
    out = config.pop("output")
    title = (f"{config['crews']} crews · {config['top_slots']} places · "
             f"{config['set_teams']} teams at {config['set_min']:g} min")
    try:
        text = replay_text(out.stem, title, {**config, "bay_up": 2})
    except ValueError as error:
        p.error(str(error))
    out.write_text(text, encoding="utf-8")
    print(f"{out}: {title}")

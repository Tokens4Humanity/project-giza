"""Second model: courses and yearly averages, no days, stocks or postings.

Written from the README's rules, not from the engine. Standard library only.
Reads draws as JSON lines {"id", "p"} on standard input or from a file, writes years.
Usage: python3 experiments/whole-build/second_model.py draws.jsonl
"""
import json, math, sys
from pathlib import Path

H, HALF, G = 146.6, 115.15, 9.81
FACE = H / HALF
KINDS = ("straight", "wrap", "edge", "internal", "levers")
PETRIE = None


def heights():
    """Course levels, read from the twin's own table."""
    global PETRIE
    if PETRIE is None:
        import re
        text = (Path(__file__).resolve().parents[2] / "twin/model.js").read_text()
        body = re.search(r"export const levels = \[(.*?)\]", text, re.S)
        PETRIE = [float(v) * 0.0254 for v in re.findall(r"[\d.]+", body.group(1))]
    top = PETRIE[-1]
    return PETRIE + [top + (H - top) * i / 14 for i in range(1, 15)]


def width_at(z):
    return 2 * HALF * max(0.0, 1 - z / H)


def years(kind, p):
    grade = p["grade"]
    run = math.hypot(1, grade)
    sine, cosine = grade / run, 1 / run
    shift = p["hours"] * 3600
    open_days = 365 * (10 - p["rest"]) / 10 * (1 - p["storm"] / 365)
    warm = 1 - (4 / 12) * (1 - p["heat"])
    crowd = p["people"] * (1 + p["floodExtra"] * p["season"] / 365)
    able = crowd * (1 - p["support"]) * (1 - p["absent"])
    person = p["hours"] * p["fatigue"]          # effective hours, cool day
    daily = able * person * warm                 # person-hours in a working day
    daily -= crowd * 0.01 * 14                   # drinking water

    def pullers(tonnes, slope):
        c = 1 / math.hypot(1, slope)
        return max(2, math.ceil(tonnes * 1060 * G * (slope + p["mu"]) * c / p["pull"]))

    def haul(tonnes, metres, slope, minutes):
        return (pullers(tonnes, slope) + 4) * (metres / p["speed"] + metres + 60 * minutes) / 3600

    def spacing(tonnes):
        return pullers(tonnes, grade) * 0.75 + 3

    z = heights()
    layers = []
    shape = [0.7188, 0.7188, 0.3486, 0.1353]
    raw = 0.0
    for a, b in zip(z, z[1:]):
        m = (a + b) / 2
        gross = (2 * HALF) ** 2 * H / 3 * ((1 - a / H) ** 3 - (1 - b / H) ** 3)
        f = shape[0] if m <= 3 else (0 if m > 13 else
            shape[1] + (m - 3) / 5 * (shape[2] - shape[1]) if m <= 8 else
            shape[2] + (m - 8) / 5 * (shape[3] - shape[2]))
        raw += gross * f
        layers.append([a, b - a, m, gross, f])
    faces = sum(width_at(l[2]) * l[1] for l in layers)
    beams = 43 * p["beamMass"] / 2.7
    small = max(0, p["graniteMass"] / 2.7 - beams)

    # Where a team no longer fits, and where a straight ramp ends.
    limit = H
    for a, h, m, _, _ in layers:
        if a > p["openHeight"]:
            heavy = max(p["footprint"] * h * p["density"], 1.45 * h * 2.5)
            side = width_at(a) - (20 if kind == "internal" else 0)
            if side < spacing(heavy) + 15:
                limit = a
                break
    if kind == "levers":
        limit = p["handover"]
    big = kind in ("straight", "internal", "levers")
    crown = limit if kind == "straight" else p["handover"] if big else 0

    ledge = 5 / (1 / FACE - 1 / 4)

    def spirals(y):
        if kind == "wrap":
            return max(1, min(p["starts"], int(4 * width_at(y) * grade / (ledge + 3))))
        if kind == "edge":
            return max(1, min(4, int(4 * width_at(y) * grade / (4.26 + 3))))
        return 1

    def wedge(y, w):
        return max(0, y / grade - y / FACE) * (w * y / 2 + p["batter"] * y * y / 3)

    def broad(y):
        return min(4.5 * p["lanes"], width_at(y))

    def fill(y):
        v = p["openLanes"] * wedge(min(y, p["openHeight"]), 4.5)
        if big:
            v += max(wedge(q, broad(q)) for q in (min(y, crown) * i / 40 for i in range(41)))
        if kind == "wrap":
            n = 60
            t = min(y, limit)
            v += sum(spirals(t * (i + .5) / n) for i in range(n)) * t / n / sine * 2.5 * ledge
        return v

    def crest(y):
        a = 4.5 * p["openLanes"] * y / grade if y <= p["openHeight"] else 0
        if big and y <= crown:
            a += broad(y) * y / grade
        if kind == "wrap":
            a += spirals(y) * 5 * y / sine
        return max(2000, a)

    def lanes(y):
        if y <= p["openHeight"]:
            return p["openLanes"] + (int(broad(y) / 4.5) if big else 0)
        if big and y <= crown:
            return max(1, int(broad(y) / 4.5))
        if kind == "edge":
            return max(1, spirals(y) - 1)
        return spirals(y)

    def headway(y, tonnes):
        s = (spacing(tonnes) + 15) / p["speed"]
        if y > p["openHeight"] and not (big and y <= crown):
            s += 60 * p["corner"]
            shared = kind == "internal" or (kind == "edge" and spirals(y) == 1)
            if shared:
                seg = width_at(y) - (20 if kind == "internal" else 0)
                s = max(s, seg / p["speed"] + seg + 5)
        return max(s, 30 * p["unload"])

    total = 0.0            # working days
    built = 0.0
    core_all = casing_all = 0.0
    beam_levels = [(48.84, 9), (51.5, 9), (54.2, 9), (56.9, 8), (59.6, 8)]
    corner_count, corner_y = 0, crown if big else p["openHeight"]
    sail = p["season"] / 365
    blocks_per_boat = max(1, int(p["boatLoad"] / 2.5))
    voyage = (haul(2.5, p["turaRoad"], 0, 20) + 2.5) * blocks_per_boat / (40 * person) + 2
    boat_rate = p["boats"] * blocks_per_boat / voyage * sail * 365 / open_days
    lever_lines_slow = 0.0
    later = 0.0
    calendar_floor = 0.0
    gone = 0.0
    for i, (a, h, m, gross, f) in enumerate(layers):
        rock = min(gross, gross * f * p["rock"] / raw)
        outer = min(p["casing"] * width_at(m) * h / faces, .9 * (gross - rock))
        n_case = outer / (1.45 * h)
        gran = small / sum(1 for l in layers if 42 <= l[0] < 48.84) if 42 <= a < 48.84 else 0
        here = sum(n for y, n in beam_levels if a <= y < a + h)
        rest = gross - rock - outer - gran - here * p["beamMass"] / 2.7
        size = p["footprint"] * h
        n_core = max(0, rest * (1 - p["mortar"]) / size)
        t_core, t_case = size * p["density"], 1.45 * h * 2.5
        core_all += n_core
        casing_all += n_case
        y = min(a, limit)
        if not big or y > crown:
            while corner_y < y and kind != "straight" and kind != "levers" and y > p["openHeight"]:
                corner_y += max(1, width_at(corner_y)) * sine
                corner_count += 1
        path = y / sine
        left_core = left_case = 0
        if kind == "edge" and p["openHeight"] < a < limit:
            length = spirals(a) * h / sine
            left_core = n_core * min(.9, length * 3.8 * 4.26 / gross)
            left_case = n_case * min(.9, length * 4.26 / (4 * width_at(m) * h / .7862))
        loads = [(n_core - left_core, t_core), (n_case - left_case, t_case), (gran * 2.7 / 4, 4.0)]
        lane_days = team_days = lever_days = 0
        work = 0
        room = max(1, int(width_at(a) ** 2 * .582 / p["teamSpace"]))
        lever_work = lever_slow = 0
        if a > limit:
            for b, hh, *_ in layers:
                if limit - 1e-9 <= b < a:
                    c = 220 * hh / .813
                    lever_work += c
                    lever_slow = max(lever_slow, c)
        lines = max(1, int(2 * width_at(a) / p["leverSpace"]))
        for k, (n, t) in enumerate(loads):
            set_min = p["setTime"] * (1 if k == 0 else p["casingTime"])
            lane_days += n * headway(y, t) / lanes(y) / shift
            team_days += n * set_min * 60 / room / shift
            carry = (pullers(t, grade) + 4) * (path / p["speed"] + path + 60 * (corner_count * p["corner"] + p["unload"])
                                              + .3 * width_at(a) / p["speed"]) / 3600
            if a > limit:
                heavy = max(1, t / 2.5)
                steps = sum(1 for l in layers if limit - 1e-9 <= l[0] < a)
                carry += 8 * (lever_work * heavy + steps * 60 * p["leverReset"]) / 3600
                lever_days += n * (lever_slow * heavy + 60 * p["leverReset"]) / lines / shift
            work += n * (carry + 8 * set_min / 60)
        whole = n_core * t_core
        gross_m3 = n_core * size / (1 - p["breakage"])
        depth = p["quarryDepth"] / 2
        flat = max(p["quarryRoad"], depth / grade)
        stone = gross_m3 / p["quarryRate"] * person + n_core * p["shape"]
        supply = stone + n_core * haul(t_core, flat, depth / flat, 20)
        supply += n_case * (outer / max(1e-9, n_case) / (1 - p["breakage"]) / p["quarryRate"] * person + p["shapeCasing"])
        supply += n_case * haul(t_case, 40 / grade, grade, 20)
        supply += n_case / blocks_per_boat * voyage * 40 * person
        supply += (gran * 2.7 + here * p["beamMass"]) / 2.7 / p["graniteRate"] * person
        supply += gross_m3 * .225 * 14
        supply += (n_core + n_case) * 2 * (40 / p["sledLife"] + 30 / p["ropeLife"])
        quarry_days = stone / (138000 / p["quarrySpace"] * person * warm)
        need = fill(min(limit, a + 2.5))
        extra = max(0, need - built)
        built += extra
        carry_fill = haul(2.5, p["quarryRoad"] + y / 2 / grade, grade / 2, 20) / 2.5 * 1.7 + p["fillWork"]
        fill_work = extra * carry_fill
        fill_days = max(fill_work / (.6 * daily),
                        extra * p["fillWork"] / (crest(y) / 5 * person * warm),
                        extra * 1.7 / 2.5 * (spacing(2.5) + 15) / p["speed"] / lanes(y) / shift)
        base = max(lane_days, team_days, lever_days)
        busy = min(1, fill_days / base) if base else 1
        lane_days *= 1 + p["laneLoss"] / (1 - p["laneLoss"]) * busy if lane_days > fill_days else 1
        labour = (work + supply + fill_work) / daily
        total += max(lane_days, team_days, lever_days, quarry_days, fill_days, labour)
        # stones left out, placed downward by two teams at each recess
        later += max(max(left_core * p["setTime"], left_case * p["setTime"] * p["casingTime"]) * 60
                     + min(left_core * p["setTime"], left_case * p["setTime"] * p["casingTime"]) * 60, 0) / (2 * spirals(a)) / shift
        calendar_floor = max(calendar_floor, casing_all / boat_rate if boat_rate else math.inf)
    # Granite must be on the terrace before the gate closes.
    gate = p["prep"] / min(2000, able) / open_days if able else 0
    trips = 43 + math.ceil(small * 2.7 / 68)
    granite_years = trips / p["barges"]
    if kind in ("wrap", "edge"):
        early = 0.0
        # days until the first ramps close
        frac = sum(l[3] * (1 - l[4] * p["rock"] / raw) for l in layers if l[0] < p["openHeight"])
        whole = sum(l[3] for l in layers) - p["rock"]
        early = total * frac / whole / open_days
        wait = max(0, 43 / p["barges"] - early - gate)
        total += wait * open_days
    prep = p["prep"] / min(2000, daily / (person * warm)) / warm
    build = max(total + prep, calendar_floor) + later
    build = max(build, granite_years * open_days)
    down = haul(2.5, p["quarryRoad"] + .3 * limit / grade, 0, 10) / 2.5 * 1.7 + p["stripWork"]
    first = fill(p["openHeight"]) if kind != "straight" else p["openLanes"] * wedge(p["openHeight"], 4.5)
    standing = built if kind == "straight" else built if kind == "levers" else built - first if kind == "wrap" else 0
    if kind == "straight":
        standing = built - first
    if kind == "levers":
        standing = built - p["openLanes"] * wedge(p["openHeight"], 4.5)
    strip = standing * max(down / (.9 * daily), p["stripWork"] / (crest(limit * .6) / 5 * person * warm))
    dressing = 2 * (2 * HALF) * math.hypot(H, HALF) / p["dress"] / (able * warm)
    return (build + strip + dressing) / open_days


def main():
    source = open(sys.argv[1]) if len(sys.argv) > 1 else sys.stdin
    for line in source:
        row = json.loads(line)
        print(json.dumps({"id": row["id"], **{k: round(years(k, row["p"]), 3) for k in KINDS}}))


if __name__ == "__main__":
    main()

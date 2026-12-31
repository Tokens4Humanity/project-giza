"""Generate the public research map from reviewed-in-repo records. No network calls."""
import argparse
import csv
import json
import re
import subprocess
from html import escape as esc
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = "https://github.com/Tokens4Humanity/project-giza"
REGISTER = "research/progress.json"
OUTPUT = ROOT / "web/index.html"
COLUMNS = dict(record="Historical record", calculation="Calculation",
               simulation="Simulation", check="Cross-check")
SUPPORT = ("Missing", "Partial", "Supported")
ORIGINS = dict(existing="Existing proposal", contributor="Contributor proposal",
               project="Developed here", undetermined="Origin unconfirmed")
STATES = dict(untested="Untested", open="Open", challenged="Challenged", falsified="Ruled out", validated="Validated")
FILTERS = dict(all="All proposals", project="Developed here", untested="Untested", challenged="Challenged",
               falsified="Ruled out", questions="Open questions")
LABS = [
    ("core", "Small pyramids first", "Build separate stacks, then fill the lanes between them.", "gc.html#core"),
    ("drum", "A capstan in sand", "Change the depth of a buried post and the height of the rope.", "capstan.html"),
    ("carrier", "Moving a granite beam", "Compare the loads on eight levers as a beam rises.", "gc.html#carrier"),
]
LINKS = {"twin.html": "3D model", "lift.html": "Height and volume",
         "courses.html": "Course by course", "transport.html": "Sled forces",
         "crew.html": "Hauling crews", "replay.html": "Shift replay", "build.html": "Whole build", "yard.html": "Construction yard",
         "arena.html": "Team trials", "modules.html": "Shaft assembly", "interior.html": "Bedrock lab"}

def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))

def facts():
    hill = read("twin/hill.json")["counts"]
    with (ROOT / "sprint/screen.csv").open(newline="", encoding="utf-8") as file:
        schedules = list(csv.DictReader(file))
    verdicts = [read(path)["verdict"] for path in sorted(ROOT.glob("teams/?/V002/review.json"))]
    return {
        "hill": hill["total"], "fit": hill["valid"], "haul": read("twin/haul.json")["counts"]["total"],
        "one": hill["flags0"], "two": hill["inward2"],
        "runs": len(schedules), "schedules": sum(row["source"] == "revision" for row in schedules),
        "rejected": verdicts.count("reject configuration"), "revised": verdicts.count("revise"),
        "reviewed": len(verdicts)
    }

def require(valid, msg):
    if not valid:
        raise ValueError(msg)

def text(value):
    return isinstance(value, str) and bool(value.strip())

def identifier(value):
    return text(value) and re.fullmatch(r"[a-z][a-z0-9-]*", value)

def known_file(name, tracked):
    require(text(name) and name in tracked and re.fullmatch(r"[A-Za-z0-9_/.+-]+", name)
            and (ROOT/name).is_file() and not (ROOT/name).is_symlink(), f"Missing tracked file: {name}")

def files():
    data = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT, text=True)
    return set(data.rstrip("\0").split("\0"))

def validate(data, tracked, previous=None):
    """Validate identities, evidence, coverage and publication gates, never the truth of a claim."""
    sources = {r["id"] for r in read("research/sources.json")}
    registered = {r["id"] for r in read("research/hypotheses.json")}
    mapped, questions, ids = set(), set(), set()
    areas = {r["id"] for r in data["areas"]}
    proposals = {r["id"] for r in data["proposals"]}
    require(areas and proposals, "Need areas and proposals")
    for item in data["areas"] + data["proposals"] + data["questions"]:
        key = item["id"]
        require(identifier(key) and key not in ids, f"Bad or repeated ID: {key}")
        ids.add(key)
        require(text(item["title"]), f"Missing title for {key}")
        known_file(item["study"], tracked)
        if item.get("source") or key in areas:
            require(item.get("source") in sources, f"Unknown catalog source for {key}")
        if item["lab"] is not None:
            require(re.fullmatch(r"[a-z0-9-]+\.html(#[a-zA-Z0-9=-]+)?", item["lab"]), f"Bad lab for {key}")
            known_file("web/" + item["lab"].split("#")[0], tracked)
        if "issue" in item:
            require(type(item["issue"]) is int and item["issue"] > 0, f"Invalid issue for {key}")
        if item["next"] is not None:
            question = item["next"]
            require(text(question) and question.endswith("?") and question.casefold() not in questions,
                    f"Missing or duplicate question for {key}")
            questions.add(question.casefold())
        else:
            require(text(item.get("resolution")), f"Explain the resolution of {key}")
        if key in areas:
            require(text(item["headline"]), f"Missing area heading for {key}")
            for cell in COLUMNS:
                entry = item[cell]
                require(type(entry["level"]) is int and 0 <= entry["level"] < len(SUPPORT)
                        and text(entry["detail"]), f"Bad coverage justification: {key}/{cell}")
                if entry.get("study"):
                    known_file(entry["study"], tracked)
        elif key in proposals:
            require(item["area"] in areas and item["origin"] in ORIGINS and item["status"] in STATES
                    and text(item["by"]) and text(item["result"]), f"Incomplete proposal: {key}")
            if "hypothesis" in item:
                require(item["hypothesis"] in registered, f"Unknown hypothesis: {key}")
                mapped.add(item["hypothesis"])
            if item["status"] in ("falsified", "validated"):
                require(text(item.get("scope")) and text(item.get("reviewer")) and
                        item.get("review") != item["study"], f"Give scope and an independent review for {key}")
                known_file(item.get("review"), tracked)
                require(item["review"].endswith(".md"), "Use a signed, tracked review record")
        else:
            require(item["area"] in areas and text(item["result"]), f"Incomplete question: {key}")
    require(mapped == registered, f"Map the new registered hypotheses: {registered-mapped}")
    prs = set()
    for finding in data["findings"]:
        pr = finding["pr"]
        require(type(pr) is int and pr > 0 and pr not in prs and finding["id"] in ids
                and text(finding["title"]) and text(finding["text"]), f"Bad finding for PR {pr}")
        prs.add(pr)
        if "study" in finding:
            known_file(finding["study"], tracked)
    if previous:
        removed_prs = {row["pr"] for row in previous.get("findings", [])} - prs
        require(not removed_prs, f"Keep earlier findings and correct them as needed: {removed_prs}")
        for group, keys in [("areas", areas), ("proposals", proposals),
                            ("questions", {q["id"] for q in data["questions"]})]:
            removed = {row["id"] for row in previous.get(group, [])} - keys
            require(not removed, f"Keep earlier {group} and update their status: {removed}")
    for path in LINKS:
        known_file("web/" + path, tracked)
    for pic, _, _, path in LABS:
        known_file("web/home/" + pic + ".jpg", tracked)
        known_file("web/" + path.split("#")[0], tracked)
    for asset in ["mark.svg", "site.css", "site.js", "section.webp", "exterior.webp",
                  "tokens4humanity.svg", "tokens4humanity.webp"]:
        known_file("web/home/" + asset, tracked)
    return len(sources)

def counts(data):
    ideas = data["proposals"]
    return dict(all=len(ideas), project=sum(r["origin"] == "project" for r in ideas),
                untested=sum(r["status"] == "untested" for r in ideas),
                challenged=sum(r["status"] == "challenged" for r in ideas),
                falsified=sum(r["status"] == "falsified" for r in ideas),
                questions=sum(bool(r["next"]) for r in ideas + data["areas"] + data["questions"]))

def icon(name):
    return f'<svg class="icon" aria-hidden="true"><use href="#{name}"/></svg>'

def link(url, label):
    return f'<a href="{esc(url)}">{esc(label)}</a>'

def study(path):
    return f"{REPO}/blob/main/{path}"

def references(item):
    links = [link(study(item["study"]), "Read study ↗")]
    if item.get("source"):
        links.append(link("sources.html#id=" + item["source"], "Source"))
    if item.get("lab") and not item["lab"].startswith("sources.html"):
        links.append(link(item["lab"], "Explore model"))
    if item.get("issue"):
        links.append(link(f'{REPO}/issues/{item["issue"]}', f'Issue #{item["issue"]} ↗'))
    if item.get("review"):
        links.append(link(study(item["review"]), f'Review by {item["reviewer"]} ↗'))
    return '<div class="refs">' + ' '.join(links) + '</div>'

def note(item):
    if item["next"]:
        return f'<div class="next"><b>Open question</b><p>{esc(item["next"])}</p></div>'
    return f'<p>{esc(item["resolution"])}</p>'

def grid(areas):
    result = ['<div class="row labels"><span>Construction step</span>' +
              ''.join(f'<span>{label}</span>' for label in COLUMNS.values()) + '</div>']
    for row in areas:
        key, title = row["id"], esc(row["title"])
        cells = [f'<a href="#area-{key}" class="row-title">{title}</a>']
        for field, name in COLUMNS.items():
            n = row[field]["level"]
            label = f"{title} · {name} · {SUPPORT[n]}"
            cells.append(f'<a href="#{key}-{field}" class="cell level{n}" '
                         f'data-field="{field}" aria-label="{label}" title="{label}"></a>')
        result.append(f'<div class="row" data-id="{key}">' + ''.join(cells) + '</div>')
    return '\n'.join(result)

def panel(item, computed, gap_count):
    key = item["id"]
    readings = []
    for field, label in COLUMNS.items():
        cell = item[field]
        detail = esc(cell["detail"])
        for name, value in computed.items():
            detail = detail.replace("{"+name+"}", f"{value:,}")
        require(not re.search(r"[{}]", detail), "Unrecognized calculation in " + key)
        if cell.get("study"):
            detail += " " + link(study(cell["study"]), "Details ↗")
        readings.append(f'<div id="{key}-{field}" data-field="{field}">'
                        f'<b>{label} · {SUPPORT[cell["level"]]}</b><p>{detail}</p></div>')
    related = ''
    if gap_count:
        label = "open question" if gap_count == 1 else "open questions"
        related = f'<a class="related" href="#questions" data-related="{key}">{gap_count} {label} on {esc(item["title"].lower())} →</a>'
    return (f'<article class="reading" id="area-{key}"><h3>{esc(item["headline"])}</h3>\n' +
            '\n'.join(readings) + note(item) + references(item) + related + '</article>')

def entry(row, areas, question=False):
    key, label = row["id"], row["title"]
    if question:
        summary, meta = row["next"], label
        detail = row.get("result", row.get("headline"))
    else:
        summary, meta = label, areas[row["area"]]["title"]
        detail = row["result"]
    id_ = ('question-' if question else 'idea-') + key
    status = row.get("status", "open")
    tags = ''
    if not question:
        tags = f'<span class="state {status}">{STATES[status]}</span>'
    code = (f'<details class="entry" id="{id_}" data-area="{row.get("area", key)}" data-origin="{row.get("origin","")}" data-status="{status}">'
            f'<summary><span>{esc(summary)}</span><span class="area">{esc(meta)}</span>{tags}{icon("plus")}</summary>'
            f'<div class="body">')
    if row.get("by"):
        code += f'<b>{esc(row["by"])} · {ORIGINS[row["origin"]]}</b>'
    code += f'<p>{esc(detail)}</p>'
    if row.get("scope"):
        code += f'<p>Scope · {esc(row["scope"])}</p>'
    if question:
        target = 'idea-' + key if 'by' in row else 'area-' + row.get("area", key)
        code += link('#' + target, "See proposal" if 'by' in row else "See research map")
    else:
        code += note(row) + link('#area-' + row['area'], 'See research map')
    return code + references(row) + '</div></details>'

def render(data, sources):
    items, measures = data["proposals"], facts()
    areas = {r["id"]:r for r in data["areas"]}
    records = {r["id"]:r for r in data["areas"] + items + data["questions"]}
    nums = counts(data)
    labels = dict(all="Proposals tracked", project="Developed here", falsified="Ruled out", questions="Open questions")
    totals = [f'<a href="#theories" data-filter="{k}"><strong>{nums[k]}</strong>{label}{icon("arr")}</a>'
              for k, label in labels.items()]
    filters = [f'<button data-filter="{k}" aria-pressed="false">{label} <span>{nums[k]}</span></button>'
               for k,label in FILTERS.items()]
    labs = [f'<a href="{path}"><img loading="lazy" src="home/{pic}.jpg" width="800" height="500" alt="">'
            f'<h3>{title} {icon("arr")}</h3><p>{desc}</p></a>' for pic,title,desc,path in LABS]
    findings = []
    for row in data["findings"][:4]:
        target = study(row.get('study', records[row["id"]]['study']))
        pr = row["pr"]
        findings.append(f'<div class="finding">{link(target, row["title"])}<p>{esc(row["text"])}</p>'
                        f'<a href="{REPO}/pull/{pr}">#{pr} ↗</a></div>')
    verdicts = ("In the second design review, {rejected} of {reviewed} configurations received a rejection "
                "and {revised} were sent back for revision.").format(**measures)
    gap_counts = {k:sum(1 for r in records.values() if r.get("area", r["id"]) == k and r["next"]) for k in areas}
    parts = dict(GRID=grid(areas.values()), PANELS=[panel(r, measures, gap_counts[k]) for k,r in areas.items()],
                 TOTALS=totals, FILTERS=filters, IDEAS=[entry(r, areas) for r in items],
                 GAPS=[entry(r, areas, True) for r in records.values() if r["next"]],
                 REPO=REPO, SOURCES=str(sources), VERDICTS=verdicts, LABS=labs,
                 LINKS=[link(path,label) for path,label in LINKS.items()], FINDINGS=findings)
    def replace(match):
        value = parts[match[1]]
        return '\n'.join(value) if isinstance(value, list) else value
    template = (ROOT / "scripts/home/index.html").read_text(encoding='utf-8')
    return re.sub(r"@@([A-Z]+)@@", replace, template)

def check_impact(body, changed):
    """Check the contributor's explicit decision. Leave interpretation to the reviewer."""
    prose = re.sub(r"<!--.*?-->", "", body or "", flags=re.S)
    prose = re.sub(r"(?ms)^```.*?^```[^\n]*", "", prose)
    decisions = re.findall(r"^Homepage impact:[ \t]*(updated|unchanged)[ \t]*[|][ \t]*(.*)$",
                           prose, flags=re.M | re.I)
    require(len(decisions) == 1, "In the PR body, add one 'Homepage impact: updated | <reason>' "
            "or 'Homepage impact: unchanged | <reason>' line. See CONTRIBUTING.md.")
    mode, why = decisions[0]
    require(len(why.strip()) >= 12 and len(why.split()) >= 3 and not why.strip().startswith("<"),
            "Explain which result changed or why the public research summary stands.")
    examples = {"Describe which evidence, result or gap changed.",
                "Explain why the current public summary still holds."}
    require(why.strip() not in examples, "Replace the homepage example with your own review.")
    changed = set(changed)
    research_changed = REGISTER in changed or "web/index.html" in changed
    if mode.lower() == "updated":
        require(research_changed or any(p.startswith('web/home/') for p in changed),
                "Reported a homepage update without an updated page. Regenerate it or explain unchanged.")
    else:
        require(not research_changed, "The public register or homepage changed. Use 'updated' and describe why.")
    return mode.lower()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--base", help="Base revision for record preservation and impact review")
    parser.add_argument("--pr-event", type=Path, help="GitHub pull_request event JSON")
    args = parser.parse_args()
    baseline = None
    data = read(REGISTER)
    if args.pr_event:
        pr = json.loads(args.pr_event.read_text(encoding="utf-8"))["pull_request"]
        args.base = pr["base"]["sha"]
        require(re.fullmatch(r"[a-f0-9]{40}", args.base), "Invalid pull request base")
    if args.base:
        base = subprocess.check_output(["git", "rev-parse", "--verify", "--end-of-options", args.base+"^{commit}"],
                                       cwd=ROOT, text=True).strip()
        paths = subprocess.check_output(["git", "diff", "--name-only", base], cwd=ROOT, text=True).splitlines()
        prev = subprocess.run(["git", "show", base+":"+REGISTER], cwd=ROOT, text=True, capture_output=True)
        if not prev.returncode:
            baseline = json.loads(prev.stdout)
        print("Review these records and any other progress from the diff:")
        for r in data["areas"] + data["proposals"] + data["questions"]:
            refs = [r["study"], "web/"+(r["lab"] or "").split("#")[0]]
            refs.extend(r[k].get("study") for k in COLUMNS if k in r)
            if set(paths).intersection(refs):
                print(r["id"], r["title"])
        if args.pr_event:
            print("Homepage impact:", check_impact(pr.get("body"), paths))
    sources = validate(data, files(), baseline)
    result = render(data, sources)
    if args.check or args.pr_event:
        if not OUTPUT.exists() or result != OUTPUT.read_text(encoding="utf-8"):
            raise SystemExit("Homepage is stale. Run python3 scripts/homepage.py and commit web/index.html.")
    else:
        OUTPUT.write_text(result, encoding="utf-8")
    print("Homepage:", counts(data), f"{sources} sources")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError) as error:
        raise SystemExit(f"Homepage review failed: {error}") from error

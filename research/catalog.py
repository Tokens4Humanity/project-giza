"""Rebuild the public library from public, tracked files only. No network access."""
import argparse
import html
import json
import re
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
REPO = "https://github.com/Tokens4Humanity/project-giza"
CATALOG = "research/sources.json"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True)


def canonical(url):
    return url.replace("github.com/igmarinelli/project-giza/", "github.com/Tokens4Humanity/project-giza/")


def validate(rows, old=()):
    ids = set()
    links = {}
    for row in rows:
        key = row["id"]
        fields = {"id", "title", "topic", "kind", "by", "links", "description", "files", "keywords", "see"}
        if set(row) - fields:
            raise ValueError(f"Unknown source fields for {key}")
        if not re.fullmatch("[a-z0-9-]+", key) or key in ids:
            raise ValueError(f"Bad or repeated ID: {key}")
        ids.add(key)
        for field in ("topic", "kind", "title", "by", "description", "links"):
            if not row.get(field):
                raise ValueError(f"{key} needs {field}")
        for url in row["links"].values():
            parts = urlsplit(url)
            if (parts.scheme != "https" or not parts.hostname or parts.username is not None or
                    re.search(r'[\s<>"\\]', url) or parts.hostname in ("localhost", "127.0.0.1")):
                raise ValueError(f"Bad source link for {key}: {url}")
            if url in links:
                raise ValueError(f"Link already in {links[url]['id']}: {url}")
            links[url] = row
        for name in row.get("files", []):
            if not name or Path(name).name != name or name.startswith(".") or "\\" in name:
                raise ValueError("Store a filename, never a private path")
    current = {row["id"]: row for row in rows}
    for previous in old:
        key = previous["id"]
        if key not in current:
            raise ValueError(f"Keep the existing source: {key}")
        for field in ("links", "files"):
            def values(row):
                return set(row[field].values() if field == "links" else row.get(field, []))
            if values(previous) - values(current[key]):
                raise ValueError(f"Keep old {field} for {key}. Add alternatives alongside them.")
    return links


def citations(text):
    for url in re.findall(r"""https?://[^\s<>"'`\]\\){}|]+""", html.unescape(text)):
        url = url.rstrip(".,;:*!?")
        host = urlsplit(url).hostname
        if host in ("github.com", "127.0.0.1", "localhost", "www.w3.org", "creativecommons.org",
                    "www.apache.org", "opensource.org", "threejs.org", "nodejs.org"):
            continue
        yield url
    for doi in re.findall(r"(?i)\bdoi:\s*(10\.\d{4,9}/[a-z0-9._/-]+)", text):
        yield "https://doi.org/" + doi.rstrip(".")


def build(base=None):
    rows = json.loads((ROOT / CATALOG).read_text())
    old = json.loads(git("show", f"{base}:{CATALOG}")) if base else []
    links = validate(rows, old)
    files = sorted(git("ls-files", "-z").strip("\0").split("\0"))
    for row in rows:
        row["see"] = list(row.get("see", []))
        for ref in row["see"]:
            if ref not in files:
                raise ValueError("Untracked citation target: " + ref)
        row["evidence"] = []
    for ev in json.loads((ROOT / "research/evidence.json").read_text()):
        links[canonical(ev["source"])]["evidence"].append(ev)
    docs = []
    library = ("docs/", "research/", "experiments/", "expedition/", "sprint/", "cinema/",
               "teams/", "competition/", "native/", "twin/", "web/")
    for path in files:
        if path in (CATALOG, "docs/catalog.md", "research/catalog.py",
                    "web/sources.html", "twin/package-lock.json", "twin/package.json",
                    "twin/THREE-LICENSE.txt", "research/test_catalog.py"):
            continue
        if Path(path).name.startswith("."):
            continue
        if not path.startswith(library) and path not in (
                "README.md", "RESEARCH_CHARTER.md", "ROADMAP.md", "bedrock.py",
                "campaign_checks.py", "experiment.py"):
            continue
        f = ROOT / path
        if f.is_symlink() or not f.resolve().is_relative_to(ROOT):
            raise ValueError("Expected a regular project file: " + path)
        prose = f.suffix == ".md"
        text = f.read_text() if prose or f.suffix in (".js", ".json", ".html", ".py", ".txt", ".mjs", ".swift", ".cjs") else ""
        for url in set(citations(text)):
            # register.py constructs final URLs from a folder prefix. Check its output in evidence.json.
            if path == "competition/register.py" and url.endswith("/full/library/"):
                continue
            if url not in links:
                raise ValueError(f"Uncatalogued reference in {path}: {url}")
            refs = links[url]["see"]
            if path not in refs and not path.startswith("web/"):
                refs.append(path)
        doc = {"path": path, "title": f.name}
        if prose:
            heading = re.search(r"^# (.+)", text, re.M)
            if heading:
                doc["title"] = heading[1].strip()
            # Search the published prose, omitting URLs, layout markup and code blocks.
            doc["text"] = " ".join(re.sub(r"```.*?```|https?://[^\s)]+|[*#|`]", " ", text, flags=re.S).split())
        docs.append(doc)
    return dict(records=rows, documents=docs, repo=REPO)


def index(data):
    return "// Generated by research/catalog.py. Edit research/sources.json instead.\nconst library = " + json.dumps(
        data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";\n"


def directory(data):
    lines = ["# Project Giza document center", "",
             "Browse the sources here or [download the searchable edition](https://github.com/Tokens4Humanity/project-giza/raw/refs/heads/main/web/sources.html) "
             "and open it in your browser. The search works offline. External links need a connection.", "",
             "The archive lists sources and the questions they inform. Inclusion does not establish a claim. "
             "See the [source guide](sources.md) for context and [catalog instructions](../research/README.md) to add a record.", ""]
    for topic in sorted({r["topic"] for r in data["records"]}):
        lines.extend(["## " + topic, ""])
        for row in data["records"]:
            if row["topic"] != topic:
                continue
            lines += ["### " + row["title"], "", row["by"], "", row["description"], "",
                      " · ".join(f"[{label}](<{url}>)" for label, url in row["links"].items()), ""]
            if row["evidence"]:
                lines += ["[Evidence register](../research/evidence.json) · " +
                          ", ".join(ev["id"] for ev in row["evidence"]), ""]
            if row["see"]:
                lines.extend(["Related work · " + " · ".join(
                    f"[{ref}](../{ref})" for ref in row["see"]), ""])
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--base", help="Compare source IDs and links with an earlier Git revision")
    args = parser.parse_args()
    data = build(args.base)
    page = ROOT / "web/sources.html"
    start, end = "<!-- catalog:start -->", "<!-- catalog:end -->"
    before, _, after = page.read_text().partition(start)
    if end not in after:
        raise ValueError("Missing HTML catalog markers")
    rendered = before + start + "\n<script>\n" + index(data) + "</script>\n" + end + after.split(end, 1)[1]
    for path, content in ((page, rendered), (ROOT / "docs/catalog.md", directory(data))):
        if args.check:
            if not path.exists() or path.read_text() != content:
                raise SystemExit(f"Rebuild {path.name} with python3 research/catalog.py")
        else:
            path.write_text(content)
    print(len(data["records"]), "source records,", len(data["documents"]), "project files")


if __name__ == "__main__":
    main()

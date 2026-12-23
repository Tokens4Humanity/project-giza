# Maintaining the document center

Open [the directory](../docs/catalog.md) on GitHub or save [sources.html](../web/sources.html) and open it in a browser. Try `hill.pdf`, `Gantenbrink` or `EVD-022`. Copy the address to return to a selection. The JSON download includes the sources, evidence links and project index.

Search covers catalog metadata, filenames, evidence claims and locators, and the prose of the indexed Markdown notebooks. Other project files are searchable by name and path. Opening external publications and GitHub files requires a connection. A filename records a research copy or alias. It does not imply a complete or publicly hosted scan.

## Add a source

1. Add an object to [sources.json](sources.json) with a permanent `id`, a `topic`, `kind`, `title`, `by`, a short `description` and a `links` object. Put the preferred HTTPS link first. Include page and figure links where available. Distinguish an author's interpretation from the underlying observation.
2. Add alternate spellings to `keywords`, base filenames to `files`, and related tracked paths to `see` when useful. Keep original IDs, links and filenames. If a link breaks, add an archived copy alongside it and label the old link. Keep private paths, credentials and third-party scans out of Git.
3. For a claim in [evidence.json](evidence.json), use the same source URL and supply its locator. A citation alone does not establish a finding.
4. Stage new research files so Git can list them. From the repository root, run the commands below with Python 3.12. Include the two rebuilt files in the same commit.

```sh
python3 research/catalog.py
python3 -m unittest research.test_catalog
python3 research/catalog.py --check
git add web/sources.html docs/catalog.md
```

The builder reads tracked project paths from Git and current file contents from disk. It indexes the research directories listed in [catalog.py](catalog.py) and selected root files. It checks literal research URLs and explicit DOI citations in the supported text formats, skipping infrastructure links and generated indexes. Bibliographic references written only as prose, dynamically constructed URLs, scans and video require manual review.

Once a branch has the catalog, use `python3 research/catalog.py --check --base origin/main` to detect removals against it. Pull requests run this comparison automatically when the base includes the catalog. No network request is made by the builder. Keep separate backups of original files and periodically check the destinations.

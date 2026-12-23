import copy
import json
import unittest

from research import catalog


class SourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = json.loads((catalog.ROOT / catalog.CATALOG).read_text())

    def test_links_and_evidence(self):
        data = catalog.build()
        registered = json.loads((catalog.ROOT / "research/evidence.json").read_text())
        linked = [ev["id"] for r in data["records"] for ev in r["evidence"]]
        self.assertCountEqual(linked, [ev["id"] for ev in registered])
        self.assertEqual(len(linked), len(set(linked)))
        self.assertTrue({"upuaut-" + shaft for shaft in
                         ("uppernorth", "uppersouth", "lowernorth", "lowersouth")}
                        <= {row["id"] for row in self.rows})

    def test_preserve_sources(self):
        old = self.rows[:1]
        with self.assertRaises(ValueError):
            catalog.validate([], old)
        for field in ("links", "files"):
            changed = copy.deepcopy(old)
            if field == "links":
                changed[0][field].popitem()
            else:
                changed[0][field].pop()
            with self.assertRaises(ValueError):
                catalog.validate(changed, old)
        updated = copy.deepcopy(old)
        updated[0]["links"]["Mirror"] = "https://example.org/paper"
        catalog.validate(updated, old)

    def test_public_records_only(self):
        row = self.rows[0]
        with self.assertRaises(ValueError):
            catalog.validate([row, row])
        for extra in ({"local": []}, {"files": ["../private"]}, {"files": [r"a\b"]},
                      {"links": {"Open": "javascript:void(0)"}}, {"links": {"Open": "file:///tmp/x"}}):
            with self.assertRaises(ValueError):
                catalog.validate([dict(row, **extra)])
        self.assertNotIn("</script>", catalog.index({"title": "</script>"}))

    def test_references(self):
        self.assertEqual(list(catalog.citations("See [paper](https://example.org/a) or DOI: 10.1234/abc.")),
                         ["https://example.org/a", "https://doi.org/10.1234/abc"])

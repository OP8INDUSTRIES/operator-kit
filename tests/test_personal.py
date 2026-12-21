"""Verify blank personal notes, offline entry points, and portable tooling."""
from html.parser import HTMLParser
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class LocalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.resources = []

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ("src", "href") and not value.startswith(("#", "data:")):
                self.resources.append(value)


class PersonalTests(unittest.TestCase):
    def test_release_starts_blank(self):
        folder = ROOT / "Personal context"
        for file, title in [("PROFILE", "My preferences"), ("PROJECT", "This project"),
                            ("REVIEW", "Pending changes")]:
            self.assertEqual((folder / (file + ".md")).read_text(encoding="utf8"), "# " + title + "\n")
        for name in ("AGENTS.md", "CLAUDE.md", "GEMINI.md"):
            text = (folder / name).read_text(encoding="utf8")
            for ref in ("START.md", "PROFILE.md", "PROJECT.md", "REVIEW.md"):
                self.assertIn(ref, text)
        self.assertFalse((folder / ".context-pending.json").exists())

    def test_offline_dashboard(self):
        parser = LocalLinks()
        parser.feed((ROOT / "START-HERE.html").read_text(encoding="utf8"))
        self.assertIn("assets/titan.js", parser.resources)
        self.assertIn("assets/folder.js", parser.resources)
        for resource in parser.resources:
            self.assertTrue(resource.startswith("assets/"))
            self.assertTrue((ROOT / resource).is_file())
        for file in ("titan.js", "folder.js"):
            app = (ROOT / "assets" / file).read_text(encoding="utf8")
            self.assertNotRegex(app, r"\b(fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon)")

    def test_readme_and_exercise_links(self):
        for name in ("README.md", "EXERCISES.md"):
            text = (ROOT / name).read_text(encoding="utf8")
            for ref in re.findall(r"\]\(([^)]*)\)", text):
                if not ref.startswith(("https://", "#")):
                    self.assertTrue((ROOT / ref.split("#")[0]).is_file(), ref)

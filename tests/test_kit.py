"""End-to-end checks for the distributable kit, with no assistant or network."""
import csv
from html.parser import HTMLParser
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import pack
import start


class Files(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ("href", "src") and not value.startswith(("#", "data:", "https://")):
                self.refs.append(value.split("#")[0])


class PackageTest(unittest.TestCase):
    def test_browser_report_matches_current_sources(self):
        data = pack.guide_data()
        self.assertEqual((ROOT / "assets/examples.js").read_text(encoding="utf-8"), pack.render())
        self.assertEqual(set(data["skills"]), set(start.SKILLS))
        self.assertEqual([row["id"] for row in data["impact"]["review"]], ["pickup", "courier", "email"])
        self.assertEqual(data["impact"]["unaffected"], ["proof"])
        for table in (data["orders"], data["packs"]):
            self.assertEqual(sum(int(row["qty"]) for row in table), 20)
        self.assertEqual((data["check"]["matched"],len(data["check"]["issues"])),(1,7))
        self.assertIn({"status":["hold","ready"]}, [i.get("changes") for i in data["check"]["issues"]])

    def test_offline_assets_and_workshop(self):
        for filename in ("START-HERE.html", "DESK.html", "Replies.html", "trace.html", "workshop/START-HERE.html"):
            path = ROOT / filename
            parser = Files()
            parser.feed(path.read_text(encoding="utf-8"))
            for ref in parser.refs:
                local = (path.parent / ref).resolve()
                self.assertTrue(local.is_relative_to(ROOT) and local.is_file(), ref)
        roles = (ROOT / "workshop/team/.codex/agents").glob("*.toml")
        self.assertEqual({r.stem for r in roles}, {"researcher", "builder", "reviewer"})

    def test_install_and_work_without_original_folder(self):
        with tempfile.TemporaryDirectory() as folder:
            for client, location in (("claude", ".claude"), ("codex", ".agents")):
                home = start.install(client, Path(folder) / client)
                root = home / location / "skills"
                self.assertEqual({p.name for p in root.iterdir()}, {"op8-"+k for k in start.SKILLS})
                for path in root.iterdir():
                    self.assertEqual((path/"SKILL.md").read_bytes(), (ROOT/"skills"/path.name/"SKILL.md").read_bytes())
                def run(check, *args):
                    return subprocess.run([sys.executable, str(home/"tools"/(check+".py")), *args,"--json"],
                                          cwd=folder, capture_output=True, text=True)
                for check in ("recheck", "reconcile"):
                    result = run(check, "demo")
                    self.assertEqual(result.returncode, 0, result.stderr)
                    self.assertIsInstance(json.loads(result.stdout), dict)
                before = home / "examples/print-shop/before.json"
                snapshot = json.loads(before.read_text(encoding="utf-8"))
                snapshot["facts"]["art"]["value"] = "Revision 4"
                after = home/"changed.json"
                after.write_text(json.dumps(snapshot), encoding="utf-8")
                result = run("recheck", str(before), str(after))
                self.assertEqual(result.returncode, 1)
                self.assertEqual([r["id"] for r in json.loads(result.stdout)["review"]], ["proof"])
                with (home / "examples/orders/ordered.csv").open(encoding="utf-8",newline="") as f:
                    header,*rows = csv.reader(f)
                # The same rows in the opposite order must still match.
                with (home / "reordered.csv").open("w",encoding="utf-8",newline="") as f:
                    csv.writer(f).writerows([header,*reversed(rows)])
                result = run("reconcile", str(home/"examples/orders/ordered.csv"), str(home/"reordered.csv"),
                             "--key","order_id","--compare","qty,status")
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout)["matched"], len(rows))

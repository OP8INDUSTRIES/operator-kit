import json
import subprocess
import sys
import unittest
from copy import deepcopy
from pathlib import Path

from tools import recheck


ROOT = Path(__file__).resolve().parents[1]
EXAMPLE = ROOT / "examples" / "print-shop"
BEFORE, AFTER = EXAMPLE / "before.json", EXAMPLE / "after.json"


def run(*args):
    return subprocess.run([sys.executable, ROOT / "tools" / "recheck.py", *args],
                          capture_output=True, text=True)


class CommandTests(unittest.TestCase):
    def test_demo(self):
        demo = run("demo")
        self.assertEqual(demo.returncode, 0, demo.stderr)
        for line in ("3 need review, 1 unaffected", '"Friday" -> "Monday"',
                     "Mill schedule", "stock -> pickup -> courier",
                     "stock -> pickup -> email", "Unaffected work  proof"):
            self.assertIn(line, demo.stdout)

    def test_json_and_status(self):
        result = run(BEFORE, AFTER, "--json")
        self.assertEqual(result.returncode, 1, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["changes"][0]["id"], "stock")
        self.assertEqual(report["review"][0]["id"], "pickup")
        paths = {r["id"]: r["paths"] for r in report["review"]}
        self.assertEqual(paths["email"], [["stock", "pickup", "email"]])
        self.assertEqual(report["unaffected"], ["proof"])
        self.assertEqual(report["unchanged_facts"], ["art"])
        self.assertEqual(run(BEFORE, BEFORE).returncode, 0)

    def test_cli_errors(self):
        for args in [(BEFORE,), (BEFORE, EXAMPLE / "missing.json"), (BEFORE, __file__)]:
            result = run(*args)
            self.assertEqual(result.returncode, 2)
            self.assertFalse(result.stdout)
            self.assertTrue(result.stderr)
            self.assertNotIn("Traceback", result.stderr)


class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.old = json.loads(BEFORE.read_text(encoding="utf-8"))
        self.new = deepcopy(self.old)

    def report(self):
        return recheck.compare(recheck.parse(json.dumps(self.old)),
                               recheck.parse(json.dumps(self.new)))

    def test_dependency_order_has_no_effect(self):
        self.old["work"]["email"]["depends"] = ["pickup", "proof"]
        self.new["work"]["email"]["depends"] = ["proof", "pickup"]
        self.assertEqual(self.report()["changes"], [])

    def test_direct_edits_propagate(self):
        for field, value in [("text", "Ready on Tuesday."), ("owner", "Manager"),
                             ("depends", ["art"])]:
            self.new = deepcopy(self.old)
            self.new["work"]["pickup"][field] = value
            review = self.report()["review"]
            self.assertEqual({row["id"] for row in review}, {"pickup", "courier", "email"})
            self.assertEqual(review[0]["paths"], [("pickup",)])

    def test_all_routes_and_source_only_change(self):
        self.new["facts"]["stock"]["source"] = "Mill correction"
        self.new["facts"]["art"]["value"] = "Revision 4"
        for snapshot in (self.old, self.new):
            snapshot["work"]["send"] = dict(text="Send.", owner="Lee",
                                            depends=["email", "courier", "proof"])
        review = self.report()["review"]
        self.assertEqual(review[-1]["paths"], [
            ("art", "proof", "send"),
            ("stock", "pickup", "courier", "send"),
            ("stock", "pickup", "email", "send"),
        ])

    def test_removed_evidence_and_new_work(self):
        del self.new["facts"]["stock"]
        del self.new["work"]["pickup"]
        self.new["facts"]["time"] = dict(value="3 pm", source="Counter hours")
        self.new["work"]["slot"] = dict(text="Hold slot.", owner="Lee", depends=["time"])
        for item in ("courier", "email"):
            self.new["work"][item]["depends"] = ["slot"]
        report = self.report()
        statuses = {c["id"]: c["status"] for c in report["changes"]}
        self.assertEqual(statuses, dict(pickup="removed", stock="removed", slot="added",
                                       time="added", email="changed", courier="changed"))
        rows = {r["id"]: r for r in report["review"]}
        self.assertEqual(set(rows), {"slot", "email", "courier"})
        self.assertIn(("time", "slot", "courier"), rows["courier"]["paths"])
        self.assertEqual(rows["email"]["previous_paths"],
                         [("pickup", "email"), ("stock", "pickup", "email")])

    def test_bad_inputs(self):
        for raw in ["{", "[]", '{"facts":{},"work":{},"work":{}}',
                    '{"facts":null,"work":{}}', '{"facts":{},"work":{},"other":{}}']:
            with self.assertRaises(ValueError):
                recheck.parse(raw)
        for field, value in [("owner", ""), ("text", 4), ("extra", "x"),
                             ("depends", "stock"), ("depends", ["stock", "stock"]),
                             ("depends", [None]), ("depends", ["missing"]),
                             ("depends", ["email"]), ("depends", ["pickup"])]:
            self.new = deepcopy(self.old)
            self.new["work"]["pickup"][field] = value
            with self.assertRaises(ValueError):
                self.report()

    def test_id_rules(self):
        for key in ("stock", "Bad ID", "two--words"):
            self.new = deepcopy(self.old)
            self.new["work"][key] = self.new["work"]["pickup"]
            with self.assertRaises(ValueError):
                self.report()
        self.new = deepcopy(self.old)
        del self.new["facts"]["stock"]
        self.new["work"]["stock"] = dict(text="Buy paper.", owner="Lee", depends=[])
        with self.assertRaises(ValueError):
            self.report()

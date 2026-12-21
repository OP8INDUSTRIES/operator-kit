import csv
import io
import json
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

from tools.reconcile import main


SAMPLES = Path(__file__).resolve().parents[1] / "examples" / "orders"
FLAGS = ("--key", "order_id", "--compare", "qty,status", "--json")
HEADER = "order_id,qty,status\n"


def run_cli(*args):
    out, err = io.StringIO(), io.StringIO()
    with redirect_stdout(out), redirect_stderr(err):
        try:
            code = main(list(args))
        except SystemExit as exc:
            code = exc.code
    return code, out.getvalue(), err.getvalue()


def compare_text(a, b):
    """Exercise the same decoder and CSV reader using in-memory exports."""
    def open_csv(path, **options):
        data = {"a.csv": a, "b.csv": b}[path.name]
        if isinstance(data, str):
            data = data.encode("utf-8")
        return io.TextIOWrapper(io.BytesIO(data), **options)

    with patch.object(Path, "open", open_csv):
        return run_cli("a.csv", "b.csv", *FLAGS)


class ReconcileTests(unittest.TestCase):
    def test_demo_has_equal_totals_and_reviewable_differences(self):
        paths = [SAMPLES / name for name in ("ordered.csv", "packed.csv")]
        for path in paths:
            with path.open(newline="", encoding="utf-8") as f:
                self.assertEqual(sum(int(r["qty"]) for r in csv.DictReader(f)), 20)
        code, out, err = run_cli("demo")
        self.assertEqual((code, err), (0, ""))
        self.assertIn("Findings 7", out)
        self.assertIn('status "hold" -> "ready"', out)
        self.assertIn("B5,6", out)

        code, out, err = run_cli(*map(str, paths), *FLAGS)
        self.assertEqual((code, err), (1, ""))
        report = json.loads(out)
        self.assertEqual(report["matched"], 1)
        self.assertEqual([item["kind"] for item in report["issues"]], [
            "changed", "changed", "changed", "ambiguous", "missing", "extra", "blank_key",
        ])
        self.assertEqual(report["issues"][0]["changes"], {"qty": ["2", "5"]})

    def test_reordered_rows_and_columns_and_utf8_bom(self):
        a = "\ufeff" + HEADER + '007,1,"ready, today"\r\nA,2,café\r\n'
        b = 'qty,order_id,extra,status\n2,A,private,café\n1,007,private,"ready, today"\n'
        code, out, err = compare_text(a, b)
        self.assertEqual((code, err), (0, ""))
        self.assertEqual(json.loads(out)["matched"], 2)
        self.assertNotIn("private", out)

    def test_ids_and_values_are_exact_text(self):
        a = HEADER + "01,1,ok\nX,1,ok\nY,1,ok\nsame,2.00,ready \n"
        b = HEADER + "1,1,ok\nx,1,ok\nY ,1,ok\nsame,2,ready\n"
        code, out, _ = compare_text(a, b)
        self.assertEqual(code, 1)
        issues = json.loads(out)["issues"]
        self.assertEqual([i["id"] for i in issues if i["kind"] == "missing"], ["01", "X", "Y"])
        self.assertEqual([i["id"] for i in issues if i["kind"] == "extra"], ["1", "x", "Y "])
        self.assertEqual(issues[3]["changes"], {"qty": ["2.00", "2"], "status": ["ready ", "ready"]})

    def test_duplicates_retain_all_physical_lines_after_multiline_cells(self):
        a = HEADER + 'X,2,"first\nline"\nX,3,ready\n'
        b = HEADER + "X,5,ready\nX,0,ready\n"
        code, out, _ = compare_text(a, b)
        self.assertEqual(code, 1)
        self.assertEqual(json.loads(out)["issues"], [
            {"kind": "ambiguous", "id": "X", "first": [2, 4], "second": [2, 3]}
        ])

    def test_blank_ids_and_fields_on_both_sides_require_review(self):
        source = HEADER + ",2,ready\n  ,1,ready\nX, ,\n"
        code, out, _ = compare_text(source, source)
        self.assertEqual(code, 1)
        report = json.loads(out)
        self.assertEqual(report["matched"], 0)
        self.assertEqual([i["kind"] for i in report["issues"]], ["blank_key"] * 4 + ["blank_value"] * 2)
        self.assertEqual(report["issues"][-1]["fields"], ["qty", "status"])

    def test_header_only_file_and_repeated_orphan_id(self):
        code, out, _ = compare_text(HEADER, HEADER + "X,1,ready\nX,1,ready\n")
        self.assertEqual(code, 1)
        self.assertEqual([i["kind"] for i in json.loads(out)["issues"]], ["extra", "ambiguous"])

    def test_malformed_csv_and_headers_stop_the_comparison(self):
        cases = [
            ("", "line 1"),
            ("order_id,qty,\n", "line 1"),
            ("order_id,status\n", "Missing columns"),
            ("order_id,qty,qty,status\n", "Repeated column"),
            (HEADER + "X,2\n", "line 2"),
            (HEADER + 'X,2,"two\nlines"\nY,0,ok,extra\n', "line 4"),
            (HEADER + 'X,2,"unclosed', "line 2"),
            (HEADER + "\n", "line 2"),
            (b"\xff\xfe", "UTF-8"),
        ]
        for source, message in cases:
            with self.subTest(source=source):
                code, out, err = compare_text(HEADER, source)
                self.assertEqual((code, out), (2, ""))
                self.assertIn("b.csv", err)
                self.assertIn(message, err)

    def test_invalid_arguments_and_unreadable_input(self):
        for fields in ("qty,qty", "qty,", "order_id", ""):
            with self.subTest(fields=fields):
                code, _, err = run_cli("a.csv", "b.csv", "--key", "order_id", "--compare", fields)
                self.assertEqual(code, 2)
                self.assertIn("--compare", err)
        code, _, err = run_cli(str(SAMPLES), "b.csv", *FLAGS)
        self.assertEqual(code, 2)
        self.assertIn("Cannot read", err)


if __name__ == "__main__":
    unittest.main()

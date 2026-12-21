"""Check release inputs and the two offline copies of the workshop."""
from html import unescape
import json
from pathlib import Path
import re
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import pack
import start


class ReleaseInputs(unittest.TestCase):
    def test_only_installer_skills_are_packaged(self):
        # All remaining skills are still on disk, just like unreleased drafts.
        with patch.object(start, "SKILLS", ("check",)):
            skills = pack.guide_data()["skills"]
        self.assertEqual(list(skills), ["check"])

    def test_reject_unexpected_columns_and_cells(self):
        cases = (
            "order_id,qty,status,notes\n01,2,ready,extra",
            "order_id,qty,status,status\n01,2,ready,extra",
            "order_id,qty\n01,2",
            "order_id,qty,status\n01,2,ready,extra",
            "order_id,qty,status\n01,2",
        )
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "sample.csv"
            for content in cases:
                with self.subTest(content=content), self.assertRaises(ValueError):
                    path.write_text(content, encoding="utf-8")
                    pack.order_table(path)
            path.write_text("status,qty,order_id\nready,2,01", encoding="utf-8")
            self.assertEqual(pack.order_table(path), [{"order_id": "01", "qty": "2", "status": "ready"}])

    def test_reject_source_directory_link(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(pack, "ROOT", Path(folder)):
            try:
                (pack.ROOT / "skills").symlink_to(ROOT / "skills", target_is_directory=True)
            except (OSError, NotImplementedError):
                self.skipTest("Directory symlinks unavailable")
            with self.assertRaisesRegex(ValueError, "symlink"):
                pack.guide_data()


class WorkshopTest(unittest.TestCase):
    def test_default_prompts_match_the_manual_and_roles(self):
        folder = ROOT / "workshop"
        page = (folder / "START-HERE.html").read_text(encoding="utf-8")
        manual = (folder / "prompts.md").read_text(encoding="utf-8")
        prompts = re.findall(r"```text\n(.*?)\n```", manual, re.DOTALL)
        data, _ = json.JSONDecoder().raw_decode(page.split("<script>const data=", 1)[1])
        inputs = {name: unescape(value) for name, value in
                  re.findall(r'<textarea id="([^"]+)"[^>]*>(.*?)</textarea>', page, re.DOTALL)}
        source = data["source"] + "\n" + inputs["question"]
        second = data["source"] + "\n" + inputs["second"]
        packet = data["packet"] + "\n" + inputs["idea"] + "\n\n" + data["source"] + "\n" + inputs["facts"]
        lesson = "APPROVED IN THIS FICTIONAL BUSINESS ONLY\n" + inputs["lesson"]

        def prompt(*parts):
            return "\n\n".join((data["control"], *parts))

        expected = [prompt(data["route"], source)]
        for name in ("researcher", "builder", "reviewer"):
            role = folder / "team" / ".codex" / "agents" / f"{name}.toml"
            instructions = role.read_text(encoding="utf-8").split('"""')[1].strip()
            self.assertEqual(data["roles"][name], instructions)
            expected.append(prompt(instructions, source + data["parts"][name]))
        expected.extend((
            prompt(data["common"], data["act"], data["simple"], packet),
            prompt(data["common"], data["act"] + "\n" + data["challenge"], data["check"], packet),
            prompt(data["roles"]["reviewer"], packet, data["manual"]),
            prompt(data["route"], second),
            prompt(data["route"], lesson, second),
        ))
        self.assertIn("evidence against", data["challenge"])
        self.assertEqual(prompts, expected)

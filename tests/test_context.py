"""Exercise the local handoff commands with fictional notes in disposable folders."""
from datetime import date
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


TEMPLATE = Path(__file__).resolve().parents[1] / "Personal context"
STATIC = ("START.md", "AGENTS.md", "CLAUDE.md", "GEMINI.md", "tools/context.py", "tools/reminders.py")
NOTES = {"PROFILE.md": "# My preferences\n", "PROJECT.md": "# This project\n",
         "REVIEW.md": "# Pending changes\n"}


class ContextTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.home = self.root / "home"
        self.home.mkdir()
        self.kit = self.root / "kit"
        self.template = self.kit / "Personal context"
        (self.template / "tools").mkdir(parents=True)
        (self.kit / "tools").mkdir()
        (self.kit / "tools/start.py").touch()
        (self.kit / "START-HERE.html").touch()
        for name in STATIC:
            shutil.copyfile(TEMPLATE / name, self.template / name)
        for name, text in NOTES.items():
            (self.template / name).write_bytes(text.encode())
        self.work = self.root / "My first folder"
        self.next = self.root / "Another project"

    def cli(self, *args, cwd=None, fail=False, stdin=None):
        env = dict(os.environ, HOME=str(self.home), USERPROFILE=str(self.home),
                   CLAUDE_CONFIG_DIR=str(self.home / "custom"), PYTHONUTF8="1")
        result = subprocess.run([sys.executable, "-B", "tools/context.py", *args], cwd=cwd or self.work,
                                env=env, capture_output=True, encoding="utf-8", input=stdin)
        if fail:
            self.assertNotEqual(result.returncode, 0, result.stdout)
            self.assertNotIn("Traceback", result.stderr)
        else:
            self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout

    def start(self):
        self.cli("init", self.work, cwd=self.template)

    def test_blank_then_handoff_has_only_approved_preferences(self):
        (self.template / "PROFILE.md").write_text("# My preferences\n- Old template note")
        self.start()
        for name, text in NOTES.items():
            self.assertEqual((self.work / name).read_text(), text)
        self.cli("propose", "profile", "Use British spelling.")
        self.cli("approve")
        self.cli("propose", "project", "The story is set in Montréal.")
        self.cli("approve")
        self.cli("propose", "profile", "Pending wording")
        for name in ("private.txt", ".claude/settings.local.json", ".codex/hooks.json", "tools/extra.py"):
            path = self.work / name
            path.parent.mkdir(exist_ok=True)
            path.write_text("Unrelated file")
        basic = self.cli("show")
        full = self.cli("show", "--project")
        self.assertIn("British spelling", basic)
        self.assertNotIn("Montréal", basic)
        self.assertIn("Montréal", full)
        self.assertIn("British spelling", full)
        self.assertNotIn("Pending wording", full)
        self.assertNotIn("Unrelated file", full)
        self.cli("new", self.next)
        actual = {f.relative_to(self.next).as_posix() for f in self.next.rglob("*") if f.is_file()}
        self.assertEqual(actual, set(STATIC) | set(NOTES) | {".gitignore"})
        for name in (*STATIC, "PROFILE.md"):
            self.assertEqual((self.next / name).read_bytes(), (self.work / name).read_bytes())
        self.assertIn("*", (self.next / ".gitignore").read_text().splitlines())
        for name in ("PROJECT.md", "REVIEW.md"):
            self.assertEqual((self.next / name).read_text(), NOTES[name])
        self.assertNotIn("Montréal", self.cli("show", "--project", cwd=self.next))
        self.assertEqual(list(self.home.iterdir()), [])

    def test_pending_then_approve_undo_and_discard(self):
        self.start()
        profile = self.work / "PROFILE.md"
        original = b"# My preferences\r\n\r\n- Use short examples."
        profile.write_bytes(original)
        self.cli("propose", "profile", stdin="Show an example first.\n")
        self.assertEqual(profile.read_bytes(), original)
        review = (self.work / "REVIEW.md").read_text()
        self.assertIn("Suggested for PROFILE.md on " + date.today().isoformat(), review)
        self.assertTrue(review.endswith("\n\n- Show an example first.\n"))
        self.cli("propose", "project", "Another idea", fail=True)
        self.cli("approve")
        self.assertIn("Show an example first.", profile.read_text())
        self.assertNotIn("Show an example first.", (self.work / ".context-undo.json").read_text())
        self.cli("approve", fail=True)
        self.cli("propose", "profile", "Show an example first.", fail=True)
        self.cli("propose", "project", "Maybe later")
        self.cli("undo", fail=True)
        self.cli("discard")
        self.cli("undo")
        self.assertEqual(profile.read_bytes(), original)
        self.assertEqual((self.work / "REVIEW.md").read_text(), NOTES["REVIEW.md"])
        self.assertEqual((self.work / "PROJECT.md").read_text(), NOTES["PROJECT.md"])
        self.cli("undo", fail=True)
        self.assertEqual(list(self.work.glob(".context-*")), [])

    def test_stale_review_destination_and_undo_are_protected(self):
        self.start()
        project = self.work / "PROJECT.md"
        self.cli("propose", "project", "Work in progress")
        changed = "# This project\n- I edited this manually."
        project.write_text(changed)
        self.cli("approve", fail=True)
        self.assertEqual(project.read_text(), changed)
        self.cli("discard")
        self.cli("propose", "project", "Keep this step")
        self.cli("approve")
        project.write_text(changed)
        self.cli("undo", fail=True)
        self.assertEqual(project.read_text(), changed)
        self.cli("propose", "profile", "Example")
        review = self.work / "REVIEW.md"
        review.write_text("Manual update")
        self.cli("approve", fail=True)
        self.cli("discard", fail=True)
        self.assertEqual(review.read_text(), "Manual update")
        self.assertEqual((self.work / "PROFILE.md").read_text(), NOTES["PROFILE.md"])

    def test_manual_review_invalid_proposals_and_overlapping_writes(self):
        self.start()
        self.cli("propose", "profile", "", fail=True)
        self.cli("propose", "profile", "First\n- Second", fail=True)
        self.cli("propose", "project", "x" * 901, fail=True)
        self.cli("propose", "profile", "<strong>Examples</strong>", fail=True)
        self.cli("propose", "profile", "[Examples](./file)", fail=True)
        lock = self.work / ".context-writing"
        lock.touch()
        self.cli("propose", "profile", "Wait for me", fail=True)
        self.assertTrue(lock.exists())
        lock.unlink()
        review = self.work / "REVIEW.md"
        manual = "# Pending changes\n\nSuggested for PROFILE.md\n\n- Give examples.\n"
        review.write_text(manual)
        for args in [("approve",), ("discard",), ("propose", "profile", "Other")]:
            self.cli(*args, fail=True)
        self.assertEqual(review.read_text(), manual)
        self.assertNotIn("Give examples.", self.cli("show", "--project"))

    def test_refuse_nested_targets_existing_folders_and_modifying_kit(self):
        self.cli("propose", "profile", "Private", cwd=self.template, fail=True)
        self.start()
        for folder in [self.work, self.kit / "new", self.work / "nested", self.home / ".gemini",
                       self.home / "custom", self.root / "does-not-exist" / "my-project"]:
            self.cli("init", folder, cwd=self.template if folder.parent != self.work else self.work, fail=True)
        self.assertEqual(list(self.home.iterdir()), [])
        self.assertEqual((self.template / "REVIEW.md").read_text(), NOTES["REVIEW.md"])

    def test_links_never_import_outside_notes_or_replace_files(self):
        self.start()
        outside = self.root / "other.md"
        outside.write_text("# My preferences\n- Unrelated text")
        profile = self.work / "PROFILE.md"
        profile.unlink()
        try:
            profile.symlink_to(outside)
        except (OSError, NotImplementedError):
            self.skipTest("Links unavailable")
        for args in [("new", self.next), ("show",), ("propose", "profile", "Other")]:
            self.cli(*args, fail=True)
        self.assertFalse(self.next.exists())
        self.cli("propose", "project", "Another idea")
        (self.work / ".context-undo.json").symlink_to(outside)
        self.cli("approve", fail=True)
        self.assertEqual((self.work / "PROJECT.md").read_text(), NOTES["PROJECT.md"])
        self.assertEqual(outside.read_text(), "# My preferences\n- Unrelated text")

    def test_changes_during_review_survive(self):
        self.start()
        self.cli("propose", "profile", "Give examples first")
        project = self.work / "PROFILE.md"
        decide = runpy.run_path(str(self.work / "tools/context.py"))["decide"]
        update = decide.__globals__["update"]
        newer = "# My preferences\n- I edited this file independently.\n"

        def other_editor(changes, expected):
            project.write_text(newer)
            update(changes, expected)

        with patch.dict(decide.__globals__, update=other_editor), self.assertRaises(ValueError):
            decide(True)
        self.assertEqual(project.read_text(), newer)
        self.assertIn("Give examples first", (self.work / "REVIEW.md").read_text())

    def test_failure_mid_approval_restores_the_originals(self):
        self.start()
        self.cli("propose", "project", "Save the blue version")
        before = {p: p.read_bytes() for p in self.work.iterdir() if p.is_file()}
        decide = runpy.run_path(str(self.work / "tools/context.py"))["decide"]
        replace = os.replace

        def interrupted(src, dest):
            if dest == self.work / "REVIEW.md":
                raise OSError("write failed")
            return replace(src, dest)

        with patch.object(os, "replace", interrupted), self.assertRaises(OSError):
            decide(True)
        self.assertEqual(before, {p: p.read_bytes() for p in self.work.iterdir() if p.is_file()})
        self.cli("approve")


if __name__ == "__main__":
    unittest.main()

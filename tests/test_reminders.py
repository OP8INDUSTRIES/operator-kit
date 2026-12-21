"""Run generated commands in disposable projects. No AI account or network."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


SOURCE = Path(__file__).resolve().parents[1] / "Personal context/tools/reminders.py"
FILES = {"codex": ".codex/hooks.json", "claude": ".claude/settings.local.json"}


class Reminders(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.base = Path(folder.name).resolve()
        self.home = self.base / "home"
        self.home.mkdir()
        name = "My project" if os.name == "nt" else "A reader's $project"
        self.project = self.base / name
        self.script = self.project / "tools/reminders.py"
        self.script.parent.mkdir(parents=True)
        shutil.copyfile(SOURCE, self.script)
        for filename in ("START.md", "PROFILE.md", "PROJECT.md"):
            (self.project / filename).write_text("private fixture", encoding="utf-8")
        self.review = self.project / "REVIEW.md"
        self.review.write_text("# Pending changes\n", encoding="utf-8")
        self.env = dict(os.environ, HOME=str(self.home), USERPROFILE=str(self.home),
                        CODEX_HOME=str(self.home / "codex"), CLAUDE_CONFIG_DIR=str(self.home / "claude"))

    def cli(self, *args, ok=True):
        result = subprocess.run([sys.executable, "-I", "-B", "-S", str(self.script), *args],
                                cwd=self.project, env=self.env, capture_output=True, text=True)
        self.assertEqual(result.returncode == 0, ok, result.stderr)
        return result.stdout

    def invoke(self, group):
        handler, = group[0]["hooks"]
        self.assertEqual(handler["type"], "command")
        self.assertLessEqual(handler["timeout"], 5)
        command = handler["command"]
        if "args" in handler:
            command = [command, *handler["args"]]
        result = subprocess.run(command, shell=isinstance(command, str), cwd=self.project,
                                input=b'{"prompt":"private fixture","last_assistant_message":"private fixture"}',
                                env=self.env, capture_output=True, timeout=10, check=True)
        self.assertEqual(result.stderr, b"")
        self.assertNotIn(b"private fixture", result.stdout)
        return json.loads(result.stdout)

    def test_both_apps_start_then_stop_without_reopening_the_turn(self):
        self.assertIn("No pending", self.cli("status"))
        for client, name in FILES.items():
            with self.subTest(client=client):
                self.review.write_text("# Pending changes\n", encoding="utf-8")
                path = self.project / name
                self.cli("enable", client)
                config = path.read_bytes()
                self.cli("enable", client)
                self.assertEqual(path.read_bytes(), config)
                hooks = json.loads(config)["hooks"]
                self.assertEqual(set(hooks), {"SessionStart", "Stop"})
                context = self.invoke(hooks["SessionStart"])["hookSpecificOutput"]
                self.assertEqual(context["hookEventName"], "SessionStart")
                for ref in ("START.md", "PROFILE.md", "PROJECT.md", "REVIEW.md"):
                    self.assertIn(ref, context["additionalContext"])
                self.assertEqual(self.invoke(hooks["Stop"]), {})
                self.review.write_text("# Pending changes\nprivate fixture", encoding="utf-8")
                before = {p: p.read_bytes() for p in self.project.rglob("*") if p.is_file()}
                self.assertIn("Review needed", self.cli("status", client))
                reminder = self.invoke(hooks["Stop"])
                self.assertEqual(set(reminder), {"systemMessage"})
                self.assertIn("REVIEW.md", reminder["systemMessage"])
                self.assertEqual(before, {p: p.read_bytes() for p in self.project.rglob("*") if p.is_file()})
                self.cli("disable", client)
                self.cli("disable", client)
                self.assertFalse(path.exists())
        self.assertFalse(list(self.home.iterdir()))

    def test_existing_or_customized_settings_are_preserved(self):
        for client, name in FILES.items():
            target = self.project / name
            target.parent.mkdir()
            other = target.parent / ("config.toml" if client == "codex" else "settings.json")
            other.write_bytes(b"mine")
            self.cli("enable", client, ok=False)
            self.assertFalse(target.exists())
            self.assertEqual(other.read_bytes(), b"mine")
            other.unlink()
            self.cli("enable", client)
            contents = target.read_bytes() + b" "
            target.write_bytes(contents)
            for action in ("enable", "disable"):
                self.cli(action, client, ok=False)
                self.assertEqual(target.read_bytes(), contents)

    def test_avoid_original_kit_missing_notes_and_user_settings(self):
        (self.base / "START-HERE.html").touch()
        (self.base / "tools").mkdir()
        (self.base / "tools/start.py").touch()
        self.cli("enable", "codex", ok=False)
        (self.base / "START-HERE.html").unlink()
        self.env["CODEX_HOME"] = str(self.project / ".codex")
        self.cli("enable", "codex", ok=False)
        self.env["CODEX_HOME"] = str(self.home)
        self.review.unlink()
        self.cli("enable", "claude", ok=False)
        self.assertFalse((self.project / ".claude").exists())
        self.assertFalse((self.project / ".codex").exists())

    def test_linked_notes_settings_and_parent_directory_are_refused(self):
        folder = self.project / ".claude"
        try:
            folder.symlink_to(self.home, target_is_directory=True)
        except (OSError, NotImplementedError):
            self.skipTest("Symlinks unavailable")
        self.cli("enable", "claude", ok=False)
        self.assertFalse(list(self.home.iterdir()))
        folder.unlink()
        folder.mkdir()
        target = self.project / FILES["claude"]
        target.symlink_to(self.home / "missing")
        self.cli("enable", "claude", ok=False)
        self.cli("disable", "claude", ok=False)
        self.assertTrue(target.is_symlink())
        self.review.unlink()
        self.review.symlink_to(self.project / "PROFILE.md")
        self.cli("enable", "codex", ok=False)
        result = json.loads(self.cli("stop"))
        self.assertEqual(set(result), {"systemMessage"})
        self.assertIn("skipped", result["systemMessage"])


if __name__ == "__main__":
    unittest.main()

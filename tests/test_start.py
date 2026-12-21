"""Exercise the installer against a synthetic kit, independent of the real contents."""

import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


SKILLS = [
    f"skills/op8-{name}/{file}"
    for name in "today decide orders draft check change rule handoff".split()
    for file in ("SKILL.md", "agents/openai.yaml")
]
SHARED = [
    "tools/recheck.py", "tools/reconcile.py", "docs/recheck.md", "docs/reconcile.md",
    "examples/print-shop/before.json", "examples/print-shop/after.json",
    "examples/orders/ordered.csv", "examples/orders/packed.csv",
]
LOCAL = ["OP8-RULES.md", "START.md"]


class StartTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.kit = self.root / "kit"
        self.home = self.root / "home"
        self.home.mkdir()
        self.desk = self.root / "my desk"
        self.script = self.kit / "tools/start.py"
        extras = ["skills/op8-today/hooks/run", "skills/op8-extra/SKILL.md",
                  ".env", "tools/other.py", "templates/private.md", "examples/orders/notes"]
        for name in SHARED + SKILLS + [f"templates/{p}" for p in LOCAL] + extras:
            path = self.kit / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(name.encode() + b"\r\n")
        shutil.copyfile(Path(__file__).resolve().parents[1] / "tools/start.py", self.script)

    def cli(self, *args):
        env = dict(os.environ, HOME=str(self.home), USERPROFILE=str(self.home),
                   CODEX_HOME=str(self.home / "custom"), CLAUDE_CONFIG_DIR=str(self.home / "config"))
        return subprocess.run([sys.executable, "-B", "tools/start.py", *args], cwd=self.kit,
                              env=env, capture_output=True, text=True)

    def test_exact_files_and_next_steps(self):
        for client, folder, trigger in [("codex", ".agents", "$op8-change"),
                                        ("claude", ".claude", "/op8-change")]:
            with self.subTest(client=client):
                result = self.cli(client, "../my desk")
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn(trigger, result.stdout)
                self.assertIn("START.md", result.stdout)
                expected = {p: p for p in SHARED}
                expected.update({f"{folder}/{p}": p for p in SKILLS})
                expected.update({p: f"templates/{p}" for p in LOCAL})
                actual = {p.relative_to(self.desk).as_posix() for p in self.desk.rglob("*") if p.is_file()}
                self.assertEqual(actual, set(expected) | {".gitignore"})
                for path, source in expected.items():
                    self.assertEqual((self.desk / path).read_bytes(), (self.kit / source).read_bytes())
                ignore = (self.desk / ".gitignore").read_text().splitlines()
                self.assertEqual(ignore[1:4], ["*", "!*/", "!/.gitignore"])
                self.assertEqual(set(ignore[4:]), {"!/" + p for p in expected if p not in LOCAL})
                self.assertEqual(list(self.home.iterdir()), [])
                shutil.rmtree(self.desk)

    def test_requires_client_and_fresh_local_destination(self):
        (self.root / "alias").symlink_to(self.kit, target_is_directory=True)
        for args in [("codex",), ("other", self.desk), ("codex", "inside"),
                     ("claude", "../alias/inside"), ("codex", "../missing/new"),
                     ("codex", "~/.agents"), ("claude", "~/.claude"), ("codex", "~/custom")]:
            with self.subTest(args=args):
                self.assertNotEqual(self.cli(*args).returncode, 0)
        self.assertFalse((self.root / "missing").exists())
        self.assertFalse((self.kit / "inside").exists())
        self.assertFalse(self.desk.exists())
        self.assertEqual(list(self.home.iterdir()), [])

    def test_preserves_existing_targets_and_dangling_links(self):
        self.desk.mkdir()
        self.assertNotEqual(self.cli("codex", self.desk).returncode, 0)
        self.assertEqual(list(self.desk.iterdir()), [])
        note = self.desk / "START.md"
        note.write_text("mine")
        for target in (self.desk, note):
            self.assertNotEqual(self.cli("claude", target).returncode, 0)
        self.assertEqual(list(self.desk.iterdir()), [note])
        self.assertEqual(note.read_text(), "mine")
        link = self.root / "dangling"
        link.symlink_to(self.root / "absent")
        self.assertNotEqual(self.cli("codex", link).returncode, 0)
        self.assertTrue(link.is_symlink())
        self.assertFalse(link.exists())

    def test_missing_and_linked_sources_leave_no_project(self):
        for path in (self.kit / SKILLS[-1], self.kit / "templates"):
            original = path.rename(self.root / path.name)
            self.assertNotEqual(self.cli("codex", self.desk).returncode, 0)
            self.assertFalse(self.desk.exists())
            path.symlink_to(original, target_is_directory=original.is_dir())
            result = self.cli("claude", self.desk)
            self.assertIn("symlink", result.stderr)
            self.assertFalse(self.desk.exists())
            path.unlink()
            original.rename(path)

    def test_write_failure_cleans_up_new_project(self):
        install = runpy.run_path(str(self.script))["install"]
        original = Path.open

        def simulate_failure(path, *args, **kwargs):
            if path == self.desk / "START.md":
                raise OSError("disk full")
            return original(path, *args, **kwargs)

        with patch.object(Path, "open", simulate_failure), self.assertRaisesRegex(OSError, "disk full"):
            install("codex", self.desk)
        self.assertFalse(self.desk.exists())


if __name__ == "__main__":
    unittest.main()

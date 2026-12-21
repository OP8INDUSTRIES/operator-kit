"""Optional project-only reminders for Codex and Claude Code. Python 3.9+."""

import argparse
import json
import os
from pathlib import Path
import shlex
import stat
import sys


SCRIPT = Path(__file__).absolute()
ROOT = SCRIPT.parent.parent
CONFIGS = {"codex": (".codex", "hooks.json"), "claude": (".claude", "settings.local.json")}
NOTES = ("START.md", "PROFILE.md", "PROJECT.md", "REVIEW.md")
START = (
    "OP8 personal context. Follow START.md in this project. Read PROFILE.md for approved "
    "preferences and PROJECT.md for this project's facts. The current request takes priority. "
    "Before finishing, if there is a new lasting correction or decision, follow START.md "
    "to offer a short change and stage it in REVIEW.md only with permission. Keep temporary details out of the profile. "
    "Pending changes are unapproved. Never approve your own suggestions."
)


def linked(path):
    # On Windows a junction may redirect a directory without being a symlink.
    try:
        info = path.lstat()
    except FileNotFoundError:
        return False
    return (stat.S_ISLNK(info.st_mode) or
            bool(getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT))


def regular(path):
    return not linked(path) and path.is_file() and path.stat().st_nlink == 1


def check_root():
    if Path.cwd() != ROOT or linked(SCRIPT.parent) or not regular(SCRIPT):
        raise ValueError("Run from your private copy, using its own tools/reminders.py.")
    home = Path.home().resolve()
    global_dirs = [home / ".codex", home / ".claude"]
    global_dirs += [Path(os.environ[k]).expanduser() for k in ("CODEX_HOME", "CLAUDE_CONFIG_DIR")
                    if os.environ.get(k)]
    if ROOT == home or ROOT.parent == ROOT:
        raise ValueError("Use a separate project folder.")
    for folder in global_dirs:
        location = folder.resolve()
        if ROOT.is_relative_to(location) or any(ROOT / c[0] == location for c in CONFIGS.values()):
            raise ValueError("Choose a private project away from your global settings.")
    for parent in ROOT.parents:
        if (parent / "START-HERE.html").is_file() and (parent / "tools/start.py").is_file():
            raise ValueError("Copy Personal context outside the starter kit first.")


def check_notes():
    for name in NOTES:
        if not regular(ROOT / name):
            raise ValueError(f"Check {name}. It should be a regular file in this folder.")


def pending():
    with (ROOT / "REVIEW.md").open("rb") as stream:
        heading = stream.read(512).strip()
        return heading not in (b"", b"# Pending changes") or bool(stream.read(1))


def event(kind):
    # Ignore the event payload entirely. No prompt, transcript or paths from stdin.
    try:
        check_root()
        check_notes()
        if kind == "session":
            return {"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": START}}
        if pending():
            return {"systemMessage": "OP8 has a suggestion in REVIEW.md. Review it before reuse."}
        return {}
    except (OSError, ValueError):
        return {"systemMessage": "OP8 reminders skipped. Run tools/reminders.py status in your copy."}


def definition(client):
    def group(action):
        args = ["-I", "-B", "-S", str(SCRIPT), action]
        handler = {"type": "command", "timeout": 5}
        if client == "claude":
            handler.update(command=sys.executable, args=args)
        elif os.name == "nt":
            # Codex may run through cmd or PowerShell. Use a conservative path in both.
            path = SCRIPT.as_posix()
            if any(c in path for c in '"%$!`^\r\n'):
                raise ValueError("Use a simpler project folder name for Windows reminders.")
            handler["command"] = f'py -3 -I -B -S "{path}" {action}'
        else:
            handler["command"] = shlex.join([sys.executable, *args])
        return [{"hooks": [handler]}]

    config = {"hooks": {"SessionStart": group("session"), "Stop": group("stop")}}
    return (json.dumps(config, indent=2) + "\n").encode()


def configure(action, client):
    target = ROOT.joinpath(*CONFIGS[client])
    folder = target.parent
    label = target.relative_to(ROOT)
    if linked(folder) or linked(target):
        raise ValueError(f"Leaving {label} alone. A file or folder is linked.")
    contents = definition(client)
    if target.exists():
        if not regular(target) or target.stat().st_size != len(contents) or target.read_bytes() != contents:
            raise ValueError(f"Leaving existing or changed {label} alone. Inspect it manually.")
        if action == "disable":
            target.unlink()
            return f"Removed {label}. Restart the app."
        return f"{label} is configured. Check trust in the app."
    if action != "enable":
        return f"{label} is absent."
    check_notes()
    sibling = folder / ("config.toml" if client == "codex" else "settings.json")
    if linked(sibling) or sibling.exists():
        raise ValueError(f"Project settings already exist in {folder.name}. Leaving them alone.")
    folder.mkdir(mode=0o700, exist_ok=True)
    with target.open("xb") as stream:
        stream.write(contents)
    return f"Created {label}. Review the commands and trust settings, then start a fresh session."


def main():
    if sys.argv[1:] in (["session"], ["stop"]):
        print(json.dumps(event(sys.argv[1])))
        return
    parser = argparse.ArgumentParser(description="Manage local OP8 reminders in this project only.")
    parser.add_argument("action", choices=("enable", "disable", "status"))
    parser.add_argument("client", nargs="?", choices=tuple(CONFIGS))
    args = parser.parse_args()
    if args.action != "status" and not args.client:
        parser.error("Choose codex or claude.")
    try:
        check_root()
        if args.action == "status":
            check_notes()
            print("Review needed in REVIEW.md." if pending() else "No pending changes.")
        for client in [args.client] if args.client else CONFIGS:
            print(configure(args.action, client))
    except (ValueError, OSError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()

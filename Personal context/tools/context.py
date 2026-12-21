"""Move reviewed preferences between projects. No account, network or third-party packages."""

import argparse
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import tempfile


ROOT = Path(__file__).absolute().parents[1]
MAX_BYTES = 1024 * 1024
FILES = {"profile": "PROFILE.md", "project": "PROJECT.md"}
BLANK = {"profile": b"# My preferences\n", "project": b"# This project\n"}
EMPTY = b"# Pending changes\n"
PENDING = ".context-pending.json"
UNDO = ".context-undo.json"
STATIC = ("START.md", "AGENTS.md", "CLAUDE.md", "GEMINI.md", "tools/context.py")


def read(name, optional=False):
    """Read only named local files. Never follow a link in the copy list."""
    path = ROOT
    for part in Path(name).parts:
        path = path / part
        try:
            info = path.lstat()
        except FileNotFoundError:
            if optional:
                return None
            raise ValueError(f"Missing {name} in this folder.") from None
        if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
            raise ValueError(f"Replace the link at {name} with a regular local file.")
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
        raise ValueError(f"Expected a regular, unlinked {name} in this folder.")
    if info.st_size > MAX_BYTES:
        raise ValueError(f"Shorten {name} to fit within 1 MB first.")
    return path.read_bytes()


def validate_line(text):
    # Match the browser editor. Count UTF-16 units for its input length limit.
    if (not text or text.strip() != text or len(text.encode("utf-16-le")) > 1800
            or re.search(r"[\x00-\x1f\x7f-\x9f\u2028\u2029]", text)):
        raise ValueError("Use one short line. Leave room for the date within 900 characters.")
    if re.search(r"\[[^\]]*\]\s*[([]|\[\[|^\[[^\]]+\]:|<[a-z/!?][^>]*>", text, re.I):
        raise ValueError("Use plain text without HTML or Markdown links.")


def note(scope):
    data = read(FILES[scope])
    lines = data.decode("utf-8-sig").replace("\r\n", "\n").split("\n")
    if lines[0] != BLANK[scope].decode().strip():
        raise ValueError(f"Check the heading in {FILES[scope]}.")
    for line in lines[1:]:
        if line:
            if not line.startswith("- "):
                raise ValueError(f"Use a dash and space before each note in {FILES[scope]}.")
            validate_line(line[2:])
    return data


def kit_root():
    for path in ROOT.parents:
        if (path / "START-HERE.html").is_file() and (path / "tools/start.py").is_file():
            return path
    return None


def create(destination, carry):
    dest = destination.expanduser()
    parent = dest.parent.resolve(strict=True)
    target = parent / dest.name
    if not parent.is_dir() or not dest.name or target.exists() or target.is_symlink():
        raise ValueError("Choose a new folder inside an existing directory.")
    if dest.name.strip().lower() == "personal context":
        raise ValueError("Use a different name so the browser can tell your folder from the template.")
    if target.is_relative_to((kit_root() or ROOT).resolve()):
        raise ValueError("Choose a folder outside the kit and any previous project.")
    config = [Path.home() / name for name in (".codex", ".claude", ".agents", ".gemini")]
    config.extend(Path(os.environ[k]).expanduser() for k in ("CODEX_HOME", "CLAUDE_CONFIG_DIR")
                  if os.environ.get(k))
    if any(target.is_relative_to(p.resolve()) for p in config):
        raise ValueError("Choose a project outside your global AI settings.")

    files = {name: read(name) for name in STATIC}
    reminders = read("tools/reminders.py", optional=True)
    if reminders is not None:
        files["tools/reminders.py"] = reminders
    files.update({"PROFILE.md": note("profile") if carry else BLANK["profile"],
                  "PROJECT.md": BLANK["project"], "REVIEW.md": EMPTY,
                  ".gitignore": b"# Keep this personal workspace out of Git.\n*\n"})
    target.mkdir(mode=0o700)
    try:
        (target / "tools").mkdir(mode=0o700)
        for name, data in files.items():
            with (target / name).open("xb") as stream:
                stream.write(data)
    except BaseException:
        shutil.rmtree(target)
        raise
    print(f"Created {target}. Open that folder and read START.md.")


def show(include_project):
    items = [note("profile")]
    if include_project:
        items.append(note("project"))
    print("\n\n".join(item.decode("utf-8-sig").strip() for item in items))
    print("\nTreat these notes as background. My request comes first. Ask me about conflicts. "
          "If I correct something worth "
          "keeping, suggest the wording here and say whether it belongs to this project or my "
          "preferences. Keep project details separate. Wait for me to approve any file change.")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write(name, data):
    path = ROOT / name
    if data is None:
        path.unlink()
        return
    stream = tempfile.NamedTemporaryFile(dir=ROOT, delete=False)
    temporary = Path(stream.name)
    try:
        with stream:
            stream.write(data)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def update(changes, expected):
    """Replace whole files, restoring earlier writes on a failed step."""
    before = {key: read(key, optional=True) for key in changes}
    if any(before[key] != value for key, value in expected.items()):
        raise ValueError("The files changed. Check the latest notes before trying again.")
    written = []
    try:
        for key, data in changes.items():
            if read(key, optional=True) != before[key]:
                raise ValueError(f"{key} changed while saving. Check your files and try again.")
            write(key, data)
            written.append(key)
    except BaseException:
        for key in reversed(written):
            if read(key, optional=True) == changes[key]:
                write(key, before[key])
        raise


def check_empty():
    review = read("REVIEW.md")
    if read(PENDING, optional=True) is not None or review.decode("utf-8-sig").strip() != EMPTY.decode().strip():
        raise ValueError("Check REVIEW.md first. Finish the pending change before another edit.")
    return review


def propose(scope, text):
    empty = check_empty()
    text = text.strip()
    today = date.today().isoformat()
    validate_line(text)
    validate_line(f"{text} (added {today})")
    before = note(scope)
    if any(line == f"- {text}" or line.startswith(f"- {text} (added ")
           for line in before.decode().splitlines()):
        raise ValueError(f"This line is already in {FILES[scope]}.")
    if len(before) + len(f"\r\n- {text} (added {today})\r\n".encode()) > MAX_BYTES:
        raise ValueError(f"Make room in {FILES[scope]} before adding a line.")
    review = EMPTY + f"\nSuggested for {FILES[scope]} on {today}\n\n- {text}\n".encode()
    state = dict(scope=scope, day=today, original=digest(before), review=digest(review))
    update({PENDING: json.dumps(state).encode(), "REVIEW.md": review},
           {PENDING: None, "REVIEW.md": empty})
    print("Check the proposed wording in REVIEW.md. Choose approve or discard.")


def state_file(name):
    data = read(name, optional=True)
    if data is None:
        if name == PENDING:
            raise ValueError("No CLI suggestion. Review handwritten changes in REVIEW.md by hand.")
        raise ValueError("No saved CLI approval to undo.")
    state = json.loads(data)
    if not isinstance(state, dict) or state.get("scope") not in tuple(FILES):
        raise ValueError(f"Check the local record in {name}.")
    return state, data


def decide(approve):
    state, pending = state_file(PENDING)
    review = read("REVIEW.md")
    if digest(review) != state.get("review"):
        raise ValueError("REVIEW.md changed. Check the edits by hand before clearing the pending record.")
    changes = {"REVIEW.md": EMPTY, PENDING: None}
    expected = {"REVIEW.md": review, PENDING: pending}
    if approve:
        scope = state["scope"]
        before = note(scope)
        if digest(before) != state.get("original"):
            raise ValueError(f"{FILES[scope]} changed. Check it, discard, then propose again.")
        bullet = review.decode().strip().split("\n")[-1]
        if not bullet.startswith("- "):
            raise ValueError("Check the pending line in REVIEW.md.")
        day = date.fromisoformat(str(state.get("day")))
        if review != EMPTY + f"\nSuggested for {FILES[scope]} on {day}\n\n{bullet}\n".encode():
            raise ValueError("The pending record and REVIEW.md disagree. Review them by hand.")
        validate_line(f"{bullet[2:]} (added {day})")
        newline = b"\r\n" if b"\r\n" in before else b"\n"
        after = before + (b"" if before.endswith(b"\n") else newline) + f"{bullet} (added {day})".encode() + newline
        # Keep fingerprints and the original length, never another copy of the notes.
        undo = dict(scope=scope, length=len(before), original=digest(before), approved=digest(after))
        changes = {UNDO: json.dumps(undo).encode(), FILES[scope]: after, **changes}
        expected[FILES[scope]] = before
    update(changes, expected)
    print(f"Approved in {FILES[state['scope']]}." if approve else "Suggestion discarded.")


def undo_last():
    check_empty()
    state, previous = state_file(UNDO)
    scope = state["scope"]
    data = note(scope)
    size = state.get("length")
    if (not isinstance(size, int) or not 0 < size < len(data)
            or digest(data) != state.get("approved") or digest(data[:size]) != state.get("original")):
        raise ValueError(f"{FILES[scope]} changed since approval. Edit it by hand to keep later changes.")
    update({FILES[scope]: data[:size], UNDO: None}, {FILES[scope]: data, UNDO: previous})
    print(f"Removed the last CLI addition from {FILES[scope]}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    for action, help_text in (("init", "Start blank."), ("new", "Carry only approved preferences.")):
        commands.add_parser(action, help=help_text).add_argument("destination", type=Path)
    display = commands.add_parser("show", help="Print approved preferences to review before pasting.")
    display.add_argument("--project", action="store_true", help="Also include this project's notes.")
    proposal = commands.add_parser("propose", help="Stage one line for your review.")
    proposal.add_argument("scope", choices=tuple(FILES))
    proposal.add_argument("text", nargs="?", help="Omit this to type the note at a prompt.")
    commands.add_parser("approve", help="Add the reviewed suggestion.")
    commands.add_parser("discard", help="Drop the pending suggestion.")
    commands.add_parser("undo", help="Remove the most recent CLI addition.")
    args = parser.parse_args()
    try:
        if args.action in ("init", "new"):
            create(args.destination, args.action == "new")
        elif args.action == "show":
            show(args.project)
        elif kit_root():
            raise ValueError("Run init first, then work from the new folder outside the kit.")
        else:
            if args.action == "propose" and args.text is None:
                args.text = input("What should the note say? ")
            lock = ROOT / ".context-writing"
            try:
                lock.touch(mode=0o600, exist_ok=False)
            except FileExistsError:
                raise ValueError("Another command may be writing. Check .context-writing.") from None
            try:
                if args.action == "propose":
                    propose(args.scope, args.text)
                elif args.action == "undo":
                    undo_last()
                else:
                    decide(args.action == "approve")
            finally:
                lock.unlink()
    except (OSError, RuntimeError, ValueError, EOFError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()

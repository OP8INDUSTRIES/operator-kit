"""Create a fresh, local OP8 project for Codex or Claude Code."""

import argparse
import os
from pathlib import Path
import shutil


KIT = Path(__file__).parent.parent.resolve()
CLIENTS = {
    "codex": (".agents", "Codex", "$op8-change"),
    "claude": (".claude", "Claude Code", "/op8-change"),
}
SKILLS = ("today", "decide", "orders", "draft", "check", "change", "rule", "handoff")
SHARED = (
    "tools/recheck.py", "tools/reconcile.py",
    "docs/recheck.md", "docs/reconcile.md",
    "examples/print-shop/before.json", "examples/print-shop/after.json",
    "examples/orders/ordered.csv", "examples/orders/packed.csv",
)


def project_files(client):
    """Read the complete allowlist before creating anything."""
    copies = {Path(p): Path(p) for p in SHARED}
    for name in ("OP8-RULES.md", "START.md"):
        copies[Path("templates") / name] = Path(name)
    for name in SKILLS:
        for file in ("SKILL.md", "agents/openai.yaml"):
            skill = Path("skills") / f"op8-{name}" / file
            copies[skill] = CLIENTS[client][0] / skill

    files = {}
    for source, output in copies.items():
        path = KIT
        for part in source.parts:
            path = path / part
            if path.is_symlink():
                raise ValueError(f"Refusing a source symlink at {path}.")
        if not path.is_file():
            raise ValueError(f"Expected a regular file at {source}. Check your kit.")
        files[output] = path.read_bytes()

    ignore = ["# Leave OP8-RULES.md, START.md and local work untracked.", "*", "!*/", "!/.gitignore"]
    ignore.extend(f"!/{p.as_posix()}" for p in files if len(p.parts) > 1)
    files[Path(".gitignore")] = ("\n".join(ignore) + "\n").encode()
    return files


def install(client, destination):
    destination = destination.expanduser()
    parent = destination.parent.resolve(strict=True)
    target = parent / destination.name
    if not parent.is_dir() or not destination.name or target.exists() or target.is_symlink():
        raise ValueError("Choose a new folder in an existing directory.")
    if any(p.samefile(KIT) for p in (parent, *parent.parents)):
        raise ValueError("Choose a folder outside the Operator Kit.")
    home = Path.home().resolve()
    configs = [home / name for name in (".agents", ".claude", ".codex")]
    for key in ("CODEX_HOME", "CLAUDE_CONFIG_DIR"):
        if os.environ.get(key):
            configs.append(Path(os.environ[key]).expanduser())
    if target == home or any(target.is_relative_to(p.resolve()) for p in configs):
        raise ValueError("Choose a local project folder outside global configuration directories.")

    files = project_files(client)
    target.mkdir(mode=0o700)
    try:
        for relative, data in files.items():
            path = target / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open("xb") as stream:
                stream.write(data)
    except BaseException:
        shutil.rmtree(target)
        raise
    return target


def main():
    parser = argparse.ArgumentParser(
        description="Create a local OP8 project. Never installs globally or merges existing folders."
    )
    parser.add_argument("client", choices=CLIENTS)
    parser.add_argument("destination", type=Path, help="A new folder outside the kit in an existing directory.")
    args = parser.parse_args()
    try:
        target = install(args.client, args.destination)
    except (OSError, RuntimeError, ValueError) as error:
        parser.error(str(error))
    _, app, skill = CLIENTS[args.client]
    print(f"Created your local project at {target}.")
    print(f"Read START.md. Open a new {app} session in that folder and select {skill} to verify setup.")


if __name__ == "__main__":
    main()

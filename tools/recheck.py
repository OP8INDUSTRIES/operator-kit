#!/usr/bin/env python3
"""Trace changed facts and drafts through two local snapshots."""

import argparse
import json
import re
import sys
from graphlib import CycleError, TopologicalSorter
from pathlib import Path


FIELDS = {"facts": ("value", "source"), "work": ("text", "owner", "depends")}
SLUG = re.compile(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"Duplicate key {key!r}")
        result[key] = value
    return result


def parse(raw):
    """Validate one snapshot and place every dependency before its users."""
    data = json.loads(raw, object_pairs_hook=unique_object)
    if not isinstance(data, dict) or set(data) != set(FIELDS):
        raise ValueError("Expected an object containing exactly 'facts' and 'work'")

    records = {}
    for section, fields in FIELDS.items():
        if not isinstance(data[section], dict):
            raise ValueError(f"Expected an object for {section}")
        for key, record in data[section].items():
            if not SLUG.fullmatch(key):
                raise ValueError(f"Invalid ID {key!r}")
            if key in records:
                raise ValueError(f"Duplicate ID {key!r} across facts and work")
            if not isinstance(record, dict) or set(record) != set(fields):
                raise ValueError(f"Expected only {', '.join(fields)} for {key}")
            for name in fields:
                value = record[name]
                if name == "depends":
                    if not isinstance(value, list) or not all(isinstance(d, str) for d in value):
                        raise ValueError(f"{key}.depends must be an array of IDs")
                    if len(value) != len(set(value)):
                        raise ValueError(f"Duplicate dependency in {key}.depends")
                    value.sort()
                elif not isinstance(value, str) or not value.strip():
                    raise ValueError(f"{key}.{name} must be a nonblank string")
                else:
                    value.encode("utf-8")  # Reject lone surrogate escapes in JSON.
            records[key] = record

    graph = {k: records[k].get("depends", []) for k in sorted(records)}
    for key, dependencies in graph.items():
        for dep in dependencies:
            if dep not in records:
                raise ValueError(f"{key} refers to missing ID {dep!r}")
    try:
        return {k: records[k] for k in TopologicalSorter(graph).static_order()}
    except CycleError as exc:
        raise ValueError("Dependency cycle  " + " -> ".join(exc.args[1])) from exc


def read_snapshot(path):
    try:
        return parse(path.read_text(encoding="utf-8"))
    except (ValueError, RecursionError) as exc:
        raise ValueError(f"{path}  {exc}") from exc


def trace(records, changed):
    """Keep every route, including multiple routes from the same fact."""
    paths = {}
    steps = 0
    for key, record in records.items():
        routes = {(key,)} if key in changed else set()
        steps += len(routes)
        dependencies = record.get("depends", [])
        steps += sum(len(p) + 1 for dep in dependencies for p in paths[dep])
        if steps > 100_000:
            raise ValueError("Too many dependency paths. Split this snapshot into smaller jobs.")
        routes.update(p + (key,) for dep in dependencies for p in paths[dep])
        paths[key] = routes
    return paths


def compare(before, after):
    changes = []
    for key in sorted(before.keys() | after.keys()):
        old, new = before.get(key), after.get(key)
        if old == new:
            continue
        if old and new and ("depends" in old) != ("depends" in new):
            raise ValueError(f"{key} switches between fact and work. Give it a new ID.")
        kind = "work" if "depends" in (old or new) else "fact"
        status = "added" if old is None else "removed" if new is None else "changed"
        changes.append(dict(id=key, kind=kind, status=status, before=old, after=new))

    changed = {c["id"] for c in changes}
    # Trace separately so a route cannot combine old and new dependencies.
    previous = trace(before, changed)
    current = trace(after, changed)
    review, unaffected, unchanged_facts = [], [], []
    for key, record in after.items():
        if "depends" not in record:
            if key not in changed:
                unchanged_facts.append(key)
            continue
        lost = previous.get(key, set()) - current[key]
        if current[key] or lost:
            review.append(dict(id=key, owner=record["owner"], text=record["text"],
                               paths=sorted(current[key]), previous_paths=sorted(lost)))
        else:
            unaffected.append(key)
    return dict(changes=changes, review=review, unaffected=sorted(unaffected),
                unchanged_facts=sorted(unchanged_facts))


def single_line(text):
    return text if text.isprintable() else repr(text)


def show(report):
    count = len(report["review"])
    verb = "needs" if count == 1 else "need"
    print(f"{count} {verb} review, {len(report['unaffected'])} unaffected")
    if report["changes"]:
        print("\nChanges since the baseline")
        for change in report["changes"]:
            print(f"  {change['id']}  ({change['kind']} {change['status']})")
            old, new = change["before"], change["after"]
            for field in (old or new):
                values = [r[field] for r in (old, new) if r]
                if len(values) == 2 and values[0] == values[1]:
                    if change["kind"] == "work":
                        continue
                    values = values[:1]
                detail = " -> ".join(json.dumps(v, ensure_ascii=False) for v in values)
                print(f"    {field:<8} {detail}")
    else:
        print("No changes since the baseline.")
    if count:
        print("\nReview in this order")
        for item in report["review"]:
            print(f"  {item['id']}  ({single_line(item['owner'])})")
            print(f"    {single_line(item['text'])}")
            for path in item["paths"]:
                print("    " + (" -> ".join(path) if len(path) > 1 else "Direct change"))
            for path in item["previous_paths"]:
                print("    Previous path  " + " -> ".join(path))
    print("\nUnaffected work  " + (", ".join(report["unaffected"]) or "none"))
    print("Unchanged facts  " + (", ".join(report["unchanged_facts"]) or "none"))


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, usage="%(prog)s (demo | BEFORE.json AFTER.json) [--json]"
    )
    parser.add_argument("before", help="Baseline file or the word 'demo'")
    parser.add_argument("after", nargs="?", help="Current file")
    parser.add_argument("--json", action="store_true", help="Print the report as JSON")
    args = parser.parse_args()
    demo = args.before == "demo" and args.after is None
    if demo:
        folder = Path(__file__).resolve().parents[1] / "examples" / "print-shop"
        before, after = folder / "before.json", folder / "after.json"
    elif args.after is None:
        parser.error("Supply both snapshot files or use 'demo'")
    else:
        before, after = Path(args.before), Path(args.after)
    try:
        report = compare(read_snapshot(before), read_snapshot(after))
        if demo and ({r["id"] for r in report["review"]} != {"pickup", "courier", "email"}
                     or report["unaffected"] != ["proof"]):
            raise ValueError("Unexpected demo result. Check the print shop example files.")
    except (OSError, ValueError) as exc:
        print(f"Cannot compare  {exc}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        show(report)
    return int(bool(report["changes"]) and not demo)


if __name__ == "__main__":
    sys.exit(main())

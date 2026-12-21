"""Compare two local CSV exports by a shared ID. Python 3.9+, standard library."""

import argparse
import csv
import json
from collections import Counter
from pathlib import Path


def read_export(path, key, fields):
    """Keep every record for an ID, including its starting physical line."""
    rows = {}
    line = 1
    try:
        with path.open(encoding="utf-8-sig", newline="") as source:
            reader = csv.reader(source, strict=True)
            headers = next(reader, None)
            if not headers or any(not name.strip() for name in headers):
                raise ValueError("Please supply a header row with a name for every column.")
            duplicates = [name for name, n in Counter(headers).items() if n > 1]
            if duplicates:
                raise ValueError(f"Repeated column names {duplicates!r}. Give each a unique name.")
            missing = [name for name in [key, *fields] if name not in headers]
            if missing:
                raise ValueError(f"Missing columns {missing!r}. Check spelling and case.")

            while True:
                line = reader.line_num + 1
                record = next(reader, None)
                if record is None:
                    break
                if len(record) != len(headers):
                    raise ValueError(f"Expected {len(headers)} cells and found {len(record)}.")
                row = dict(zip(headers, record))
                values = {name: row[name] for name in fields}
                rows.setdefault(row[key], []).append((line, values))
    except UnicodeDecodeError as exc:
        raise ValueError(f"{path} needs UTF-8. Choose CSV UTF-8 when exporting.") from exc
    except (csv.Error, ValueError) as exc:
        raise ValueError(f"{path} line {line} — {exc}") from exc
    except OSError as exc:
        raise ValueError(f"Cannot read {path} — {exc.strerror}") from exc
    return rows


def reconcile(first, second, key, fields):
    a = read_export(first, key, fields)
    b = read_export(second, key, fields)
    issues = []
    matched = 0

    # A dictionary union preserves file order and visits each distinct ID once.
    for identifier in a | b:
        left = a.get(identifier, [])
        right = b.get(identifier, [])
        lines = {"first": [r[0] for r in left], "second": [r[0] for r in right]}
        blank_key = not identifier.strip()
        has_blanks = False
        for side, records in (("first", left), ("second", right)):
            for line, values in records:
                blanks = [name for name, value in values.items() if not value.strip()]
                if blank_key or blanks:
                    has_blanks = True
                    issues.append({
                        "kind": "blank_key" if blank_key else "blank_value",
                        "id": identifier,
                        "first": [line] if side == "first" else [],
                        "second": [line] if side == "second" else [],
                        "fields": ([key] if blank_key else []) + blanks,
                    })
        if blank_key:
            continue
        if not left or not right:
            issues.append({"kind": "missing" if left else "extra", "id": identifier, **lines})
        if len(left) > 1 or len(right) > 1:
            issues.append({"kind": "ambiguous", "id": identifier, **lines})
        if len(left) != 1 or len(right) != 1:
            continue

        before, after = left[0][1], right[0][1]
        changes = {
            name: [before[name], after[name]]
            for name in fields if before[name] != after[name]
        }
        if changes:
            issues.append({"kind": "changed", "id": identifier, **lines, "changes": changes})
        elif not has_blanks:
            matched += 1

    return {
        "key": key,
        "compare": fields,
        "first": {"file": first.name, "rows": sum(map(len, a.values()))},
        "second": {"file": second.name, "rows": sum(map(len, b.values()))},
        "matched": matched,
        "issues": issues,
    }


def show(report):
    for side, label in (("first", "A"), ("second", "B")):
        source = report[side]
        print(f"{label}  {source['file']}  ({source['rows']} rows)")
    issues = report["issues"]
    print(f"Clean matches {report['matched']}  |  Findings {len(issues)}")
    for item in issues:
        location = "  ".join(
            label + ",".join(map(str, item[side]))
            for side, label in (("first", "A"), ("second", "B")) if item.get(side)
        )
        detail = list(item.get("fields", []))
        for name, (old, new) in item.get("changes", {}).items():
            detail.append(f"{name} {json.dumps(old)} -> {json.dumps(new)}")
        kind = item["kind"].replace("_", " ")
        print(f"{kind:11}  {json.dumps(item['id'])}  {location}  {', '.join(detail)}".rstrip())


def main(argv=None):
    parser = argparse.ArgumentParser(
        description=__doc__,
        usage="%(prog)s (demo | FIRST.csv SECOND.csv --key KEY --compare FIELDS) [--json]",
        allow_abbrev=False,
    )
    parser.add_argument("first", help="reference CSV or the word demo")
    parser.add_argument("second", nargs="?", help="CSV to check against the reference")
    parser.add_argument("--key", help="shared ID column")
    parser.add_argument("--compare", help="comma-separated column names, e.g. qty,status")
    parser.add_argument("--json", action="store_true", help="print the report as JSON")
    args = parser.parse_args(argv)
    demo = args.first == "demo" and args.second is None
    if demo:
        if args.key is not None or args.compare is not None:
            parser.error("The demo uses order_id and compares qty,status.")
        folder = Path(__file__).resolve().parents[1] / "examples" / "orders"
        first, second = folder / "ordered.csv", folder / "packed.csv"
        key, fields = "order_id", ["qty", "status"]
    else:
        if args.second is None or not (args.key or "").strip() or not args.compare:
            parser.error("Supply two CSV files, --key order_id and --compare qty,status.")
        first, second = Path(args.first), Path(args.second)
        key, fields = args.key, args.compare.split(",")
        if any(not field.strip() for field in fields) or len(set(fields)) != len(fields):
            parser.error("Give each column a name and list it only once in --compare.")
        if key in fields:
            parser.error("Remove the ID column from --compare.")
    try:
        report = reconcile(first, second, key, fields)
    except ValueError as exc:
        parser.error(str(exc))
    if args.json:
        print(json.dumps(report))
    else:
        show(report)
    return 1 if report["issues"] and not demo else 0


if __name__ == "__main__":
    raise SystemExit(main())

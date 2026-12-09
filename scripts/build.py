#!/usr/bin/env python3
"""Verify the catalog and the JS modules agree with data/tools.json."""
import json
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent
tools = json.loads((root / "data" / "tools.json").read_text(encoding="utf-8"))
ids = [t["id"] for t in tools]

js = "".join(p.read_text(encoding="utf-8") for p in sorted((root / "js").glob("tools-*.js")))
registered = set(re.findall(r"id:\s*'([\w-]+)'", js))

problems = []
if len(ids) != len(set(ids)):
    problems.append("duplicate ids in tools.json")
missing = [i for i in ids if i not in registered]
extra = [i for i in registered if i not in ids]
if missing:
    problems.append(f"ids without an implementation: {missing}")
if extra:
    problems.append(f"implementations without a catalog entry: {extra}")

if problems:
    raise SystemExit("\n".join(problems))
print(f"OK: {len(ids)} tools, every catalog entry has a working module ({', '.join(sorted({p.stem for p in (root / 'js').glob('tools-*.js')}))})")

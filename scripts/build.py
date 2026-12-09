#!/usr/bin/env python3
"""Regenerate the tool data embedded in index.html from data/tools.json."""
import json
import pathlib
import re

root = pathlib.Path(__file__).resolve().parent.parent
tools = json.loads((root / "data" / "tools.json").read_text(encoding="utf-8"))
page = (root / "index.html").read_text(encoding="utf-8")

payload = json.dumps(tools, indent=2, ensure_ascii=False)
pattern = re.compile(
    r'(<script id="tool-data" type="application/json">\n)(.*?)(\n</script>)',
    re.S,
)
new_page, n = pattern.subn(lambda m: m.group(1) + payload + m.group(3), page, count=1)
if n != 1:
    raise SystemExit("tool-data block not found in index.html")

(root / "index.html").write_text(new_page, encoding="utf-8")
print(f"embedded {len(tools)} tools into index.html")

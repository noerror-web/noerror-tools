#!/usr/bin/env python3
"""Verify the catalog, the JS modules and the syntax of every module."""
import pathlib
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parent.parent

subprocess.run(["node", "scripts/sync-catalog.mjs"], cwd=root, check=True)
subprocess.run(["node", "scripts/check-search.mjs"], cwd=root, check=True)

modules = sorted((root / "js").glob("*.js"))
for module in modules:
    subprocess.run(["node", "--check", str(module.relative_to(root))], cwd=root, check=True)

sys.stdout.write(f"OK: {len(modules)} JS modules pass syntax check\n")

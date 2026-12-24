"""Runs the real game scripts outside Roblox with a small fake Roblox API.
Usage: python3 tests/run.py [path to luau]     (https://github.com/luau-lang/luau/releases)"""
import os, subprocess, sys, tempfile
from bundle import ROOT, scripts
LUAU = sys.argv[1] if len(sys.argv) > 1 else "luau"
MUTATE = os.environ.get("MUTATE")  # "old=>new": break the code on purpose
code = scripts(MUTATE.split("=>") if MUTATE else None)
read = lambda n: open(os.path.join(ROOT, "tests", n)).read()

failed = False
for test, start in (("movement.luau", ""), ("combat.luau", ""), ("game.luau", ""), ("game.luau", "ART = true")):
    text = read("mock.luau") + "\n" + code + "\n" + start + "\n" + read(test)
    with tempfile.NamedTemporaryFile("w", suffix=".luau", delete=False) as f: f.write(text)
    out = subprocess.run([LUAU, f.name], capture_output=True, text=True)
    lines = [l for l in (out.stdout + out.stderr).splitlines() if not (MUTATE and l.startswith("PASS"))]
    print(f"== {test} {start}"); print("\n".join(lines[:60]))
    failed |= "FAIL" in out.stdout or out.returncode != 0 or "DONE" not in out.stdout
sys.exit(1 if failed else 0)

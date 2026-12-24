"""Runs the real game scripts outside Roblox with a small fake Roblox API.
Usage: python3 tests/run.py [path to luau]     (https://github.com/luau-lang/luau/releases)"""
import os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LUAU = sys.argv[1] if len(sys.argv) > 1 else "luau"
MUTATE = os.environ.get("MUTATE")  # "old=>new": break the code on purpose

tree, used = [], False
def add(folder, var):
    global used
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name)
        if os.path.isdir(path):
            tree.append(f'do local parent = {var}; local node = Instance.new("Folder"); node.Name = "{name}"; node.Parent = parent')
            add(path, "node"); tree.append("end")
        else:
            source = re.sub(r"^export type", "type", open(path).read().replace("--!strict", ""), flags=re.M)
            if MUTATE:
                old, new = MUTATE.split("=>")
                used = used or old in source
                source = source.replace(old, new)
            base = name.split(".")[0]
            kind = "Script" if ".server." in name else "LocalScript" if ".client." in name else "ModuleScript"
            tree.append(f'do local m = Instance.new("{kind}"); m.Name = "{base}"; SOURCES[m] = function(script, ...)\n{source}\nend; m.Parent = {var} end')

def bundle(test):
    tree.clear()
    for folder, var in (("shared", "SHARED"), ("server", "SERVER"), ("client", "CLIENT")):
        add(os.path.join(ROOT, "src", folder), var)
    read = lambda n: open(os.path.join(ROOT, "tests", n)).read()
    return read("mock.luau") + "\n" + "\n".join(tree) + "\n" + read(test)

failed = False
for test in ("movement.luau", "combat.luau", "game.luau"):
    text = bundle(test)
    if MUTATE and not used: sys.exit("mutation text not found")
    with tempfile.NamedTemporaryFile("w", suffix=".luau", delete=False) as f: f.write(text)
    out = subprocess.run([LUAU, f.name], capture_output=True, text=True)
    lines = [l for l in (out.stdout + out.stderr).splitlines() if not (MUTATE and l.startswith("PASS"))]
    print(f"== {test}"); print("\n".join(lines[:60]))
    failed |= "FAIL" in out.stdout or out.returncode != 0 or "DONE" not in out.stdout
sys.exit(1 if failed else 0)

"""Joins every script in src/ into one Luau file, with the same folder tree as Roblox."""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def scripts(replace=None):
    out, found = [], replace is None
    def add(folder, var):
        nonlocal found
        for name in sorted(os.listdir(folder)):
            path = os.path.join(folder, name)
            if os.path.isdir(path):
                out.append(f'do local parent = {var}; local node = Instance.new("Folder"); node.Name = "{name}"; node.Parent = parent')
                add(path, "node"); out.append("end")
                continue
            source = re.sub(r"^export type", "type", open(path).read().replace("--!strict", ""), flags=re.M)
            if replace and replace[0] in source:
                found, source = True, source.replace(*replace)
            kind = "Script" if ".server." in name else "LocalScript" if ".client." in name else "ModuleScript"
            out.append(f'do local m = Instance.new("{kind}"); m.Name = "{name.split(".")[0]}"; SOURCES[m] = function(script, ...)\n{source}\nend; m.Parent = {var} end')
    for folder, var in (("shared", "SHARED"), ("server", "SERVER"), ("client", "CLIENT")):
        add(os.path.join(ROOT, "src", folder), var)
    if not found: raise SystemExit("text to replace was not found")
    return "\n".join(out)

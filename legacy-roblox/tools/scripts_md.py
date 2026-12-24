"""Writes Astraria-Scripts.md: every script with its place in Roblox Studio."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLACES = {"shared": "ReplicatedStorage > Astraria", "server": "ServerScriptService > Astraria",
          "client": "StarterPlayer > StarterPlayerScripts > Astraria"}
out = """# Astraria: semua skrip (sampai Phase 2)

Kalau kau buka `Astraria.rbxlx`, semua skrip ni dah siap dipasang. Guna fail ni kalau nak pasang sendiri dalam place lain.

## Setup manual

1. Dalam **Explorer**, buat folder ikut "Lokasi" setiap skrip (klik **+** > Folder). Nama mesti sama tepat, termasuk huruf besar.
2. Buat skrip ikut "Jenis", tukar nama, padam isi asal, kemudian paste kod.
3. Klik **Players**, kemudian dalam **Properties** matikan **CharacterAutoLoads**.
4. Klik **StarterPlayer**, kemudian matikan **EnableMouseLockOption**.
5. Klik **StarterGui**, kemudian set **ScreenOrientation** kepada **LandscapeSensor**.

Folder `Remotes` dibuat sendiri oleh server masa game jalan. Jangan buat manual.

"""
count = 0
for side, place in PLACES.items():
    for folder, dirs, files in sorted(os.walk(os.path.join(ROOT, "src", side))):
        rel = os.path.relpath(folder, os.path.join(ROOT, "src", side))
        where = place if rel == "." else place + " > " + rel.replace(os.sep, " > ")
        for name in sorted(files):
            kind = "Script" if ".server." in name else "LocalScript" if ".client." in name else "ModuleScript"
            count += 1
            code = open(os.path.join(folder, name)).read().rstrip()
            out += f"## {count}. {name.split('.')[0]}\n\n- Lokasi: **{where}**\n- Jenis: **{kind}**\n\n```lua\n{code}\n```\n\n"
open(os.path.join(ROOT, "Astraria-Scripts.md"), "w").write(out)
print(count, "scripts")

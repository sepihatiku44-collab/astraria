"""Builds a playable browser page from the real scripts: python3 preview/build.py out.html"""
import base64, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tests"))
import bundle
read = lambda *p: open(os.path.join(ROOT, *p)).read()
game = read("tests", "mock.luau") + "\n" + read("preview", "runtime.luau") + "\n" + bundle.scripts() + \
    "\nreturn { Frame = Frame, Resize = Resize, Key = Key, Mouse = Mouse, Touch = Touch, Blur = Blur, Start = Start }\n"
art = {n: "data:image/png;base64," + base64.b64encode(open(os.path.join(ROOT, "art", n + ".png"), "rb").read()).decode() for n in ("Characters", "Scenery")}
assert "</script" not in game
open(sys.argv[1], "w").write(read("preview", "page.html").replace("/*ART*/", json.dumps(art)).replace("/*GAME*/", game))

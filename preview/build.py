"""Builds a playable browser page from the real scripts: python3 preview/build.py out.html"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tests"))
import bundle
read = lambda *p: open(os.path.join(ROOT, *p)).read()
game = read("tests", "mock.luau") + "\n" + read("preview", "runtime.luau") + "\n" + bundle.scripts() + \
    "\nreturn { Frame = Frame, Resize = Resize, Key = Key, Mouse = Mouse, Touch = Touch, Blur = Blur, Start = Start }\n"
assert "</script" not in game
open(sys.argv[1], "w").write(read("preview", "page.html").replace("/*GAME*/", game))

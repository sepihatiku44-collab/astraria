"""Draws all art and packs it into two images plus ArtConfig.luau.
Usage: python3 art/build.py <folder of claude-pxl>      https://github.com/crsolver/claude-pxl"""
import os, subprocess, sys, tempfile
from PIL import Image
ART = os.path.dirname(os.path.abspath(__file__))
OUT = tempfile.mkdtemp()
for name in ("characters", "scenery"):
    r = subprocess.run(["node", os.path.join(sys.argv[1], "bin/pxl.js"), "build", f"{ART}/{name}.px.js", "--out", OUT, "--no-preview"], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stdout + r.stderr)
load = lambda n: Image.open(f"{OUT}/sprites/{n}.png").convert("RGBA")
PAD = 2  # empty pixels between pictures

# sprite -> prefix, clips: (name, seconds of each frame, loops)
SPRITES = {
    "Toma": ("toma_", [("Idle", [.22] * 4, True), ("Run", [.08] * 6, True), ("Jump", [.1], False), ("Fall", [.1], False), ("Dash", [.1], False),
        ("AttackA", [.05, .07, .2], False), ("AttackB", [.05, .07, .2], False), ("Cast", [.12, .1, .3], False), ("Hurt", [.25], False), ("Dead", [1], False)]),
    "InkImp": ("imp_", [("Walk", [.13] * 4, True), ("Windup", [.2, .4], False), ("Strike", [.12], False), ("Recover", [.3, .5], False), ("Hurt", [.25], False), ("Dead", [.08, .1, .12, .3], False)]),
    "Slash": ("slash_", [("Play", [.05, .07, .07, .07], False)]),
    "Burst": ("burst_", [("Play", [.05, .05, .06, .06], False)]),
    "Thousand": ("thousand_", [("Play", [.2, .2, .2, .2, .2, .2], False)]),
    "Lantern": ("lantern_", [("Play", [.08, .08], True)]),
}
IMAGES = {"Castle": "castle", "Waterfall": "waterfall", "Tree": "tree", "LanternPost": "lantern_post", "Mountain": "mountain",
          "Ground": "ground", "Stone": "stone", "Platform": "platform", "Moon": "moon"}

class Atlas:
    def __init__(self, width): self.width, self.items, self.x, self.y, self.row = width, [], PAD, PAD, 0
    def add(self, image):
        if self.x + image.width + PAD > self.width: self.x, self.y, self.row = PAD, self.y + self.row + PAD, 0
        spot = (self.x, self.y); self.items.append((image, spot))
        self.x += image.width + PAD; self.row = max(self.row, image.height)
        return spot
    def save(self, name):
        height = self.y + self.row + PAD
        assert self.width <= 1024 and height <= 1024, f"{name} is too big for Roblox"
        sheet = Image.new("RGBA", (self.width, height))
        for image, spot in self.items: sheet.paste(image, spot)
        sheet.save(f"{ART}/{name}.png"); print(name, sheet.size)

lua = ["--!strict", "-- ArtConfig: where every picture is inside the two sprite sheets.",
       "-- Made by art/build.py. Do not edit by hand.", "",
       "export type Image = { Sheet: string, X: number, Y: number, W: number, H: number }",
       "export type Clip = { Loop: boolean, Times: { number }, Frames: { { number } } }",
       "export type Sprite = { Sheet: string, W: number, H: number, Clips: { [string]: Clip } }", "",
       "local ArtConfig = {", "\tScale = 2, -- one art pixel = 2 game units", "", "\tSprites = {"]
chars = Atlas(1000)
for key, (prefix, clips) in SPRITES.items():
    size, body = None, []
    for clip, times, loop in clips:
        spots = []
        for i in range(len(times)):
            image = load(f"{prefix}{clip}_{i}" if clip != "Play" else f"{prefix}{i}")
            assert size in (None, image.size); size = image.size
            x, y = chars.add(image); spots.append(f"{{ {x}, {y} }}")
        body.append(f"\t\t\t\t{clip} = {{ Loop = {str(loop).lower()}, Times = {{ {', '.join(map(str, times))} }}, Frames = {{ {', '.join(spots)} }} }},")
    lua += [f"\t\t{key} = {{", f'\t\t\tSheet = "Characters", W = {size[0]}, H = {size[1]},', "\t\t\tClips = {"] + body + ["\t\t\t},", "\t\t},"]
lua += ["\t} :: { [string]: Sprite },", "", "\tImages = {"]
scene = Atlas(512)
for key, name in sorted(IMAGES.items(), key=lambda kv: -load(kv[1]).height):
    image = load(name); x, y = scene.add(image)
    lua.append(f'\t\t{key} = {{ Sheet = "Scenery", X = {x}, Y = {y}, W = {image.width}, H = {image.height} }},')
lua += ["\t} :: { [string]: Image },", "}", "", "return ArtConfig", ""]
chars.save("Characters"); scene.save("Scenery")
open(os.path.join(ART, "../src/shared/Config/ArtConfig.luau"), "w").write("\n".join(lua))

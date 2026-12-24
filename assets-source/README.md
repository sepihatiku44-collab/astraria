# Art sources

All art here is original to Astraria and drawn as code with
[claude-pxl](https://github.com/crsolver/claude-pxl) (MIT). The tool is only needed to change art,
not to run or build the game.

```bash
git clone https://github.com/crsolver/claude-pxl ../claude-pxl
npm run art -- ../claude-pxl
```

This writes the atlas (`.png` + `.json`) to `apps/web/src/assets/`. Then update
`packages/content/src/assets/` if a picture was added, renamed or resized. A unit test fails when the
atlas and the manifest do not match.

| Source                 | Atlas            | Used for                                      |
| ---------------------- | ---------------- | --------------------------------------------- |
| `sunleaf-meadow.px.js` | `sunleaf-meadow` | Scenery and ground tiles of the first map     |
| `actors.px.js`         | `actors`         | Vanguard, Mossling, combat effects, HUD icons |
| `heroes.px.js`         | `heroes`         | The other four heroes, for the title screen   |

Never add pictures from other games. Every manifest records its author and license.

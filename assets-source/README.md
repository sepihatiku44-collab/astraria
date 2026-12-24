# Art and sound sources

Every picture and sound here is original to Astraria and made by code. The tools are only needed to
change something, not to run or build the game. No paid generator was used.

| Folder or file                         | Makes                                              | Command            |
| -------------------------------------- | -------------------------------------------------- | ------------------ |
| `heroes/`                              | The five heroes, every frame                       | `npm run heroes`   |
| `story/`                               | Mira, crates, waystone, captain, items, menu icons | `npm run story`    |
| `vfx/`                                 | Lightning, fire, ice, petals, wind, light, circles | `npm run vfx`      |
| `audio/`                               | Music, ambience, sounds                            | `npm run audio`    |
| `sunleaf-meadow.px.js`, `actors.px.js` | Scenery and tiles, Mossling, small combat effects  | `npm run art -- …` |
| `render/`                              | The drawing tools that `heroes/` and `vfx/` use    |                    |

`npm run icons` cuts the portraits, skill icons and ultimate banners out of the heroes and effects.

## Heroes

A hero is a skeleton with joints (`render/skeleton.mjs`). Poses are in `heroes/clips.mjs`, and cloth, hair
and capes swing by themselves. `render/paint.mjs` paints round, lit shapes with six steps of colour
for each material, then draws the outline, all directly in small pixels. So a new move needs only new
poses, and light and colours stay the same everywhere.

- How big the head, body and weapons are: `heroes/proportions.mjs`. Faces: `heroes/head.mjs`.
- `npm run heroes -- mage` builds only one hero.
- Pictures of a hero are 200 × 170 with the feet at (90, 140). Transparent edges are cut off in the atlas.

## Effects

`render/energy.mjs` adds up light, then turns it into the few colours of an element: `storm`, `gold`,
`arcane`, `fire`, `frost`, `petal`, `wind`, `bloom`. `vfx/effects.mjs` and `vfx/things.mjs` draw animations with
it, and `vfx/index.mjs` says which class gets which. `npm run vfx -- mage` builds one class.

## Sound

`npm run audio` needs `ffmpeg` with MP3 support. `npm run audio -- cleave bolt` builds only these.

## Scenery

Drawn with [claude-pxl](https://github.com/crsolver/claude-pxl) (MIT):

```bash
git clone https://github.com/crsolver/claude-pxl ../claude-pxl
npm run art -- ../claude-pxl
```

This also writes the tileset for the Tiled editor. Then update `packages/content/src/assets/` if a picture
was added, renamed or resized.

Never add pictures or sounds from other games. Every manifest records its author and license.

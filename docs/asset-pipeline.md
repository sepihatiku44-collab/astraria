# Asset pipeline

Every picture and sound is original to this project and made by code in `assets-source/`. No paid
generator and nothing from other games was used. All of it is marked `placeholder` in its manifest until
the project owner calls it final.

| Folder                    | Makes                                                             | Command                  |
| ------------------------- | ----------------------------------------------------------------- | ------------------------ |
| `assets-source/hero`      | The figure, its gear, and Pella                                   | `npm run art:characters` |
| `assets-source/creatures` | Monsters, and helpers                                             | `npm run art:characters` |
| `assets-source/world`     | The ground of each map, water, props                              | `npm run art:world`      |
| `assets-source/vfx`       | Light, sparks, waves                                              | `npm run art:vfx`        |
| `assets-source/ui`        | Numbers and signs. Icons and portraits are cut from the other art | `npm run art:ui`         |
| `assets-source/audio`     | Music and sounds. Needs `ffmpeg` with MP3                         | `npm run audio`          |
| `assets-source/render`    | The painter that all of them use                                  |                          |

The scripts write three things for each atlas: the picture and the places of its frames in
`apps/web/src/assets/atlases`, and a manifest with author, source and stage in
`packages/content/src/assets/atlases`. The finished files are in git, so nobody has to run this to play.

## Style

- About three heads tall, with small dark eyes, layered clothes and a dark plum line around everything.
- Light comes from the upper left. Each material has 5 to 7 tones, from cold shadow to warm light.
- Other games may only be looked at for proportions and mood. Their characters, clothes, symbols and names
  are never copied (the first lines of GAME_DESIGN.md).

## How the figure works

`rig.mjs` has a small skeleton. A place on it is `[x, y, z]`: to its right, up, and forwards. Turning these
places gives the eight directions, so one description of a coat is enough. It only paints flat pictures;
there is no 3D in the game.

Every frame of every layer is 128 × 116 pixels with the feet at (64, 92). Empty edges are cut off in the
atlas, and frames that are the same share their place.

`drawLayer(base, item, direction, pose)` paints the bare figure and the item together, then keeps only the
pixels of the item. What the body hides is missing from the picture, and what is behind the body goes into
the `back` layer. The shadow of the item on the body is kept as half-transparent pixels.

## Adding gear

1. Draw it: a function in `assets-source/hero/gear/` that adds parts to the rig, like the others there.
   Give it an id in the `gear` table of `assets-source/hero/layers.mjs`. Hats also go into `ON_THE_HEAD`.
2. Describe it in `packages/content/src/gear/items.ts` with the same id and its slot.
   Say in `LEANS` there what it is good at, and give it a `level` if it is not for beginners.
3. `npm run art:characters -- <id>` and `npm run art:ui` (for the icon).
4. `npm test`. It fails if a frame, the icon or the description is missing.

No code of the game changes for new gear.

## Adding a map

1. Describe it in `packages/content/src/maps/<id>.json`: rows of ground letters, props, monsters, portals.
2. Add it to `maps` in `packages/content/src/index.ts`, and its ground to `pictures.ts` of the game.
3. `npm run art:world`, then `npm test`. The tests walk every map: each monster, person and portal must be
   reachable, and the start must be safe.

## Adding a skill effect

A skill is seen in this order: a sign that it comes, a very short blow, its body, and smoke that takes its time.

1. Draw its body in `assets-source/vfx`, and play it from one of the `*-effects.ts` files of the game.
2. Add it to `FINISHES` in `skill-finish.ts` with a tone and a weight. That gives it the white star, splinters,
   smoke that cools down and ground that glows. Healing and protection have none of these.
3. Lay colours over the ground (`additive: false`). Added light turns white on bright grass.
4. Look at it frame by frame while it hits a monster, not only at one picture.

This order, the smoke, the star with a dark edge and the dark moment of the strongest blows follow the craft guide of
[effekseer-vfx-skill](https://github.com/kanaworksai-hue/effekseer-vfx-skill) (MIT license). Only its advice
was used: no code, picture or effect was copied, and Effekseer itself is not part of the game.

## Adding an aura

Draw loops named `aura-<id>-ground`, `-back` and `-front` in `assets-source/vfx/auras.mjs`, and `-wings` if
it has something on the back (then also name it in `WINGED` of `aura-view.ts`). The id is that of the set in
`packages/content/src/gear/items.ts`, or of the skill with the buff. Then run `npm run art:vfx`.

An aura is brightest at the feet, wide beside the body, and leaves the face and the clothes free.

## Adding a movement

Add it to `assets-source/hero/clips.mjs` and `packages/content/src/gear/rig.ts`, then run
`npm run art:characters`. All gear gets it, because all gear is drawn from the same poses.

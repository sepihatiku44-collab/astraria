# Content pipeline

Content is data in `packages/content`, checked by schemas in `packages/shared`. Game code never holds
map sizes or picture sizes of its own.

## Pictures

1. Draw in `assets-source/` (see its [README](../assets-source/README.md)).
2. `npm run art -- <folder of claude-pxl>` writes the atlas to `apps/web/src/assets/`.
3. List each picture in `packages/content/src/assets/`: size, frames, speed, pivot, author, license.
4. `npm test` compares the manifest with the atlas, both ways.

Files drawn in Aseprite or LibreSprite also work if exported as PNG plus a "hash" JSON.

## Maps

1. Add a file in `packages/content/src/maps/` with the type `MapDefinition`.
2. Add it to the list in `tests/unit/content.test.ts`.

`solids` and `oneWayPlatforms` are the collision shapes. Ground pictures are chosen from them, so
looks and collision cannot drift apart. Importing maps from Tiled is Phase 2.

`decorations` are pictures without collision. `front` is drawn over the characters, so keep it low and
rare. `parallax` below 1 makes a picture move slower than the ground.

## Combat

| Folder in `packages/content/src` | Holds                                                    |
| -------------------------------- | -------------------------------------------------------- |
| `combat/hitboxes.ts`             | Size, active time, stagger and knockback of every attack |
| `classes/`                       | Stats, movement and the combo of a class                 |
| `skills/`                        | MP cost, cooldown, timing and damage of a skill          |
| `enemies/`                       | Stats, senses, speeds and the attack of an enemy         |

Distances are in pixels, times in milliseconds, speeds in pixels per second. Hitboxes are measured
from the feet of someone who faces right, and y goes down.

To tune combat, change these numbers and run `npm test`: small bots play the real content and fail if
a fight gets too long, an attack loses its warning, or a platform cannot be reached. Then play it with
`#debug` at the end of the address, which draws the hit areas.

A new attack also needs its animation in `assets-source/actors.px.js` and its frame counts in
`apps/web/src/game/actor-poses.ts`.

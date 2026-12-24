# Content pipeline

Content is data in `packages/content`, checked by schemas in `packages/shared`. Game code never holds
map sizes, picture sizes or skill numbers of its own. So a picture, a map or a skill can be replaced
without touching the rules.

After every change run `npm test`. It compares the lists with the real files, and small bots play the
real content.

## Pictures

Each picture file (atlas) has a manifest in `packages/content/src/assets/`: size, frames, speed, pivot,
author and license. [assets-source/README.md](../assets-source/README.md) says how they are made.

| Command            | Makes                                    | Manifest                       |
| ------------------ | ---------------------------------------- | ------------------------------ |
| `npm run heroes`   | Every frame of the five heroes           | written by the command         |
| `npm run vfx`      | The effects, one file for each class     | written by the command         |
| `npm run icons`    | Portraits, skill icons, ultimate banners | written by the command         |
| `npm run art -- …` | Scenery, Mossling, Tiled tileset         | by hand, a test finds mistakes |
| `npm run audio`    | Music and sounds                         | by hand in `sounds.ts`         |

Art from Aseprite or LibreSprite works too: export a PNG and a "hash" JSON with the same names.

## Maps with Tiled

Maps are made in the free [Tiled editor](https://www.mapeditor.org). Open
`packages/content/src/maps/sunleaf-meadow.json`, change it, save, run `npm test`.

Every layer has a property `role`:

| Role         | Kind of layer | Meaning                                                                |
| ------------ | ------------- | ---------------------------------------------------------------------- |
| `background` | objects       | Pictures that repeat to the sides                                      |
| `back`       | objects       | Pictures behind the fighters                                           |
| `front`      | objects       | Pictures in front of the fighters. Keep them low and rare              |
| `solid`      | tiles, one    | Ground and walls. Property `tileset` chooses the look                  |
| `one-way`    | tiles, one    | Platforms to jump through from below                                   |
| `places`     | objects       | Types `spawn`, `safe-zone`, `enemies`, `portal`, `npc`, `interactable` |

- The painted tiles **are** the collision, so looks and collision cannot drift apart. The pictures of
  edges and corners are chosen by the game.
- "Parallax Factor" of a layer below 1 makes it move slower than the ground.
- A picture with the property `motion` = `flutter` flies around, like the butterflies.
- `enemies` needs `enemyId`, `maxAlive` and `respawnMs`.
- Map settings: orthogonal, not infinite, one tileset, "Tile Layer Format" CSV. Flipped pictures are not
  supported. The error message says which object or layer is wrong.

For a new map copy the `.json` and the `.ts` file, export it from `packages/content/src/index.ts` and add
it to the list in `tests/unit/content.test.ts`. Portals, NPCs and objects are read but do nothing yet.

## Combat

| Folder in `packages/content/src` | Holds                                                    |
| -------------------------------- | -------------------------------------------------------- |
| `assets/heroes.ts`, `actors.ts`  | Where an attack hits: a box that belongs to its picture  |
| `combat/hitboxes.ts`             | What a hit does: active time, stagger, knockback, flight |
| `classes/`                       | Stats, movement and the combo of a class                 |
| `skills/`                        | MP cost, cooldown, timing and strikes of a skill         |
| `enemies/`                       | Stats, senses, speeds and the attack of an enemy         |

Distances are in pixels, times in milliseconds, speeds in pixels per second. Hitboxes are measured
from the feet of someone who faces right, and y goes down.

The tests fail if a fight gets too long, an attack loses its warning, a strike misses a small enemy or a
platform cannot be reached. Then play it with `#debug` at the end of the address, which draws the hit
areas.

## Quests, people and items

All in `packages/content/src/story`: `quests.ts`, `npcs.ts`, `items.ts`, `levels.ts`, `appearance.ts` and
`blocked-names.ts`. In the map, a person is an object of the class `npc`, a thing to use is an `interactable`,
and an enemy group with `onDemand` only appears while a quest asks for it. `npm test` finds names that do
not exist, and crates that nobody can reach. A new item also needs a migration:
[accounts-and-saving.md](accounts-and-saving.md#change-the-database).

## Skill effects

An effect is a list of **cues** in `packages/content/src/vfx/<class>.ts`. A cue says _what_ happens and _on_
which moment of the attack. The moments come from the combat rules, so a strike and its light are always
together. If someone changes the timing of a skill, the effect follows.

| Moment (`on`) | When                                             |
| ------------- | ------------------------------------------------ |
| `start`       | Casting begins                                   |
| `release`     | Casting is over, the first strike begins         |
| `strike`      | Every strike, or only those in `strikes: [0, 2]` |
| `last`        | The last strike                                  |
| `end`         | The attack is over                               |
| `hit`         | A target is hit, at that place                   |

| Helper      | Shows                                                                           |
| ----------- | ------------------------------------------------------------------------------- |
| `sprite`    | An animation: once, or repeated for `holdMs`. Layer `ground`, `back` or `front` |
| `particles` | Small lights: `burst`, `fountain`, `gather`, `rise`, `fall` or `ahead`          |
| `dim`       | The map gets dark, the fighters stay bright                                     |
| `flash`     | A short flash. Never shown when the player switched flashes off                 |
| `shake`     | Shakes the camera. Never when the player switched it off                        |
| `ghosts`    | Coloured copies of the hero                                                     |
| `vanish`    | Hides the hero for a moment                                                     |
| `sound`     | One more sound. Every skill already plays the sound with its own ID             |
| `casting`   | All of gathering strength at once: circle, aura, light and small lights         |

`apps/web/src/game/vfx/skill-vfx.ts` plays all of this. It only watches the attack and cannot change it.

### A new skill, step by step

1. **Rules:** `defineSkill('ice-lance', 'Ice Lance', …)` in `skills/<class>.ts`, and add it to the class.
2. **Hit areas:** the boxes in `assets/heroes.ts` and what they do in `combat/hitboxes.ts`.
3. **Hero:** a clip with the name of the skill in `assets-source/heroes/clips.mjs`, then `npm run heroes`.
4. **Effect pictures:** choose from `assets-source/vfx/effects.mjs` (lightning, pillar, shockwave,
   explosion, flames, aura, circle, slash, beam, …) in an element, name them in `vfx/index.mjs`, then
   `npm run vfx -- <class>`. Add its icon to `scripts/build-icons.mjs`, then `npm run icons`.
5. **Effect:** `defineVfx('ice-lance', [...cues])` in `vfx/<class>.ts`.
6. **Sound:** a sound with the same ID in `assets-source/audio/skills.mjs` and `assets/sounds.ts`, then
   `npm run audio -- ice-lance`.
7. `npm test` says what is missing. No file in `packages/game-rules` changes.

Things that were learned while making the first ten:

- Keep big light **behind** the hero (`layer: 'back'`), or draw it with `blend: 'normal'`. Three bright
  layers of added light are only white, and the hero disappears.
- Mark repeated decoration with `extra: true`. It is left out on Low.
- One flash for each skill at most.

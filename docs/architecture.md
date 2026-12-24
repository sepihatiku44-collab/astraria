# Architecture

Rules come from [GAME_DESIGN.md](../GAME_DESIGN.md). This page says how the code follows them, and only
describes what exists.

## Layers

```text
packages/shared      ids, content schemas (zod), network messages       no dependencies on the rest
packages/game-rules  the simulation: walking, combat, loot, quests      no browser, no Node
packages/content     maps, class, monsters, items, quests, gear, rig     data only
apps/web/src/game    Phaser: scene, camera, input, effects, drawing     no React, no network
apps/web/src/ui      React: title, HUD, dialogue, gear, menus           no Phaser
apps/web/src/audio   sounds and music                                   no Phaser, no React
apps/server          Node + Colyseus. Today only a health check         no React, no Phaser
```

ESLint enforces the "no ..." column (`eslint.config.js`), so breaking a layer fails CI. The folders differ
from the sketch in GAME_DESIGN.md section 2 because the rules must run in the browser now and on the
server in Phase 2. As packages they can be used by both.

## Simulation

`createWorld(content, seed)` builds a world. `stepWorld(world, input, seconds)` moves it one step of 1/60
second and fills `world.events` with what happened.

- The same seed and the same input always give the same result.
- The input is only what a player wants: a direction, "attack", a skill slot. The world decides about hits,
  damage, HP and cooldowns. In Phase 2 the server runs the same code and the browser sends the same input.
- Distances on the ground are measured with `groundDistance`: the ground is seen from above at an angle, so
  a step up the screen counts more than a step to the side.
- Nobody hits by pictures. Attacks have a reach and an arc in `packages/content`.

## Progress, loot and quests

`packages/game-rules/src/progress` holds what a hero gains. The browser can only ask: "I accept", "I take the
reward", "I drink this". The rules check everything else.

- Loot is rolled by the seeded random numbers of the world. It rests on the ground for a moment, goes into
  the bag when the hero walks over it, and stays on the ground when the bag is full.
- A quest is `locked`, `available`, `accepted`, `ready` or `completed`. Its reward is given once: asking again does nothing.
- What the bag holds counts for "collect" goals, and is taken away with the reward.
- A map has `portals`. `enterMap` puts the same player on another map; monsters and drops start fresh. A
  portal can wait for a quest (`afterQuest`). A hero who arrives on a portal must leave it before it works.
- Being defeated costs nothing but the way back.

Everything is lost when the page closes. In Phase 2 the server keeps it.

## From simulation to screen

`WorldScene` runs the steps and draws between the last two. `poses.ts` picks a clip from the state of the
simulation. Hit stop, shake, flashes and numbers only happen in the drawing, so they cannot change a fight.
Everything that stands is sorted by its y, so whoever is lower on the screen is in front.

React talks to the game only through `GameHandle`, and reads it through `HudStore`, which changes only when
something on the HUD changes.

## Gear in layers

A hero is a bare figure with separate pictures over and behind it. Three things make this work:

1. **One rig.** Every piece of gear is drawn on the same figure, in the same clips with the same frames
   (`packages/content/src/gear/rig.ts`). A test compares every atlas with that table.
2. **One table.** `heroRig.layers` is the drawing order from back to front, and `heroRig.slots` says which
   two layers each slot fills: one before the body and one behind it.
3. **One clock.** `ClipClock` turns "walking, for 0.4 seconds, to the east" into one moment: clip, direction
   and frame. `HeroView` shows that moment on every layer, so nothing can be a frame late.

```text
player.worn ─ layersOf(rig, look, worn, gear) ─ ordered sprites ─┐
                                                                 ├─ HeroView ─ one container on the map
state of the player ─ playerPose ─ ClipClock ─ one moment ───────┘
```

| From back to front         | Filled by                          |
| -------------------------- | ---------------------------------- |
| `cape-back` … `head-back`  | what is behind the body, each slot |
| `body`                     | the figure                         |
| `boots`, `clothes`         | boots, body                        |
| `costume`                  | costume, hides body, gloves, cape  |
| `gloves`, `cape`, `charm`  | gloves, accessory 1, accessory 2   |
| `face`, `hair`, `headgear` | the figure, head                   |
| `offhand`, `weapon`        | offhand, weapon                    |

A sword that swings behind the body changes from `weapon` to `weapon-back` by itself: its picture was cut at
the body when it was drawn. So the order never has to change while playing.

`wear` and `takeOff` are rules. The browser only asks for them, and in Phase 2 the server will decide the
same way whether someone owns a thing. Gear has no stats yet.

Gear is downloaded when it is first worn. Until it is there, the old clothes stay on.

## Auras and buffs

- A skill can carry a `buff`. The rules start it when the skill lands, count its time and take its share off
  the damage. The same skill again renews it. A defeat ends it.
- `completeSet` says whether all pieces of a set are worn and not covered by a costume. A set gives no
  strength yet, only its aura.
- `AuraView` draws an aura as pictures on the ground, behind the body, before it, and on the back like
  wings. They lie in the same container as the gear. Wings come to the front when the hero turns away.
- At most one aura of a set and one of a buff show together, and the set gets weaker meanwhile. "Low"
  effects leave only the ground, and "Reduced motion" holds auras still.

**Later:** a hero is up to about 15 pictures. That is fine for one hero. Before 20 to 40 players stand in
one place (Phase 2), measure it, and if needed draw each hero once into a texture of their own.

## Security

- The page holds no secrets. The build stops if a `VITE_` value looks like a secret key.
- `npm run check:secrets` looks through all files before every commit in CI.
- Nothing is saved yet except settings, on the device.

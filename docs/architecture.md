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
apps/web/src/network the connection: account, heroes, OnlineGame         no Phaser, no React
apps/web/src/audio   sounds and music                                   no Phaser, no React
apps/server          Node + Colyseus: accounts, the realm, storage       no React, no Phaser
database             migrations for PostgreSQL (Supabase)
```

ESLint enforces the "no ..." column (`eslint.config.js`), so breaking a layer fails CI. The folders differ
from the sketch in GAME_DESIGN.md section 2 because the rules run in the browser and on the server.

## Simulation

A `Zone` is one map with its monsters, drops and any number of players. `stepHero(zone, player, input)` moves
one hero, and `stepZone(zone)` everything else, one step of 1/60 second. `zone.events` is what happened, and
says whose event it is. `createWorld` and `stepWorld` are the same for a single player.

- The same seed and the same input always give the same result.
- The input is only what a player wants: a direction, "attack", a skill slot. The world decides about hits,
  damage, HP and cooldowns. Online the server runs this code, and the browser only sends the input: see
  [online.md](online.md).
- Distances on the ground are measured with `groundDistance`: the ground is seen from above at an angle, so
  a step up the screen counts more than a step to the side.
- Nobody hits by pictures. Attacks have a reach and an arc in `packages/content`.

### Attacks from far away

`world/attacks.ts` has what is not a swing. A skill in `packages/content` says which it is: `shot` flies (and may
`burst`), `field` strikes a place several times or waits there as a trap, `chain` jumps from monster to monster,
`heal` helps every hero near, or only its user when its radius is 0. `slow` with a share of 0 holds a monster where it is.

The browser picks a target with `findAim`, because a thumb cannot point exactly, and sends only the way to it. The
rules cut it to the range of the skill. Online, both sides let the same shots fly with `stepAttacks`, but only on the
server do they hurt anybody.

## Progress, loot and quests

`packages/game-rules/src/progress` holds what a hero gains. The browser can only ask: "I accept", "I take the
reward", "I drink this". The rules check everything else.

- A monster goes for whoever hurt it most. Its EXP is shared by the damage of each, everybody who helped gets
  the credit for quests, and its loot belongs to one of them, by chance: nobody else can take it.
- Loot is rolled by the seeded random numbers of the world. It rests on the ground for a moment, goes into
  the bag when the hero walks over it, and stays on the ground when the bag is full.
- A quest is `locked`, `available`, `accepted`, `ready` or `completed`. Its reward is given once: asking again does nothing.
- What the bag holds counts for "collect" goals, and is taken away with the reward.
- A map has `portals`. `enterMap` puts the same player on another map; monsters and drops start fresh. A
  portal can wait for a quest (`afterQuest`). A hero who arrives on a portal must leave it before it works.
- Being defeated costs nothing but the way back.

Alone, everything is lost when the page closes. Online, `toState` and `fromState` are what the server keeps.

## Where the world comes from

`GameSource` is all that the scene knows: a `world` to draw, `step`, and wishes like `wear`. `LocalGame` is a
world on this device. `OnlineGame` is the one of the server. The scene draws both in the same way.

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
| `cape-back` … `hair-back`  | what is behind the body, each slot |
| `body`                     | the figure                         |
| `boots`, `clothes`         | boots, body                        |
| `costume`                  | costume, hides body, gloves, cape  |
| `gloves`, `cape`, `charm`  | gloves, accessory 1, accessory 2   |
| `face`, `hair`, `headgear` | the figure, head                   |
| `offhand`, `weapon`        | offhand, weapon                    |

A sword that swings behind the body changes from `weapon` to `weapon-back` by itself: its picture was cut at
the body when it was drawn. So the order never has to change while playing.

`wear` and `takeOff` are rules. The browser only asks for them, and online the server decides.

Gear is downloaded when it is first worn. Until it is there, the old clothes stay on. In the choice of a Calling
what all of them wear at first is loaded one after the other.

## The strength of gear

What is seen and what makes stronger are two choices, so nobody has to give up a look they love.

| Of a player | What it is                                 | Who changes it                                         |
| ----------- | ------------------------------------------ | ------------------------------------------------------ |
| `worn`      | What is seen. All looks are free           | `wear`, `takeOff`                                      |
| `owned`     | Found gear and the best grade of each      | `giveGear`: chests and quests                          |
| `armed`     | What of it counts, one piece for each slot | `arm`, `disarm`: only what is owned, from its level on |

- Every piece has fixed numbers (`packages/content/src/gear/strength.ts`): how much comes from its slot and level,
  what of it from what the piece is good at. The grade multiplies them. Nothing else is random, so two of the
  same piece and grade are always the same.
- `heroStats` adds it to the hero and the level. It is the only place where numbers of a hero come from.
- A monster rolls its `gear` lines for each player by itself, and then the grade from `grades`. The panel shows
  the same table, so the odds that players read are those of the rules.
- A piece that one has already, as good or better, becomes coins. So the bag never fills with gear.
- The first clothes have no strength: a new hero is as strong as their Calling says.
- It needs no new table. `character_gear` keeps "gear.grade", and `equipment_loadouts` keeps the armed pieces
  in slots that begin with `armed:`. A row without a grade is from before there were any, and is read as rare.

## Faces, hair and colours

`packages/content/src/looks.ts` is everything a player can choose. Faces and hair are layers of the rig, with
files of their own. Colours are not drawn again: `dyes.ts` swaps the tones of the drawn colour for those of
the chosen one, with their shadows and outlines. `FigureTextures` does that once for each colour, shares the
result between heroes, and forgets what nobody wears.

## Auras and buffs

- A skill can carry a `buff`. The rules start it when the skill lands, count its time and take its share off
  the damage. The same skill again renews it. A defeat ends it. With a `radius` it also goes to friends near.
- `completeSet` says whether all pieces of a set are worn and not covered by a costume. A set gives no
  strength yet, only its aura.
- `AuraView` draws an aura as pictures on the ground, behind the body, before it, and on the back like
  wings. They lie in the same container as the gear. Wings come to the front when the hero turns away.
- At most one aura of a set and one of a buff show together, and the set gets weaker meanwhile. "Low"
  effects leave only the ground, and "Reduced motion" holds auras still.

A hero is up to about 15 pictures. The test plan has the numbers for many heroes in one place.

## Helpers

Somebody who fights for a player by themselves: the spirits of the Wellcaller, and Bramble, the fox of the
Beastfriend. The rules are in `world/helper.ts`, the data is with the skills of the Calling.

- `calls`: a skill brings helpers for some time. The same call again renews them. `companion`: a helper that is
  always there. A call with `instead` changes the companion for a while.
- A helper walks after its player and strikes what its player fights. An `eager` one also looks for monsters
  near by itself. It strikes with an attack of the same kind as a
  hero has. The damage counts for the player. Monsters do not attack helpers.
- `orders`: a skill sends all or one of them to the aim with an attack of its own.
- `attacksOf(hero)` gives every attack that can come from a Calling, also those of the helpers. Pictures,
  sounds and finishes are found by the id of the attack.
- Online the server moves them and sends them as `HelperFrame`s. Everything about helpers is shown when it
  is seen, also for the own hero, so nothing is foreseen and corrected.

## Quick blades and hidden heroes

- `combo`: an attack strikes several times. Every blow is an `attack-struck` event with its number, and is
  counted and rolled by itself. `once` = each target is hit only by the first blow that meets it.
- `leap`: the attack goes to its aim, never farther than allowed and never through a wall.
- `breaks`: opens the guard of a monster. Until it closes, the hits of everybody are stronger.
- `ambush`: more damage from behind, or from somebody hidden.
- A buff can also change the tempo of attacks, the speed of walking and the chance of a critical hit, or hide
  the hero. No monster sees somebody hidden. It turns to another player who hurt it, or goes home. The next
  blow that hurts ends the hiding.
- A browser foresees all of this for its own hero with the same rules. The server decides who is hurt.

## Security

- The page holds no secrets. The build stops if a `VITE_` value looks like a secret key.
- `npm run check:secrets` looks through all files before every commit in CI.
- What the server checks is in [online.md](online.md).

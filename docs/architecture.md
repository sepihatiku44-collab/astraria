# Architecture

Rules come from [GAME_DESIGN.md](../GAME_DESIGN.md). This page says how the code follows them.

## Layers

```text
packages/shared      ids, network messages, content schemas (zod)       no dependencies on the rest
packages/game-rules  the simulation: movement, combat, enemies, damage  no browser, no Node
packages/content     maps, classes, skills, enemies, effects, manifests data only
apps/api             the game service: who may change a character       no browser, no Node
apps/web/src/game    Phaser: scene, camera, input, effects, drawing     no React, no network
apps/web/src/journey the character that is played, and its saving       no React, no Phaser
apps/web/src/network accounts and characters on the device              no React, no Phaser
apps/web/src/ui      React: title, characters, HUD, menus               no Phaser
apps/server          Node + Colyseus, the authority                     no React, no Phaser
supabase             migrations, rollbacks, the local stack             see accounts-and-saving.md
```

ESLint enforces the "no ..." column (`no-restricted-imports` in `eslint.config.js`), so breaking a
layer fails CI.

## Simulation

`createWorld(content, seed)` builds a world and `stepWorld(world, input, seconds)` moves it one step.
It returns events (`hit`, `jumped`, `enemy-defeated`, ...) with an ID and a tick.

- It uses its own random numbers, so the same seed and the same input always give the same result.
- The input is only what buttons say. The world decides about hits, damage, HP and MP. In Phase 4 the
  server runs the same code, and the browser sends the same input.
- Attacks hit through boxes from `packages/content`, never through pictures.
- Bodies move in small sweeps, so nobody falls through the ground at a low frame rate.

## From simulation to screen

`WorldScene` runs the steps and draws between the last two. `actor-poses.ts` picks the picture from the
state of the simulation. Hit stop, shake, flashes, sparks and numbers only happen in the drawing, so
they cannot change a fight. With "reduce motion" there is no shake, blinking, look-ahead or butterflies.

## Characters and the story

`Journey` holds the saved character. When something happens in the world, `Storyteller` tells it to the journey,
`applyActions` decides what comes out, and the world follows: a new level, an unlocked skill, the next
goal. The simulation knows nothing about quests or saving. Practice is a world without a journey.

`applyActions` is the only place with rules for XP, items and quests. The page, the device and the server
all use it: see [accounts-and-saving.md](accounts-and-saving.md).

Players choose colours for hair, skin, eyes and outfit. `looks.ts` paints them once into the picture of the
hero, so they cost nothing while playing.

## Skill effects

```text
attack in the rules ─┐
                     ├─ buildTimeline ─ SkillVfx ─┬─ LiveSprites, Motes, Ghosts   pools with a limit
cues from content ───┘   (which cue, when)        ├─ ScreenLight                  dark and flash
                                                  └─ shake, sound
```

- `buildTimeline(spec, cues)` takes every time from the attack itself. An effect cannot drift away from
  its strikes, and nobody types a time twice.
- `SkillVfx` reads how far the attack is (`elapsedMs`) and never tells it anything. Hit stop holds only the pictures of the
  two fighters for a moment (`actor-view.ts`).
- An attack that is interrupted cuts its effect short.
- Limits, cleanup and quality levels: [performance.md](performance.md). How to add a skill:
  [content-pipeline.md](content-pipeline.md#skill-effects).

## Sound

`apps/web/src/audio` uses Web Audio and knows nothing about the game. It starts with the first tap, because
browsers forbid sound before. Music, ambience and effects each have a volume. There are no voices.

## Settings

`apps/web/src/settings` holds sound, picture, controls and the chosen hero, in the browser's local storage.
Everything that is read from there is checked, because anyone can edit it.

## Input

Keys and touch buttons both go to `Controls`. It keeps a tap until the next step, so none is lost, and
lets go of everything when the window loses focus. Phaser's own input is switched off.

## React and Phaser

- `createGame(parent, options)` returns a `GameHandle`. It is the only link between the two.
- React does not redraw every frame. The HUD is told about changes at most ten times per second, and
  only if a number on it changed. The joystick writes to the page directly.
- Phaser is loaded after the title screen appears, so the first download is small. The effects of a class
  are loaded when the player presses Play.
- `#debug` at the end of the address shows frame rate, position, effects and hit areas. The browser tests use it.

## Time

`createFixedStep(60)` runs game logic in equal steps on every screen, 60 Hz or 144 Hz, and returns
how far drawing is between two steps. After a long pause it drops time instead of catching up. The
server will use the same rules.

## Screen

`computeViewport` turns any screen into a view of at least 480 × 270 logical pixels:

- It works in real device pixels and uses a whole-number zoom, so every art pixel has the same size.
- Where that would show over 35% more world than the base view, it uses the exact zoom instead. On
  dense phone screens the limit is 10%: characters get bigger and uneven pixels are too small to see.
- Wider screens see more to the sides. Nothing is letterboxed. A view limit for fair play belongs in
  Phase 4, when players share a map.
- Portrait pauses the game and asks the player to turn the phone.

Use a Blitter or images for backgrounds, not Phaser's `TileSprite`: in Phaser 3 it resizes pictures
to a power of two, which blurs pixel art.

## Server

The server has `/health`, origin rules and a 4 KB message limit. There are no rooms, so nobody can join
anything yet. Colyseus by default answers every website with "allowed, with credentials". We replace
that with the exact list in `ALLOWED_ORIGINS`, for HTTP and for WebSocket.

An origin check stops other websites. It does not stop scripts, which can send any origin. Real
protection is login, which the game service already has, and fights on the server (Phase 4).

## Decisions

| Decision                      | Reason                                                             |
| ----------------------------- | ------------------------------------------------------------------ |
| Phaser 3.90, not 4            | The design document asks for Phaser 3                              |
| TypeScript 6, not 7           | typescript-eslint does not support 7 yet                           |
| npm workspaces, no build tool | Few packages; they export TypeScript and Vite/esbuild compile them |
| Own movement and hit code     | Phaser physics cannot run on the server with the same result       |
| zod in `shared`               | One schema gives both the type and the check for untrusted data    |
| Own game service, not SQL     | The rules exist once, in TypeScript, for the page and the server   |
| Art and sound made by code    | Original, free, and a change needs no other program                |
| Roblox version kept           | Moved unchanged to `legacy-roblox/`. Not used by the web game      |

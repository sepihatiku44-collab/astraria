# Architecture

Rules come from [GAME_DESIGN.md](../GAME_DESIGN.md). This page says how the code follows them.

## Layers

```text
packages/shared      ids, network messages, content schemas (zod)       no dependencies on the rest
packages/game-rules  pure game math: fixed step, later movement/damage  no browser, no Node
packages/content     maps, asset manifests, later skills/items/enemies  data only
apps/web/src/game    Phaser: scenes, camera, input, drawing             no React, no network
apps/web/src/ui      React: menus, later HUD                            no Phaser
apps/web/src/network Colyseus client and prediction                     empty until Phase 4
apps/server          Node + Colyseus, the authority                     no React, no Phaser
supabase/migrations  database changes                                   empty until Phase 3
```

ESLint enforces the "no ..." column (`no-restricted-imports` in `eslint.config.js`), so breaking a
layer fails CI.

## React and Phaser

- `createGame(parent, options)` returns a `GameHandle`. It is the only link between the two.
- React does not redraw every frame. The test overlay asks for a status twice per second.
- Phaser is loaded after the title screen, so the first download is small.

## Time

`createFixedStep(60)` runs game logic in equal steps on every screen, 60 Hz or 144 Hz, and returns
how far drawing is between two steps. After a long pause it drops time instead of catching up. The
server will use the same rules.

## Screen

`computeViewport` turns any screen into a view of at least 480 × 270 logical pixels:

- It works in real device pixels and uses a whole-number zoom, so every art pixel has the same size.
- Where that would show over 35% more world than the base view, it uses the exact zoom instead.
- Wider screens see more to the sides. Nothing is letterboxed. A view limit for fair play belongs in
  Phase 4, when players share a map.
- Portrait pauses the game and asks the player to turn the phone.

Use a Blitter or images for backgrounds, not Phaser's `TileSprite`: in Phaser 3 it resizes pictures
to a power of two, which blurs pixel art.

## Server

Phase 0 has `/health`, origin rules and a 4 KB message limit. There are no rooms, so nobody can join
anything yet. Colyseus by default answers every website with "allowed, with credentials". We replace
that with the exact list in `ALLOWED_ORIGINS`, for HTTP and for WebSocket.

An origin check stops other websites. It does not stop scripts, which can send any origin. Real
protection is login (Phase 3) and server-side rules (Phase 4).

## Decisions

| Decision                      | Reason                                                             |
| ----------------------------- | ------------------------------------------------------------------ |
| Phaser 3.90, not 4            | The design document asks for Phaser 3                              |
| TypeScript 6, not 7           | typescript-eslint does not support 7 yet                           |
| npm workspaces, no build tool | Few packages; they export TypeScript and Vite/esbuild compile them |
| zod in `shared`               | One schema gives both the type and the check for untrusted data    |
| Roblox version kept           | Moved unchanged to `legacy-roblox/`. Not used by the web game      |

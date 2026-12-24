# Performance

`npm run build && npm run measure` plays every ultimate in a real browser and writes this table. Run it
again after a change to drawing or effects.

## Results of Phase 2, 2026-12-24

Chromium with the screen of an iPhone 14 in landscape (2250 × 1020 real pixels), effects set to High,
production build, on a 4-core Linux computer **without a graphics card**. "4× slower" is Chromium's own
processor brake.

| What                         | FPS  | 95 % of frames under | Slowest frame | Our work per frame, middle / 95 % | Draw calls |
| ---------------------------- | ---- | -------------------- | ------------- | --------------------------------- | ---------- |
| Running                      | 60.0 | 16.7 ms              | 16.8 ms       | 0.7 / 0.9 ms                      | 4          |
| Running, 4× slower           | 60.0 | 16.8 ms              | 16.8 ms       | 2.2 / 3.6 ms                      | 4          |
| Stormfall Verdict            | 60.0 | 16.8 ms              | 16.8 ms       | 0.7 / 1.2 ms                      | 7 to 8     |
| Stormfall Verdict, 4× slower | 60.0 | 16.8 ms              | 16.8 ms       | 2.5 / 3.7 ms                      | 7 to 8     |
| Starfall Cataclysm           | 60.0 | 16.7 ms              | 16.8 ms       | 0.7 / 1.2 ms                      | 6 to 7     |
| Starfall Cataclysm, 4×       | 60.0 | 16.8 ms              | 16.8 ms       | 2.7 / 3.8 ms                      | 6 to 7     |
| Thousand Petal Waltz         | 59.7 | 16.7 ms              | 33.3 ms       | 0.8 / 1.4 ms                      | 6 to 8     |
| Thousand Petal Waltz, 4×     | 60.0 | 16.7 ms              | 16.8 ms       | 2.7 / 4.3 ms                      | 6 to 8     |
| Spirit Falcon                | 60.0 | 16.7 ms              | 16.8 ms       | 0.7 / 1.2 ms                      | 6 to 7     |
| Spirit Falcon, 4×            | 60.0 | 16.7 ms              | 16.8 ms       | 2.4 / 3.9 ms                      | 6 to 7     |
| Lotus Sanctuary              | 59.5 | 16.8 ms              | 33.4 ms       | 0.8 / 1.1 ms                      | 19 to 51   |
| Lotus Sanctuary, 4×          | 59.7 | 16.7 ms              | 33.4 ms       | 2.6 / 4.5 ms                      | 20 to 50   |

A frame may take 16.7 ms at 60 FPS. Our own work needs at most about a quarter of that, also with a slow
processor. Lotus Sanctuary needs more draw calls because it mixes light with solid petals, and each
change between the two starts a new one.

**What this does not show:** a real phone. Its graphics chip, heat and battery saver were not measured,
and neither was Safari. Add `#debug` to the address on the phone to see its real frame rate.

## Phase 3 against Phase 2, 2026-12-24

Both versions one after the other on the same computer, this time with the Supabase stack running next to
them, so every number is a little higher than above. Vanguard, middle / 95 % of our work per frame:

| What                         | Phase 2                | Phase 3                |
| ---------------------------- | ---------------------- | ---------------------- |
| Running                      | 60.0 FPS, 0.8 / 1.3 ms | 60.0 FPS, 0.8 / 1.2 ms |
| Stormfall Verdict            | 60.0 FPS, 1.0 / 1.5 ms | 60.0 FPS, 1.1 / 1.6 ms |
| Running, 4× slower           | 60.0 FPS, 3.2 / 5.7 ms | 60.0 FPS, 3.7 / 6.4 ms |
| Stormfall Verdict, 4× slower | 58.6 FPS, 3.5 / 5.4 ms | 56.4 FPS, 3.8 / 5.4 ms |

Phase 3 adds one draw call for Mira and the objects, and a little work on a slow processor.

## Size

| Part                                                             | Size                    |
| ---------------------------------------------------------------- | ----------------------- |
| Title screen: React and the menus                                | 235 kB, 74 kB packed    |
| Game: Phaser, rules, content, characters, loaded after the title | 1,620 kB, 429 kB packed |
| Accounts, only in a copy of the game that has them               | 102 kB, 24 kB packed    |
| Pictures of one class: hero + effects                            | 0.3 to 0.5 MB           |
| Graphics memory for the effects of one class                     | 6 to 12 MB              |
| Music: title / meadow                                            | 0.3 / 0.8 MB            |

Only the effects of the chosen class are in memory. Another class replaces them.

## What keeps it fast

- **Reuse.** Animations, small lights, ghosts, projectiles and damage numbers come from pools
  (`apps/web/src/game/vfx/pool.ts`). Each pool has a limit. When it is full, decoration is skipped.
- **One picture file per class**, so many effects fit in one draw call.
- **Cleanup.** Every effect has an end. The browser tests wait after each ultimate until no animation and
  no light is left.
- **Quality.** Settings → Picture has Auto, Low, Medium and High (`vfx/quality.ts`). Auto starts with High
  and goes one step down when 180 frames (about 3 seconds) are slower than 45 FPS on average. It never goes up again
  in the same visit, so the picture does not jump back and forth.
- **Low** has at most 24 animations and 40 lights, no ghosts and no cues marked `extra`. Damage, hit areas,
  warnings and timing are the same on every level.

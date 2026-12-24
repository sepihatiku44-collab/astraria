# Roadmap

The full list is in [GAME_DESIGN.md, section 19](../GAME_DESIGN.md). Each phase needs the owner's
approval before the next one starts.

| Phase | Content                     | Status                      |
| ----- | --------------------------- | --------------------------- |
| 0     | Repository foundation       | Approved on 2026-12-24      |
| 1     | Offline playable slice      | Built, waiting for approval |
| 2     | Content pipeline and polish | Not started                 |
| 3     | Login, characters, saving   | Not started                 |
| 4     | Authoritative multiplayer   | Not started                 |
| 5     | Party dungeon               | Not started                 |
| 6     | More classes and economy    | Not started                 |
| 7     | Social systems              | Not started                 |
| 8     | Scale and release           | Not started                 |

## What Phase 1 contains

One map (Sunleaf Meadow), the Vanguard with a three-hit combo and Cleave, one enemy (Mossling), HP, MP,
damage, defeat and respawn, a HUD, keyboard and touch controls, a pause menu, and first-version pixel
art. Everything runs in the browser, without a server.

The class table in GAME_DESIGN.md gives the Warrior a greatsword and the Knight a sword and shield. The
owner's character sheet for the first class shows a sword and shield, so the playable class keeps the ID
`warrior`, is called Vanguard, and looks like the sheet. How the sheets match the six classes has to be
decided before Phase 6.

## Known limits after Phase 1

- Only what is listed above can be done. There is no dodge, level, item, quest, other class or other
  map, and no sound. The other four heroes on the title screen are pictures only. Nothing is saved.
- Damage, HP and speeds are a first guess. They need playtesting by people.
- Phones were tested as emulated screens in Chromium, not on real iPhones or in Safari.
- Speed was measured in Chromium on a computer: a steady 60 FPS, also with the processor slowed down
  four times. That is not a promise for a real phone. Add `#debug` to the address to see the frame rate.
- Keys cannot be changed and touch buttons cannot be moved or resized yet (Phase 2).
- iPhone Safari cannot lock the screen direction or hide its bars from a website. Portrait shows a
  notice. Adding the page to the Home Screen may give a full screen; this is not tested yet.
- The server has no rooms, login or rate limits, and the game does not use it.

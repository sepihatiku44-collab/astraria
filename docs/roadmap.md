# Roadmap

The full list is in [GAME_DESIGN.md, section 19](../GAME_DESIGN.md). Each phase needs the owner's
approval before the next one starts.

| Phase | Content                     | Status                      |
| ----- | --------------------------- | --------------------------- |
| 0     | Repository foundation       | Approved on 2026-12-24      |
| 1     | Offline playable slice      | Approved on 2026-12-24      |
| 2     | Content pipeline and polish | Approved on 2026-12-24      |
| 3     | Login, characters, saving   | Built, waiting for approval |
| 4     | Authoritative multiplayer   | Not started                 |
| 5     | Party dungeon               | Not started                 |
| 6     | More classes and economy    | Not started                 |
| 7     | Social systems              | Not started                 |
| 8     | Scale and release           | Not started                 |

## What can be played after Phase 3

- Your own character: a name, one of five classes, and colours for hair, skin, eyes and outfit.
- One quest in six steps with Warden Mira, from the first word to the ultimate, and a boss: the Thornling
  Captain. Levels 1 to 10, XP, two potions, a bag with 40 places, and a journal to read everything again.
- Saving with an account (Supabase) or only on the device. Practice is still there: any class, all skills.
- One map (Sunleaf Meadow), made in the Tiled editor. Each class has a three-hit combo, a skill and an
  ultimate with its own effects and sounds.
- Settings for volume, effects quality, shake, flashes, reduced motion, keys and the size of the touch buttons.

**Brought forward from Phase 6 because the owner asked for it:** four more classes and the ultimates, for
offline play only. Still in Phase 6: the sixth class, skill trees, equipment, status effects and economy.

## To decide before Phase 6

The class table in GAME_DESIGN.md gives the Warrior a greatsword and the Knight a sword and shield. The
owner's sheet for the Vanguard shows a sword and shield, and the Vanguard now has the class ID `warrior`.
Either the Vanguard becomes the Knight and a Warrior with a greatsword is added, or the table changes.

## Known limits after Phase 3

- **Accounts work only with a local Supabase stack so far.** There is no hosted project and no website yet.
- **A cheater can still finish a quest without fighting.** The server decides about XP, items and steps, but
  it cannot see a fight until Phase 4. Details: [accounts-and-saving.md](accounts-and-saving.md).
- There is no "forgot password", no page to delete an account and no privacy notice. The last two are needed
  before other people are invited.
- Asterhaven itself is not built. Mira stands on the road in front of it. There is no portal to another map.
- Mira fills up potions for free, because there is no shop and no money yet.
- There is no dodge, equipment or loot. Names allow only English letters and numbers.
- Damage, HP, costs and speeds are a first guess. They need playtesting by people.
- **Sound was never heard by a person during the work.** Length, volume and loops were measured. There are
  no voices, so there is no voice volume.
- Phones were tested as emulated screens in Chromium, not on real iPhones or in Safari.
- Speed was measured on a computer: see [performance.md](performance.md). That is not a promise for a phone.
- Touch buttons can be made bigger or smaller, but not moved.
- A quick tap on jump gives a higher hop than in Phase 1, on purpose, so that it clears every step.
- iPhone Safari cannot lock the screen direction or hide its bars from a website. Portrait shows a notice.
  Adding the page to the Home Screen may give a full screen; this is not tested yet.
- The server has no rooms, login or rate limits, and the game does not use it.

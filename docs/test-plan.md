# Test plan

`npm run check` and the browser tests run in CI for every push. Results below are from 2026-12-25.

## What is checked

| Part               | How                                                                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rules              | Unit tests: walking, collision, attacks, cooldowns, monsters, buffs, shots, traps, helpers, places, lightning, healing, aiming, defeat, gear, layers, loot, levels, quests, portals         |
| Content            | Unit tests: schemas, references, maps can be walked, the start is safe                                                                                                                      |
| Pictures           | Unit tests: every clip, direction and frame exists, for every layer of every gear                                                                                                           |
| Secrets            | `npm run check:secrets`, and the build stops at secret `VITE_` values                                                                                                                       |
| The game in a page | Browser tests: title, walking, talking, both quests to the end, gear, fighting, all skills of the thirteen Callings, helpers, buff, auras, defeat, pause, settings, turning the phone, keys |
| The realm          | Unit tests with `OnlineGame` and `Realm` in one process: prediction, every skill of every Calling, helpers, late messages, portals, cheating, chat, blocking, ten players in one fight      |
| The server         | Unit tests over real sockets: tokens, heroes, two players, a second window, a lost connection, eight players in one fight, saving                                                           |
| Storage            | The same unit tests for the store in memory and in PostgreSQL 16. For PostgreSQL also: row level security, and that players can write nothing                                               |
| Playing together   | Browser tests with two browsers and a real server: making heroes, seeing each other, chat, coming back, taking over, a cut line                                                             |
| Speed              | `npm run measure`, `npx tsx scripts/measure-crowd.ts`                                                                                                                                       |

The browser tests play with keys on a desktop size, and with fingers on three phone sizes: iPhone 14
sideways and upright, Pixel 7 sideways.

## Results

| Check                                                                           | Result         |
| ------------------------------------------------------------------------------- | -------------- |
| Types, lint, format, secrets, unit tests, build                                 | PASS           |
| Browser tests, desktop (Chromium)                                               | PASS, 25 of 25 |
| Browser tests, three phone sizes (Chromium)                                     | PASS, 24 each  |
| Two of the Android tests failed in the full run, and passed when run again      | PASS on retry  |
| Reduced motion, low effects                                                     | PASS           |
| Real iPhone, Safari, Firefox, a real cheap phone                                | UNVERIFIED     |
| How music and sounds sound to a person                                          | UNVERIFIED     |
| Browser tests, playing together (Chromium)                                      | PASS, 4 of 4   |
| Unit tests with PostgreSQL 16                                                   | PASS           |
| 8 real clients and 10 simulated: nothing twice                                  | PASS           |
| Real sign-in, hero and saving at Supabase and Render, on 2026-12-25, one player | PASS           |
| Two real players on the internet at once                                        | UNVERIFIED     |
| Slow or bad mobile connections                                                  | UNVERIFIED     |

The key test is skipped on phones: they have no keys.

## Speed

In Chromium at the size of an iPhone 14 held sideways, effects on "high", on a computer without a graphics
card. "Work" is the time that the game needs of the 16.7 ms of a frame.

| Scene                                           | FPS | Work, middle | Work, 95 % | Draw calls, most |
| ----------------------------------------------- | --- | ------------ | ---------- | ---------------- |
| Walking                                         | 60  | 1.0 ms       | 1.4 ms     | 34               |
| Crescent Strike                                 | 60  | 1.1 ms       | 1.6 ms     | 40               |
| Walking with both auras                         | 60  | 1.1 ms       | 1.4 ms     | 39               |
| Walking, processor 4× slower                    | 60  | 3.3 ms       | 4.5 ms     | 38               |
| Strike, processor 4× slower                     | 60  | 3.8 ms       | 5.7 ms     | 40               |
| Both auras, processor 4× slower                 | 58  | 3.5 ms       | 6.8 ms     | 39               |
| Acolyte, two big skills, processor 4× slower    | 56  | 4.1 ms       | 7.0 ms     | 56               |
| Scout, two big skills, processor 4× slower      | 57  | 4.2 ms       | 7.4 ms     | 68               |
| Apprentice, two big skills, processor 4× slower | 60  | 3.3 ms       | 4.6 ms     | 65               |
| Swiftblade, two big skills, processor 4× slower | 59  | 3.7 ms       | 6.5 ms     | 47               |
| Twinfang, two big skills, processor 4× slower   | 59  | 3.6 ms       | 6.0 ms     | 61               |
| Duskblade, two big skills, processor 4× slower  | 60  | 3.5 ms       | 5.4 ms     | 59               |
| Stillfist, two big skills, processor 4× slower  | 60  | 3.5 ms       | 5.6 ms     | 48               |
| Starsage, two big skills, processor 4× slower   | 54  | 4.3 ms       | 7.4 ms     | 68               |
| Dawnkeeper, two big skills, processor 4× slower | 51  | 4.7 ms       | 8.7 ms     | 60               |

This does not measure a real phone's graphics chip.

### Many players

Measured when there were four Callings. All on one map, of all of them, walking, attacking and using their skills. The clients and the server were on the same computer, so the way of the
messages costs nothing here. A step must be done in 16.7 ms.

| Players | Server step, middle | Server step, 99 % | Sent to each, uncompressed |
| ------- | ------------------- | ----------------- | -------------------------- |
| 10      | 0.15 ms             | 1.1 ms            | 27 KB/s                    |
| 30      | 0.21 ms             | 3.5 ms            | 55 KB/s                    |

A browser at the size of an iPhone 14 held sideways, with 20 others in different hair and colours around: 60 FPS,
95 % of the frames in 16.7 ms.

## By hand, on a real phone

1. Open the page, turn the phone both ways, play for five minutes. Is the text readable, and do thumbs reach
   the buttons?
2. Is there sound after the first tap, and does it stop when the page is in the background?
3. Open Gear, change everything, turn the hero, and fight in it.
4. Set effects to "Low" and "Reduced motion" on, and use Crescent Strike.

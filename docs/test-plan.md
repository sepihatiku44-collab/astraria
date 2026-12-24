# Test plan

`npm run check` and the browser tests run in CI for every push. Results below are from 2026-12-24.

## What is checked

| Part               | How                                                                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Rules              | Unit tests: walking, collision, attacks, cooldowns, monsters, buffs, defeat, gear, layers                                    |
| Content            | Unit tests: schemas, the map can be walked, the start is safe                                                                |
| Pictures           | Unit tests: every clip, direction and frame exists, for every layer of every gear                                            |
| Secrets            | `npm run check:secrets`, and the build stops at secret `VITE_` values                                                        |
| The game in a page | Browser tests: title, walking, talking, gear, fighting, skill, buff, auras, defeat, pause, settings, turning the phone, keys |
| Speed              | `npm run measure`                                                                                                            |

The browser tests play with keys on a desktop size, and with fingers on three phone sizes: iPhone 14
sideways and upright, Pixel 7 sideways.

## Results

| Check                                            | Result         |
| ------------------------------------------------ | -------------- |
| Types, lint, format, secrets, unit tests, build  | PASS           |
| Browser tests, desktop (Chromium)                | PASS, 12 of 12 |
| Browser tests, three phone sizes (Chromium)      | PASS, 11 each  |
| Reduced motion, low effects                      | PASS           |
| Real iPhone, Safari, Firefox, a real cheap phone | UNVERIFIED     |
| How music and sounds sound to a person           | UNVERIFIED     |
| Many players in one place, network, saving       | does not exist |

The key test is skipped on phones: they have no keys.

## Speed

In Chromium at the size of an iPhone 14 held sideways, effects on "high", on a computer without a graphics
card. "Work" is the time that the game needs of the 16.7 ms of a frame.

| Scene                           | FPS | Work, middle | Work, 95 % | Draw calls |
| ------------------------------- | --- | ------------ | ---------- | ---------- |
| Walking                         | 60  | 0.5 ms       | 0.7 ms     | 31         |
| Crescent Strike                 | 60  | 0.5 ms       | 0.8 ms     | 34         |
| Walking with both auras         | 60  | 0.5 ms       | 0.7 ms     | 36         |
| Walking, processor 4× slower    | 60  | 1.3 ms       | 2.1 ms     | 33         |
| Strike, processor 4× slower     | 60  | 1.4 ms       | 2.4 ms     | 34         |
| Both auras, processor 4× slower | 60  | 1.3 ms       | 2.3 ms     | 36         |

This does not measure a real phone's graphics chip.

## By hand, on a real phone

1. Open the page, turn the phone both ways, play for five minutes. Is the text readable, and do thumbs reach
   the buttons?
2. Is there sound after the first tap, and does it stop when the page is in the background?
3. Open Gear, change everything, turn the hero, and fight in it.
4. Set effects to "Low" and "Reduced motion" on, and use Crescent Strike.

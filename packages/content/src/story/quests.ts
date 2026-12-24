import type { QuestDefinition } from '@astraria/shared';

const MIRA = 'warden-mira';

/** The starter quest of GAME_DESIGN.md section 9. */
export const quests: readonly QuestDefinition[] = [
  {
    id: 'road-to-asterhaven',
    version: 1,
    name: 'The Road to Asterhaven',
    steps: [
      {
        goal: 'Speak to Warden Mira',
        objective: { kind: 'talk', npcId: MIRA },
        dialogue: [
          'Halt! Oh, a traveller. Good. I am Mira, warden of this road.',
          'Asterhaven is just behind the hills, but something has woken the Mosslings.',
          'They were always shy. Now they bite. Drive five of them back, and take these potions with you.',
        ],
      },
      {
        goal: 'Defeat Mosslings',
        objective: { kind: 'defeat', enemyId: 'mossling', count: 5 },
        dialogue: [
          'Five Mosslings, no more. Follow the road to the right.',
          'Watch for the red mark above their heads. Then jump, or strike first.',
        ],
      },
      {
        goal: 'Recover the lost supplies',
        objective: {
          kind: 'interact',
          objectIds: ['supplies-1', 'supplies-2', 'supplies-3'],
        },
        dialogue: [
          'Well fought! The Mosslings also took three crates from our supply cart.',
          'They love high places. Look on the platforms, and jump twice to reach them.',
        ],
      },
      {
        goal: 'Wake the meadow waystone',
        objective: { kind: 'interact', objectIds: ['meadow-waystone'] },
        dialogue: [
          'All three crates, wonderful!',
          'There is an old waystone behind the hill. Wake it, and its light will bring you back whenever you fall.',
        ],
      },
      {
        goal: 'Defeat the Thornling Captain',
        objective: { kind: 'defeat', enemyId: 'thornling-captain', count: 1 },
        dialogue: [
          'So that is what woke them: a Thornling Captain, in the clearing behind the waystone.',
          'It is slow, but its slam can end a fight. Stay behind it when it raises its arms.',
        ],
      },
      {
        goal: 'Return to Warden Mira',
        objective: { kind: 'talk', npcId: MIRA },
        dialogue: [
          'I saw the light of the waystone from here. You really did it!',
          'A strength like yours should not sleep. Close your eyes. Can you feel it?',
          'That is your ultimate. Use it well, and the road to Asterhaven will be safe.',
        ],
      },
    ],
    rewards: {
      xp: 160,
      items: [
        { itemId: 'sunpetal-potion', quantity: 5 },
        { itemId: 'moondew-potion', quantity: 5 },
      ],
      unlocksUltimate: true,
    },
  },
];

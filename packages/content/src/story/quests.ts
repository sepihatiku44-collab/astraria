import type { QuestDefinition } from '@aetheria/shared';

/** The first two hunts of GAME_DESIGN.md section 11. The steps with a drill come later. */
export const quests: readonly QuestDefinition[] = [
  {
    id: 'field-in-trouble',
    name: 'A Field in Trouble',
    npcId: 'harbor-guide',
    objectives: [
      {
        type: 'defeat',
        text: 'Puddle Puffs in the east garden',
        monsterId: 'puddle-puff',
        count: 3,
      },
    ],
    offer: [
      'Ahoy, and welcome to Sunhaven Port! I am Pella. I greet every ship, and every sleepy traveller who falls out of one.',
      'See the glow in the middle of the square? That is a Lumen Well. Lately it flickers, and Puddle Puffs come hopping into the east garden.',
      'When one crouches, a circle shows where it will land. Step or dash out of it, then swing.',
      'Could you calm three of them down? Then I will open the garden gate for you.',
    ],
    reminder: [
      'The garden is to the east, past the lamps. Three Puddle Puffs, remember? Mind the circles!',
    ],
    done: [
      'The garden is quiet again! You swing that sword as if you had never been asleep.',
      'Take this tea, it mends you while you fight. And the gate behind the garden is open now.',
    ],
    rewards: {
      experience: 45,
      coins: 20,
      items: [{ itemId: 'clover-tea', count: 3 }],
      gearIds: [],
    },
  },
  {
    id: 'first-expedition',
    name: 'The First Expedition',
    npcId: 'harbor-guide',
    after: 'field-in-trouble',
    objectives: [
      { type: 'visit', text: 'Go through the east gate', mapId: 'clovermeadow' },
      { type: 'defeat', text: 'Mossback Boars', monsterId: 'mossback-boar', count: 3 },
      { type: 'collect', text: 'Boar Moss', itemId: 'boar-moss', count: 3 },
    ],
    offer: [
      'Behind the gate lies Clovermeadow. The miller says that the Mossback Boars have gone wild since the well began to flicker.',
      'They charge in a straight line, and nothing stops them. A red lane shows the way: stand beside it, not in it!',
      'Bring me three tufts of their moss, and I will make you something that you can only get from me.',
    ],
    reminder: [
      'Clovermeadow is behind the gate at the end of the garden. Three boars, and three tufts of moss.',
    ],
    done: [
      'Still warm! And look, a clover with four leaves in it. I knew it.',
      'There: a Clover Charm, made by me. Nobody else has one. You find it with your gear.',
    ],
    rewards: {
      experience: 130,
      coins: 60,
      items: [{ itemId: 'clover-tea', count: 3 }],
      gearIds: ['clover-charm'],
    },
  },
];

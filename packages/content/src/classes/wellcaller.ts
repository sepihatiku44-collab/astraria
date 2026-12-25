import type { ClassDefinition, HelperDefinition } from '@aetheria/shared';
import { far } from './parts';

const quiet = { sfxId: 'helper-drop' } as const;

const dropling: HelperDefinition = {
  ...{ id: 'dropling', name: 'Dropling', radius: 5, moveSpeed: 132, sees: 190, eager: true },
  attack: {
    ...{ id: 'dropling-spit', name: 'Spit', description: 'A small, proud splash.' },
    ...{ startupMs: 240, recoveryMs: 220, cooldownMs: 850 },
    ...far,
    ...{ coefficient: 0.62, maxTargets: 1, knockback: 2, light: true },
    shot: { speed: 270, range: 150, radius: 8, count: 1, spread: 0 },
    ...quiet,
  },
};
const drumToad: HelperDefinition = {
  ...{ id: 'drum-toad', name: 'Drum Toad', radius: 8, moveSpeed: 116, sees: 180, eager: true },
  attack: {
    ...{ id: 'toad-stomp', name: 'Stomp', description: 'The whole pond hears it.' },
    ...{ startupMs: 420, recoveryMs: 340, cooldownMs: 1300, reach: 54, arc: 360 },
    ...{ coefficient: 0.95, maxTargets: 6, knockback: 10, stunMs: 500, lunge: 0 },
    leap: { range: 74, beyond: -14, takesMs: 240 },
    sfxId: 'toad-stomp',
  },
};
const tidewhale: HelperDefinition = {
  ...{ id: 'tidewhale', name: 'Tidewhale', radius: 8, moveSpeed: 128, sees: 220, eager: true },
  attack: {
    ...{ id: 'whale-song', name: 'Whale Song', description: 'The sea answers.' },
    ...{ startupMs: 460, recoveryMs: 420, cooldownMs: 700 },
    ...far,
    ...{ coefficient: 1.2, maxTargets: 10, knockback: 8, stunMs: 400 },
    field: { range: 170, radius: 62, delayMs: 160, strikes: 1, everyMs: 200 },
    sfxId: 'whale-song',
  },
};

/** Prototype numbers. They will be tuned from play, see GAME_DESIGN.md sections 4 and 5. */
export const wellcaller: ClassDefinition = {
  id: 'wellcaller',
  name: 'Wellcaller',
  summary: 'Knows every spirit of the old wells by name. They come when called.',
  role: 'Calls spirits that fight',
  look: {
    ...{ face: 'face-calm', eyes: 'lagoon', skin: 'porcelain' },
    ...{ hair: 'hair-twin-tails', hairColour: 'mint' },
  },
  startGear: {
    ...{ weapon: 'dipper-staff', body: 'wellwater-robe', head: 'ripple-hat' },
    ...{ gloves: 'travel-gloves', boots: 'travel-boots' },
  },
  radius: 8,
  moveSpeed: 106,
  stats: { maxHp: 98, power: 17, defense: 4, criticalChance: 0.06 },
  basicAttack: {
    ...{ id: 'ladle-toss', name: 'Attack', description: 'A ladle of cold water, well aimed.' },
    ...{ startupMs: 180, recoveryMs: 250, cooldownMs: 0 },
    ...far,
    ...{ coefficient: 0.8, maxTargets: 1, knockback: 3, light: true },
    shot: { speed: 310, range: 185, radius: 9, count: 1, spread: 0 },
    sfxId: 'ladle-toss',
  },
  dash: {
    ...{ id: 'slip-under', name: 'Slip Under' },
    description: 'You go into a puddle and come out of the next one.',
    ...{ distance: 98, durationMs: 250, cooldownMs: 1600, sfxId: 'slip-under' },
  },
  skills: [
    {
      ...{ id: 'call-droplings', name: 'Droplings' },
      description: 'Two Droplings come for 16 seconds. They spit at everything near you.',
      ...{ startupMs: 300, recoveryMs: 220, cooldownMs: 11_000 },
      ...{ ...far, coefficient: 0, maxTargets: 0 },
      calls: { helper: dropling, count: 2, lastsMs: 16_000 },
      sfxId: 'call-droplings',
    },
    {
      ...{ id: 'call-drum-toad', name: 'Drum Toad' },
      description: 'A Drum Toad comes for 15 seconds. It jumps on monsters and stuns them.',
      ...{ startupMs: 360, recoveryMs: 240, cooldownMs: 16_000, reach: 60, arc: 360 },
      ...{ coefficient: 0.9, maxTargets: 8, knockback: 14, lunge: 0 },
      calls: { helper: drumToad, count: 1, lastsMs: 15_000 },
      sfxId: 'call-drum-toad',
    },
    {
      ...{ id: 'moonwell', name: 'Moonwell' },
      description: 'A well opens. It slows and hurts monsters, and heals friends who stand near.',
      ...{ startupMs: 320, recoveryMs: 240, cooldownMs: 12_000 },
      ...far,
      ...{ coefficient: 0.5, maxTargets: 12, light: true },
      slow: { share: 0.55, durationMs: 1000 },
      heal: { coefficient: 0.32, radius: 82 },
      field: { range: 170, radius: 76, delayMs: 240, strikes: 7, everyMs: 600 },
      sfxId: 'moonwell',
    },
    {
      ...{ id: 'overflow', name: 'Overflow' },
      description: 'Water bursts around you and every helper. They are 60% faster for 7 seconds.',
      ...{ startupMs: 280, recoveryMs: 240, cooldownMs: 9000, reach: 72, arc: 360 },
      ...{ coefficient: 1.3, maxTargets: 10, knockback: 20, lunge: 0 },
      orders: {
        range: 0,
        attack: {
          ...{ id: 'spirit-overflow', name: 'Overflow', description: 'All at once.' },
          ...{ startupMs: 140, recoveryMs: 220, cooldownMs: 0, reach: 70, arc: 360 },
          ...{ coefficient: 1.3, maxTargets: 10, knockback: 14, lunge: 0 },
          sfxId: 'splash',
        },
        hurry: { share: 1.6, durationMs: 7000 },
      },
      sfxId: 'overflow',
    },
    {
      ...{ id: 'call-tidewhale', name: 'Tidewhale' },
      description: 'The oldest spirit rises out of the ground, and stays for 12 seconds.',
      ...{ startupMs: 620, recoveryMs: 420, cooldownMs: 26_000, reach: 136, arc: 360 },
      ...{ coefficient: 2.5, maxTargets: 16, knockback: 32, stunMs: 1000, lunge: 0 },
      calls: { helper: tidewhale, count: 1, lastsMs: 12_000 },
      sfxId: 'call-tidewhale',
    },
  ],
};

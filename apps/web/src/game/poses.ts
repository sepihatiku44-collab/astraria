import {
  attackMs,
  directionOf,
  DIRECTIONS,
  type Helper,
  type Monster,
  type Player,
} from '@aetheria/game-rules';
import type { Pose } from './clip-clock';

const uses = (clip: string, ...skillIds: string[]) =>
  Object.fromEntries(skillIds.map((id) => [id, { clip, before: 2, all: 6 }]));

/** How many frames of an attack come before it hits, and how many it has. */
const ATTACK_CLIPS: Record<string, { clip: string; before: number; all: number }> = {
  'sword-swing': { clip: 'swing', before: 2, all: 6 },
  'crescent-strike': { clip: 'crescent', before: 4, all: 10 },
  'shield-bash': { clip: 'bash', before: 2, all: 6 },
  'dawn-rally': { clip: 'rally', before: 2, all: 6 },
  'lumen-nova': { clip: 'nova', before: 5, all: 9 },
  bulwark: { clip: 'brace', before: 2, all: 6 },
  // The Acolyte and the Apprentice point with a staff, or call something down
  ...uses('cast', 'glimmer', 'lumen-bolt', 'thorn-garden', 'star-dart', 'ember-orb'),
  ...uses('cast', 'arc-lightning'),
  ...uses('rally', 'mending-bloom', 'sanctuary-pulse', 'dawnfall', 'frost-ring', 'star-veil'),
  ...uses('rally', 'falling-star', 'falcon-eye'),
  ...uses('shoot', 'quick-shot', 'piercing-shot', 'feather-fan', 'falcon-rain'),
  ...uses('brace', 'snare-trap', 'dusk-mist', 'veil-of-dusk', 'still-water'),
  // Blades
  ...uses('swing', 'reed-cut', 'quiet-cut'),
  ...uses('cleave', 'broad-swing', 'millwheel', 'oath-cleave'),
  ...uses('twin', 'twin-bite', 'fang-flurry', 'cross-rend', 'whirling-fangs', 'thrown-thorns'),
  ...uses('twin', 'dance-of-embers'),
  ...uses('thrust', 'skimming-cut', 'behind-you', 'last-light', 'hundred-wings'),
  ...uses('rally', 'unbowed', 'wild-tempo'),
  // Fists and kicks, and those who point at the sky
  'open-palm': { clip: 'fists', before: 2, all: 7 },
  'willow-kicks': { clip: 'fists', before: 2, all: 7 },
  ...uses('thrust', 'stonebreaker', 'thousand-palms'),
  ...uses('brace', 'still-breath'),
  'temple-bell': { clip: 'nova', before: 5, all: 9 },
  ...uses('cast', 'star-seed', 'three-comets', 'deep-well', 'thunderhead'),
  ...uses('cast', 'wick-light', 'halo-toss', 'telling-light'),
  ...uses('rally', 'star-chart', 'nine-stars', 'feather-ward', 'morning-hymn', 'second-morning'),
  ...uses('cast', 'ladle-toss', 'moonwell', 'call-drum-toad', 'hedgehog-roll'),
  ...uses('rally', 'call-droplings', 'call-tidewhale', 'honey-treat', 'kites-above'),
  ...uses('shoot', 'acorn-shot'),
  ...uses('thrust', 'fetch'),
  overflow: { clip: 'nova', before: 5, all: 9 },
  'wild-heart': { clip: 'nova', before: 5, all: 9 },
  'three-swallows': { clip: 'crescent', before: 4, all: 10 },
  crosswind: { clip: 'crescent', before: 4, all: 10 },
  'falling-gate': { clip: 'nova', before: 5, all: 9 },
  'last-verdict': { clip: 'nova', before: 5, all: 9 },
};
type Still = readonly [clip: string, frame: number];
/**
 * The pictures of a combo, one for each blow, again and again. turns: how far each blow turns them.
 * ends: how they stand afterwards, when the clip of the attack does not end by itself.
 */
const BLOWS: Record<string, { frames: readonly Still[]; turns?: number; ends?: Still }> = {
  'open-palm': {
    frames: [
      ['fists', 2],
      ['fists', 3],
      ['fists', 4],
    ],
    ends: ['fists', 6],
  },
  'willow-kicks': {
    frames: [
      ['fists', 4],
      ['fists', 5],
    ],
    ...{ turns: 3, ends: ['fists', 6] },
  },
  'thousand-palms': {
    frames: [
      ['fists', 2],
      ['fists', 3],
    ],
    ends: ['fists', 3],
  },
  'skimming-cut': { frames: [['thrust', 2]] },
  'three-swallows': {
    frames: [
      ['crescent', 5],
      ['swing', 1],
      ['crescent', 6],
    ],
  },
  'hundred-wings': {
    frames: [
      ['swing', 2],
      ['thrust', 2],
      ['swing', 1],
      ['crescent', 5],
    ],
    turns: 3,
  },
  millwheel: { frames: [['cleave', 2]], turns: 8 },
  'twin-bite': {
    frames: [
      ['twin', 2],
      ['twin', 3],
    ],
  },
  'fang-flurry': {
    frames: [
      ['twin', 2],
      ['twin', 3],
    ],
  },
  'dance-of-embers': {
    frames: [
      ['twin', 2],
      ['twin', 3],
    ],
    turns: 5,
  },
};
const DASH_FRAME_MS = 80;
const DEFEATED_FRAME_MS = 140;

const last = (count: number, frame: number) => Math.min(count - 1, Math.max(0, Math.floor(frame)));

export function playerPose({ facing, attack, dash, walking, hurtMs, defeatedMs }: Player): Pose {
  const direction = directionOf(facing);
  const pose = (clip: string, frame: number | null): Pose => ({ clip, direction, frame });
  if (defeatedMs !== null) return pose('defeated', last(4, defeatedMs / DEFEATED_FRAME_MS));
  if (dash) return pose('dash', last(3, dash.ageMs / DASH_FRAME_MS));
  if (attack) {
    const { startupMs } = attack.skill;
    const { clip, before, all } = ATTACK_CLIPS[attack.skill.id] ?? {
      clip: 'swing',
      before: 2,
      all: 6,
    };
    const { combo } = attack.skill;
    const blows = BLOWS[attack.skill.id];
    const since = attack.ageMs - startupMs;
    const comboMs = combo ? combo.strikes * combo.everyMs : 0;
    if (combo && blows && since >= 0 && since < comboMs) {
      const blow = since / combo.everyMs;
      const [picture, frame] = blows.frames[Math.floor(blow) % blows.frames.length] ?? [
        clip,
        before,
      ];
      // Who spins looks to all sides, one after the other
      const steps = Math.floor(blow * (blows.turns ?? 0));
      const turned = DIRECTIONS[(DIRECTIONS.indexOf(direction) + steps) % DIRECTIONS.length];
      return { clip: picture, direction: turned ?? direction, frame };
    }
    if (attack.ageMs < startupMs) {
      return pose(clip, last(before, (attack.ageMs / startupMs) * before));
    }
    if (blows?.ends) return pose(...blows.ends);
    const share = (since - comboMs) / Math.max(1, attackMs(attack.skill) - startupMs - comboMs);
    return pose(clip, before + last(all - before, share * (all - before)));
  }
  if (hurtMs > 0) return pose('hurt', 0);
  return pose(walking ? 'walk' : 'idle', null);
}

const GALLOP_FRAME_MS = 60;
const MELT_FRAMES = 5;
const MELT_FRAME_MS = 70;
/** After this a defeated monster is gone. */
export const MELT_MS = MELT_FRAMES * MELT_FRAME_MS;

export function monsterPose({ definition, facing, state, stateMs }: Monster): Pose {
  const direction = directionOf(facing);
  const pose = (clip: string, frame: number | null): Pose => ({ clip, direction, frame });
  switch (state) {
    case 'idle':
    case 'alert':
      return pose('idle', null);
    case 'patrol':
    case 'chase':
    case 'return':
      return pose('hop', null);
    case 'windup':
      return pose('windup', last(4, (stateMs / definition.attack.windupMs) * 4));
    case 'strike': {
      const { kind, strikeMs } = definition.attack;
      if (kind === 'charge') return pose('leap', Math.floor(stateMs / GALLOP_FRAME_MS) % 4);
      return pose('leap', stateMs < strikeMs / 2 ? 0 : 1);
    }
    case 'recover':
      // Flat from the landing, then slowly round again
      return stateMs < 160 ? pose('windup', 3) : pose('idle', null);
    case 'stunned':
      return pose('hurt', 0);
    case 'dead':
      return pose('defeated', last(MELT_FRAMES, stateMs / MELT_FRAME_MS));
  }
}

/** How high above the ground a leaping monster is drawn. */
export function leapHeight({ state, stateMs, definition }: Monster): number {
  if (state === 'alert') return 9 * Math.sin(Math.PI * Math.min(1, stateMs / 260));
  if (state !== 'strike' || definition.attack.kind !== 'leap') return 0;
  return 30 * Math.sin(Math.PI * Math.min(1, stateMs / definition.attack.strikeMs));
}

/** A strike of a helper has 6 frames, half of them before the blow. */
const HELPER_STRIKE = 6;

export function helperPose({ facing, attack, walking }: Helper): Pose {
  const direction = directionOf(facing);
  if (!attack) return { clip: walking ? 'hop' : 'idle', direction, frame: null };
  const { startupMs, recoveryMs } = attack.skill;
  const { ageMs } = attack;
  const half = HELPER_STRIKE / 2;
  const frame =
    ageMs < startupMs
      ? last(half, (ageMs / startupMs) * half)
      : half + last(half, ((ageMs - startupMs) / recoveryMs) * half);
  return { clip: 'strike', direction, frame };
}

/** How high above the ground a helper is drawn that jumps at something. */
export function pounceHeight({ attack }: Helper): number {
  const { leap, startupMs = 0 } = attack?.skill ?? {};
  if (!attack || !leap || attack.ageMs >= startupMs) return 0;
  const share = (attack.ageMs - startupMs + leap.takesMs) / leap.takesMs;
  return share <= 0 ? 0 : 30 * Math.sin(Math.PI * share);
}

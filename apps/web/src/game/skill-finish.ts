import { startContent } from '@aetheria/content';
import { attacksOf, type Point } from '@aetheria/game-rules';
import type { Blow } from './blade-effects';
import type { Brush } from './calling-effects';
import { DEPTH, standingDepth } from './depth';
import type { MoteShape } from './vfx/motes';

const SQUASH = 0.74;
const CHEST = -22;

export type Tone = 'ember' | 'sun' | 'sea' | 'leaf' | 'dusk' | 'rose' | 'night';
/**
 * cut = a blade ahead, blast = the ground ahead, ring = the ground all around, air = nothing on the
 * ground. Healing and protection are not here: they need no blow.
 */
type Way = 'cut' | 'blast' | 'ring' | 'air';
/** weight: 1 = often, 2 = a skill, 3 = the last skill of a Calling. */
export interface Finish {
  tone: Tone;
  way: Way;
  weight: 1 | 2 | 3;
}

const finish = (tone: Tone, way: Way, weight: Finish['weight'], ...ids: string[]) =>
  ids.map((id) => [id, { tone, way, weight }] as const);

export const FINISHES: Readonly<Record<string, Finish>> = Object.fromEntries([
  // Squire
  ...finish('leaf', 'cut', 1, 'sword-swing'),
  ...finish('leaf', 'cut', 2, 'crescent-strike'),
  ...finish('sun', 'blast', 2, 'shield-bash'),
  ...finish('leaf', 'ring', 3, 'lumen-nova'),
  // Acolyte
  ...finish('rose', 'air', 1, 'glimmer'),
  ...finish('rose', 'air', 2, 'lumen-bolt', 'thorn-garden'),
  ...finish('rose', 'ring', 2, 'sanctuary-pulse'),
  ...finish('sun', 'air', 3, 'dawnfall'),
  // Scout
  ...finish('leaf', 'air', 1, 'quick-shot'),
  ...finish('leaf', 'air', 2, 'piercing-shot', 'feather-fan', 'snare-trap'),
  ...finish('leaf', 'air', 3, 'falcon-rain'),
  // Apprentice
  ...finish('dusk', 'air', 1, 'star-dart'),
  ...finish('ember', 'air', 2, 'ember-orb'),
  ...finish('sea', 'air', 2, 'arc-lightning'),
  ...finish('sea', 'ring', 2, 'frost-ring'),
  ...finish('ember', 'air', 3, 'falling-star'),
  // Swiftblade
  ...finish('sea', 'cut', 1, 'reed-cut'),
  ...finish('sea', 'cut', 2, 'skimming-cut', 'three-swallows', 'crosswind'),
  ...finish('sea', 'cut', 3, 'hundred-wings'),
  // Banneret
  ...finish('sun', 'cut', 1, 'broad-swing'),
  ...finish('sun', 'cut', 2, 'oath-cleave'),
  ...finish('sun', 'ring', 2, 'millwheel'),
  ...finish('sun', 'blast', 2, 'falling-gate'),
  ...finish('sun', 'blast', 3, 'last-verdict'),
  // Twinfang
  ...finish('ember', 'cut', 1, 'twin-bite'),
  ...finish('ember', 'cut', 2, 'fang-flurry', 'cross-rend'),
  ...finish('ember', 'ring', 2, 'whirling-fangs'),
  ...finish('ember', 'ring', 3, 'dance-of-embers'),
  // Duskblade
  ...finish('dusk', 'cut', 1, 'quiet-cut'),
  ...finish('dusk', 'air', 2, 'thrown-thorns', 'dusk-mist'),
  ...finish('dusk', 'cut', 2, 'behind-you'),
  ...finish('dusk', 'cut', 3, 'last-light'),
  // Stillfist
  ...finish('leaf', 'cut', 1, 'open-palm'),
  ...finish('leaf', 'blast', 2, 'stonebreaker'),
  ...finish('leaf', 'ring', 2, 'willow-kicks', 'temple-bell'),
  ...finish('leaf', 'blast', 3, 'thousand-palms'),
  // Starsage
  ...finish('night', 'air', 1, 'star-seed'),
  ...finish('night', 'air', 2, 'three-comets', 'deep-well', 'thunderhead'),
  ...finish('night', 'air', 3, 'nine-stars'),
  // Dawnkeeper
  ...finish('rose', 'air', 1, 'wick-light'),
  ...finish('rose', 'air', 2, 'halo-toss', 'telling-light'),
  ...finish('sun', 'ring', 3, 'second-morning'),
  // Wellcaller, and those who come
  ...finish('sea', 'air', 1, 'ladle-toss', 'dropling-spit'),
  ...finish('sea', 'air', 2, 'moonwell', 'whale-song'),
  ...finish('sea', 'ring', 2, 'call-drum-toad', 'overflow', 'toad-stomp', 'spirit-overflow'),
  ...finish('sea', 'ring', 3, 'call-tidewhale'),
  // Beastfriend, and Bramble
  ...finish('leaf', 'air', 1, 'acorn-shot'),
  ...finish('sun', 'air', 1, 'fox-bite'),
  ...finish('leaf', 'air', 2, 'hedgehog-roll', 'kites-above'),
  ...finish('sun', 'ring', 2, 'fox-pounce'),
  ...finish('ember', 'cut', 2, 'elder-swipe'),
  ...finish('leaf', 'ring', 3, 'wild-heart'),
]);
/** [darkness, light] of the strongest blows. */
const BLOW_COLOURS: Record<Tone, readonly [number, number]> = {
  ember: [0x1c0608, 0xffd0a0],
  sun: [0x1c1006, 0xffecb8],
  sea: [0x06101c, 0xc8ecff],
  leaf: [0x04140f, 0xd0ffe4],
  dusk: [0x10061c, 0xe0c8ff],
  rose: [0x1c0814, 0xffe0e8],
  night: [0x06061c, 0xd0dcff],
};
const CHIPS: MoteShape = {
  ...{ spriteIds: ['chip-0', 'chip-1'], pattern: 'fountain', gravity: 520 },
  ...{ speed: [90, 260], lifeMs: [320, 620] },
};

const allSkills = startContent.heroes.flatMap(attacksOf);
/** What strikes many times leaves a small mark each time, or nobody would see who is hit. */
const strikesOften = new Set(
  allSkills.filter(({ combo, field }) => combo || field).map(({ id }) => id),
);
const lastBlow = new Map(allSkills.map(({ id, combo }) => [id, (combo?.strikes ?? 1) - 1]));

/**
 * What all blows have in common, whoever strikes: a white star for a twentieth of a second, splinters,
 * smoke in the colour of the skill that cools down, and ground that glows for a while.
 */
export class SkillFinish {
  private side = 1;

  constructor(private readonly brush: Brush) {}

  struck(skillId: string, { at: { x, y }, facing, blow }: Blow) {
    const look = FINISHES[skillId];
    if (!look || look.weight === 1) return;
    const { tone, way, weight } = look;
    const last = blow === lastBlow.get(skillId);
    const { after, group } = this.brush;
    if (last && weight === 3 && way !== 'air') {
      this.darken(tone);
      if (way !== 'ring') this.cutThrough(tone, x + facing.x * 40, y + facing.y * 30 + CHEST);
    }
    if (way === 'air') return;
    // Smoke comes when the light goes. A combo leaves a little each time, and most of it at the end
    if (!last) {
      if (blow % 2 === 0)
        after(60, () => this.smoke(tone, x + facing.x * 26, y + facing.y * 20, 0.6));
      return;
    }
    const far = way === 'ring' ? 0 : way === 'blast' ? 40 : 44;
    const middle = { x: x + facing.x * far, y: y + facing.y * far * SQUASH };
    if (way !== 'cut' || weight === 3) {
      this.scorch(tone, middle, weight === 3 ? 1.15 : 0.8);
      group(CHIPS, weight * 5, middle.x, middle.y - 4);
    }
    const many = weight === 3 ? 6 : 3;
    const start = Math.atan2(facing.y, facing.x);
    for (let n = 0; n < many; n++) {
      const turn =
        way === 'cut' ? start + ((n + 0.5) / many - 0.5) * 2 : ((n + 0.3) / many) * Math.PI * 2;
      const out = way === 'cut' ? 58 : way === 'blast' ? 30 : 74;
      const from = way === 'cut' ? { x, y } : middle;
      after(90 + n * 26, () =>
        this.smoke(
          tone,
          from.x + Math.cos(turn) * out,
          from.y + Math.sin(turn) * out * SQUASH,
          0.7 + (n % 3) * 0.16,
        ),
      );
    }
  }

  hit(skillId: string, { x, y }: Point, critical: boolean) {
    const look = FINISHES[skillId];
    if (!look) return;
    const { tone, weight } = look;
    const often = strikesOften.has(skillId);
    const scale = often ? 0.4 : ([0.42, 0.66, 0.9][weight - 1] ?? 0.6);
    this.brush.effects.sprites.play({
      ...{ spriteId: `contact-${tone}`, x, y: y - 12, scale: critical ? scale * 1.3 : scale },
      ...{ depth: DEPTH.effect, additive: false },
    });
    if (critical && !often) this.cutThrough(tone, x, y - 12);
    if (often || weight === 1) return;
    this.brush.group(CHIPS, critical ? 6 : 3, x, y - 4);
    this.brush.after(80, () => this.smoke(tone, x, y - 6, 0.55));
  }

  /** What flew has come to its end. */
  burst(skillId: string, { x, y }: Point) {
    const look = FINISHES[skillId];
    if (!look || look.weight === 1) return;
    this.scorch(look.tone, { x, y }, 0.7);
    this.brush.group(CHIPS, 7, x, y - 4);
    for (const [n, dx] of [-20, 18, 0].entries())
      this.brush.after(90 + n * 40, () => this.smoke(look.tone, x + dx, y - n * 5, 0.8));
  }

  /** One strike of something that goes on at a place. */
  fieldStruck(skillId: string, { x, y }: Point, first: boolean, radius: number) {
    const look = FINISHES[skillId];
    if (!look) return;
    const way = Math.random() * Math.PI * 2;
    const far = radius * Math.sqrt(Math.random()) * 0.85;
    const at = { x: x + Math.cos(way) * far, y: y + Math.sin(way) * far * SQUASH };
    if (look.weight === 3) this.brush.group(CHIPS, 5, at.x, at.y);
    if (look.weight === 3 && first) {
      this.darken(look.tone);
      this.scorch(look.tone, { x, y }, 1.15);
      for (let n = 0; n < 5; n++) {
        const turn = (n / 5) * Math.PI * 2 + 0.5;
        const edge = { x: x + Math.cos(turn) * 70, y: y + Math.sin(turn) * 70 * SQUASH };
        this.brush.after(140 + n * 30, () => this.smoke(look.tone, edge.x, edge.y, 0.95));
      }
    }
    this.brush.after(110, () => this.smoke(look.tone, at.x, at.y, 0.75));
  }

  private darken(tone: Tone) {
    const { effects, comfort } = this.brush;
    const { flashes, reducedMotion } = comfort();
    if (flashes && !reducedMotion) effects.screen.blow(...BLOW_COLOURS[tone]);
  }
  private smoke(tone: Tone, x: number, y: number, scale: number) {
    const { effects } = this.brush;
    if (!effects.hasRoom) return;
    effects.sprites.play({
      ...{ spriteId: `smoke-${tone}`, x, y, scale, alpha: 0.86 },
      ...{ depth: standingDepth(y), additive: false },
      velocity: { x: 0, y: -14 },
    });
  }
  private scorch(tone: Tone, at: Point, scale: number) {
    const { effects } = this.brush;
    if (!effects.hasRoom) return;
    effects.sprites.play({
      ...{ spriteId: `scorch-${tone}`, ...at, scale, alpha: 0.6 },
      ...{ depth: DEPTH.groundLight, additive: false },
    });
  }
  private cutThrough(tone: Tone, x: number, y: number) {
    if (this.brush.comfort().reducedMotion) return;
    this.side = -this.side;
    this.brush.effects.sprites.play({
      ...{ spriteId: `slice-${tone}-${this.side > 0 ? 'down' : 'up'}`, x, y },
      ...{ depth: DEPTH.effect, additive: false },
    });
  }
}

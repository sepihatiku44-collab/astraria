import type { Point } from '@aetheria/game-rules';
import type { Comfort } from './attack-effects';
import { DEPTH, standingDepth } from './depth';
import type { Effects } from './vfx/effects';
import type { MoteShape } from './vfx/motes';

/** What the pictures of an attack are made with. */
export interface Brush {
  effects: Effects;
  comfort(): Comfort;
  shake(ms: number, pixels: number): void;
  after(ms: number, run: () => void): void;
  group(shape: MoteShape, count: number, x: number, y: number, angle?: number): void;
}

/** The middle of the body, seen from the feet. */
const CHEST = -22;
const SQUASH = 0.74;

const gather = (...spriteIds: string[]): MoteShape => ({
  ...{ spriteIds, pattern: 'gather', speed: [90, 150], lifeMs: [180, 320], gravity: 0 },
});
const spray = (...spriteIds: string[]): MoteShape => ({
  ...{ spriteIds, pattern: 'burst', speed: [60, 210], lifeMs: [260, 620], gravity: 70 },
});
const rise = (...spriteIds: string[]): MoteShape => ({
  ...{ spriteIds, pattern: 'rise', speed: [20, 70], lifeMs: [500, 1300], gravity: 0 },
});
const PETALS = ['mote-petal', 'mote-petal', 'mote-gold'];
const LEAVES = ['mote-leaf', 'mote-lumen'];
const FIRE = ['mote-ember', 'mote-gold'];
const STARS = ['mote-arcane', 'mote-gold'];
const SNOW = ['mote-drop', 'mote-storm'];

/** What gathers around somebody before each skill: signs on the ground, and small lights. */
const GATHERS: Record<string, { sigil?: string; motes: readonly string[] }> = {
  'lumen-bolt': { sigil: 'bloom-sigil', motes: PETALS },
  'mending-bloom': { sigil: 'bloom-sigil', motes: PETALS },
  'thorn-garden': { sigil: 'bloom-sigil', motes: ['mote-leaf', 'mote-petal'] },
  'sanctuary-pulse': { motes: ['mote-gold'] },
  dawnfall: { sigil: 'bloom-sigil', motes: ['mote-gold'] },
  'piercing-shot': { motes: LEAVES },
  'falcon-eye': { motes: LEAVES },
  'falcon-rain': { motes: LEAVES },
  'ember-orb': { sigil: 'ember-sigil', motes: FIRE },
  'arc-lightning': { sigil: 'arc-sigil', motes: ['mote-storm'] },
  'frost-ring': { sigil: 'frost-sigil', motes: SNOW },
  'star-veil': { motes: STARS },
  'falling-star': { sigil: 'ember-sigil', motes: STARS },
};
/** The light in which each skill hits. Others have a golden spark. */
const HITS: Record<string, { spriteId: string; motes: readonly string[] }> = {
  glimmer: { spriteId: 'hit-spark', motes: PETALS },
  'lumen-bolt': { spriteId: 'hurt-burst', motes: PETALS },
  'thorn-garden': { spriteId: 'hurt-burst', motes: ['mote-petal', 'mote-leaf'] },
  'quick-shot': { spriteId: 'hit-spark', motes: ['mote-leaf'] },
  'piercing-shot': { spriteId: 'wind-burst', motes: LEAVES },
  'snare-trap': { spriteId: 'wind-burst', motes: ['mote-leaf'] },
  'falcon-rain': { spriteId: 'hit-spark', motes: LEAVES },
  'star-dart': { spriteId: 'hit-spark', motes: STARS },
  'ember-orb': { spriteId: 'hit-spark', motes: FIRE },
  'arc-lightning': { spriteId: 'arc-impact', motes: ['mote-storm'] },
  'frost-ring': { spriteId: 'guard-spark', motes: SNOW },
  'falling-star': { spriteId: 'hit-spark', motes: FIRE },
};

/**
 * The pictures of the skills of the Acolyte, the Scout and the Apprentice. Light that is added to bright
 * grass is white: what has a colour of its own is laid over it instead (additive: false).
 */
export class CallingEffects {
  constructor(private readonly brush: Brush) {}

  /** Returns false when this is a skill of somebody else. */
  started(skillId: string, anchor: Point, startupMs: number): boolean {
    const look = GATHERS[skillId];
    if (!look) return false;
    const { effects, after, group } = this.brush;
    if (look.sigil)
      effects.sprites.play({
        ...{ spriteId: look.sigil, x: 0, y: 0, anchor, depth: DEPTH.groundLight },
        ...{ holdMs: startupMs, fadeOutMs: 200 },
      });
    for (let ms = 0; ms < startupMs - 60; ms += 34)
      after(ms, () => group(gather(...look.motes), 3, anchor.x, anchor.y + CHEST - 6));
    return true;
  }

  dashed(dashId: string, { x, y }: Point, facing: Point): boolean {
    const { effects, after, group } = this.brush;
    const looks: Record<string, { ring: string; motes: readonly string[]; far: number }> = {
      'petal-drift': { ring: 'bloom-ring', motes: PETALS, far: 84 },
      'blink-step': { ring: 'star-ring', motes: STARS, far: 98 },
    };
    const look = looks[dashId];
    if (!look) return false;
    const ring = (at: Point) =>
      effects.sprites.play({
        spriteId: look.ring,
        additive: false,
        ...at,
        depth: DEPTH.groundLight,
        scale: 0.4,
      });
    ring({ x, y });
    for (let n = 0; n <= 5; n++)
      after(n * 34, () => {
        const far = (n / 5) * look.far;
        const shape = { ...spray(...look.motes), speed: [10, 70] as const, gravity: 20 };
        group(shape, 4, x + facing.x * far, y + facing.y * far + CHEST);
      });
    after(180, () => ring({ x: x + facing.x * look.far, y: y + facing.y * look.far }));
    return true;
  }

  struck(skillId: string, { x, y }: Point, facing: Point, target: Point): boolean {
    const { effects, group } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const depth = DEPTH.effect;
    const ground = { depth: DEPTH.groundLight };
    const angle = Math.atan2(facing.y, facing.x);
    const hand = { x: x + facing.x * 20, y: y + CHEST + facing.y * 14 };
    const ahead = (...motes: string[]): MoteShape => ({ ...spray(...motes), pattern: 'ahead' });
    switch (skillId) {
      case 'glimmer':
        group(ahead(...PETALS), 3, hand.x, hand.y, angle);
        return true;
      case 'quick-shot':
        group(ahead('mote-leaf'), 2, hand.x, hand.y, angle);
        return true;
      case 'star-dart':
        group(ahead(...STARS), 3, hand.x, hand.y, angle);
        return true;
      case 'lumen-bolt':
        sprites.play({ spriteId: 'hurt-burst', ...hand, depth });
        group(ahead(...PETALS), 12, hand.x, hand.y, angle);
        return true;
      case 'ember-orb':
        sprites.play({ spriteId: 'hit-spark', ...hand, depth });
        group(ahead(...FIRE), 14, hand.x, hand.y, angle);
        if (!reducedMotion) this.brush.shake(80, 2);
        return true;
      case 'piercing-shot':
        sprites.play({ spriteId: 'wind-burst', ...hand, depth });
        sprites.play({ spriteId: 'dash-ring', x, y, ...ground });
        group(ahead(...LEAVES), 16, hand.x, hand.y, angle);
        if (flashes) screen.flash(0xc8ffd8, 0.12, 110);
        if (!reducedMotion) this.brush.shake(120, 3);
        return true;
      case 'feather-fan':
        group(ahead('mote-gold', 'mote-leaf'), 14, hand.x, hand.y, angle);
        return true;
      case 'mending-bloom':
        sprites.play({
          spriteId: 'bloom-lotus',
          additive: false,
          x,
          y: y + 12,
          depth: standingDepth(y) - 1,
        });
        sprites.play({ spriteId: 'bloom-ring', additive: false, x, y, ...ground });
        this.brush.after(140, () =>
          sprites.play({ spriteId: 'bloom-ring', additive: false, x, y, ...ground }),
        );
        for (let ms = 0; ms < 900; ms += 90)
          this.brush.after(ms, () => group(rise(...PETALS), 4, x, y - 6));
        if (flashes) screen.flash(0xffd0dc, 0.16, 240);
        return true;
      case 'sanctuary-pulse':
        sprites.play({ spriteId: 'rally-pillar', x, y: y + 4, depth, alpha: 0.45 });
        group(rise('mote-gold'), 20, x, y - 8);
        if (flashes) screen.flash(0xffe8a8, 0.14, 200);
        return true;
      case 'thorn-garden':
        sprites.play({ spriteId: 'bloom-ring', additive: false, ...target, ...ground, scale: 0.6 });
        return true;
      case 'snare-trap':
        group({ ...spray('mote-leaf'), pattern: 'fountain' }, 10, x, y);
        return true;
      case 'dawnfall':
        sprites.play({ spriteId: 'dawn-sigil', ...target, ...ground, holdMs: 380, fadeOutMs: 260 });
        for (let ms = 0; ms < 340; ms += 40)
          this.brush.after(ms, () => group(gather('mote-gold'), 4, target.x, target.y - 40));
        if (!reducedMotion) screen.dim(0x40240c, 0.26, 560);
        return true;
      case 'falling-star': {
        const [ms, way] = [620, 330];
        const speed = (way / ms) * 1000;
        sprites.play({
          ...{ spriteId: 'star-sigil', ...target, ...ground, holdMs: ms, fadeOutMs: 240 },
        });
        sprites.play({
          ...{ spriteId: 'star-fall', depth, holdMs: ms, additive: false },
          ...{ x: target.x - way, y: target.y - way, velocity: { x: speed, y: speed } },
        });
        for (let at = 60; at < ms; at += 34)
          this.brush.after(at, () => {
            const left = way * (1 - at / ms);
            group(spray(...FIRE), 3, target.x - left - 20, target.y - left - 20);
          });
        if (!reducedMotion) screen.dim(0x180c38, 0.42, ms + 260);
        return true;
      }
      case 'falcon-eye':
        sprites.play({
          ...{
            spriteId: 'falcon-up',
            additive: false,
            x,
            y: y - 58,
            depth,
            holdMs: 620,
            fadeInMs: 80,
          },
          ...{ fadeOutMs: 260, velocity: { x: 0, y: -70 } },
        });
        sprites.play({ spriteId: 'wind-ring', x, y, ...ground });
        group(rise(...LEAVES), 24, x, y - 10);
        if (flashes) screen.flash(0xc8ffd8, 0.14, 200);
        return true;
      case 'falcon-rain': {
        const [ms, way] = [420, 250];
        const speed = (way / ms) * 1000;
        sprites.play({ spriteId: 'rain-mark', ...target, ...ground, holdMs: 1400, fadeOutMs: 240 });
        sprites.play({
          ...{ spriteId: 'falcon-dive', additive: false, depth, holdMs: ms, fadeOutMs: 60 },
          ...{ x: target.x - way, y: target.y - way, velocity: { x: speed, y: speed } },
        });
        return true;
      }
      case 'frost-ring':
        this.frostRing(x, y);
        return true;
      case 'star-veil':
        sprites.play({ spriteId: 'star-ring', x, y, ...ground, scale: 0.8 });
        sprites.play({
          ...{ spriteId: 'star-rays', x, y: y + CHEST, depth, alpha: 0.6 },
          ...{ holdMs: 260, fadeOutMs: 240 },
        });
        group(rise(...STARS), 24, x, y - 10);
        if (flashes) screen.flash(0xe0c8ff, 0.14, 180);
        return true;
      case 'arc-lightning':
        sprites.play({ spriteId: 'arc-crackle', ...hand, depth, holdMs: 200, fadeOutMs: 80 });
        return true;
      default:
        return false;
    }
  }

  private frostRing(x: number, y: number) {
    const { effects, after, group } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    sprites.play({ spriteId: 'frost-flurry', x, y, depth: DEPTH.groundLight });
    // Two rings of ice, the nearer one first
    for (const [many, far, ms, kind] of [
      [6, 38, 0, 1],
      [9, 74, 70, 0],
    ] as const)
      for (let n = 0; n < many; n++) {
        const way = ((n + 0.5) / many) * Math.PI * 2;
        const [px, py] = [x + Math.cos(way) * far, y + Math.sin(way) * far * SQUASH];
        after(ms + (n % 3) * 18, () => {
          const place = { x: px, y: py, depth: standingDepth(py), additive: false };
          sprites.play({ spriteId: `frost-crystals-${kind}`, ...place });
          group(spray(...SNOW), 2, px, py - 8);
        });
      }
    if (flashes) screen.flash(0xc8f0ff, 0.18, 170);
    if (!reducedMotion) this.brush.shake(200, 4);
  }

  /** What flew has met something, or has come to its end. */
  burst(skillId: string, { x, y }: Point) {
    const { effects, after, group } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const depth = DEPTH.effect;
    const ground = { x, y, depth: DEPTH.groundLight };
    if (skillId === 'ember-orb') {
      sprites.play({ spriteId: 'ember-burst', x, y: y - 6, depth, additive: false, alpha: 0.95 });
      sprites.play({ spriteId: 'ember-ring', ...ground });
      sprites.play({ spriteId: 'ember-cracks', ...ground, scale: 0.7, fadeOutMs: 300 });
      group(spray(...FIRE), 30, x, y - 12);
      this.fires(x, y, 34, 3);
      if (flashes) screen.flash(0xffc080, 0.16, 140);
      if (!reducedMotion) this.brush.shake(200, 5);
      return;
    }
    sprites.play({ spriteId: 'lumen-bolt-burst', additive: false, x, y: y - 8, depth });
    sprites.play({ spriteId: 'bloom-ring', additive: false, ...ground, scale: 0.5 });
    group(spray(...PETALS), 24, x, y - 14);
    after(120, () => group(rise(...PETALS), 8, x, y - 6));
    if (flashes) screen.flash(0xffd0dc, 0.1, 110);
    if (!reducedMotion) this.brush.shake(110, 3);
  }

  private fires(x: number, y: number, far: number, many: number) {
    for (let n = 0; n < many; n++) {
      const way = ((n + 0.3) / many) * Math.PI * 2;
      const [px, py] = [x + Math.cos(way) * far, y + Math.sin(way) * far * SQUASH];
      this.brush.after(160 + n * 50, () =>
        this.brush.effects.sprites.play({
          ...{
            spriteId: 'ember-flames',
            additive: false,
            x: px,
            y: py,
            depth: standingDepth(py),
            alpha: 0.8,
          },
          ...{ holdMs: 700, fadeInMs: 80, fadeOutMs: 400 },
        }),
      );
    }
  }

  /** One strike of something that goes on at a place. */
  fieldStruck(skillId: string, { x, y }: Point, first: boolean, radius: number) {
    const { effects, after, group } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const depth = DEPTH.effect;
    const ground = { x, y, depth: DEPTH.groundLight };
    switch (skillId) {
      case 'thorn-garden':
        // The same roses stay for all strikes
        if (!first) return;
        sprites.play({
          ...{ spriteId: 'thorn-roses', x, y, depth: standingDepth(y + 12), additive: false },
        });
        group({ ...spray(...PETALS), pattern: 'fountain' }, 14, x, y);
        return;
      case 'snare-trap':
        sprites.play({
          ...{ spriteId: 'trap-vines', x, y, depth: standingDepth(y + 8), additive: false },
        });
        sprites.play({ spriteId: 'wind-ring', ...ground, scale: 0.6 });
        group({ ...spray(...LEAVES), pattern: 'fountain' }, 18, x, y);
        if (!reducedMotion) this.brush.shake(100, 2);
        return;
      case 'sanctuary-pulse':
        sprites.play({ spriteId: 'sanctuary-pulse', ...ground, alpha: 0.8 });
        for (let n = 0; n < 4; n++) {
          const way = Math.random() * Math.PI * 2;
          const far = radius * (0.3 + Math.random() * 0.6);
          group(rise('mote-gold'), 2, x + Math.cos(way) * far, y + Math.sin(way) * far * SQUASH);
        }
        return;
      case 'dawnfall':
        sprites.play({ spriteId: 'dawn-cracks', ...ground, fadeOutMs: 300 });
        sprites.play({ spriteId: 'rally-ring', ...ground, scale: 1.2 });
        for (let n = 0; n < 6; n++) {
          const way = (n / 5) * Math.PI * 2 + 0.4;
          const far = n === 5 ? 0 : 54;
          const [px, py] = [x + Math.cos(way) * far, y + Math.sin(way) * far * SQUASH];
          after(n === 5 ? 0 : 40 + n * 34, () => {
            const place = { x: px, y: py, depth: standingDepth(py), alpha: n === 5 ? 0.85 : 0.6 };
            sprites.play({ spriteId: 'dawn-pillar', ...place });
            group(rise('mote-gold', 'mote-petal'), 6, px, py - 4);
          });
        }
        group(spray('mote-gold'), 30, x, y - 12);
        if (flashes) screen.flash(0xfff0c0, 0.24, 240);
        if (!reducedMotion) this.brush.shake(300, 6);
        return;
      case 'falling-star':
        sprites.play({ spriteId: 'star-burst', x, y: y - 4, depth, additive: false });
        sprites.play({ spriteId: 'star-ring', ...ground });
        sprites.play({ spriteId: 'ember-cracks', ...ground, fadeOutMs: 400 });
        after(110, () => sprites.play({ spriteId: 'ember-ring', ...ground, scale: 1.3 }));
        group(spray(...FIRE, 'mote-arcane'), 48, x, y - 16);
        this.fires(x, y, 58, 6);
        if (flashes) screen.flash(0xffd8a0, 0.28, 260);
        if (!reducedMotion) this.brush.shake(380, 8);
        return;
      case 'falcon-rain':
        for (let n = 0; n < 5; n++) {
          const way = Math.random() * Math.PI * 2;
          const far = radius * Math.sqrt(Math.random()) * 0.9;
          const [px, py] = [x + Math.cos(way) * far, y + Math.sin(way) * far * SQUASH];
          const speed = 1300;
          sprites.play({
            ...{
              spriteId: 'rain-arrow',
              additive: false,
              depth: standingDepth(py),
              holdMs: 120 + n * 18,
            },
            ...{ x: px - 26 - n * 4, y: py - 20 - (speed * (120 + n * 18)) / 1000 },
            velocity: { x: 180, y: speed },
          });
          after(120 + n * 18, () => {
            sprites.play({ spriteId: 'hit-spark', x: px, y: py - 4, depth });
            group({ ...spray(...LEAVES), pattern: 'fountain' }, 3, px, py);
          });
        }
        if (!reducedMotion) this.brush.shake(70, 2);
    }
  }

  healed({ x, y }: Point, amount: number | null) {
    const { effects, group } = this.brush;
    effects.sprites.play({
      ...{
        spriteId: 'heal-light',
        x,
        y: y + 4,
        depth: standingDepth(y) + 1,
        alpha: 0.6,
      },
    });
    group(rise(...PETALS), 6, x, y - 8);
    if (amount !== null) effects.numbers.add(amount, x, y - 64, 'digit-heal');
  }

  /** Returns false when this hit looks like all others. */
  hit(skillId: string, { x, y }: Point): boolean {
    const look = HITS[skillId];
    if (!look) return false;
    const { effects, group } = this.brush;
    effects.sprites.play({ spriteId: look.spriteId, x, y: y - 10, depth: DEPTH.effect });
    group(spray(...look.motes), 7, x, y - 10);
    return true;
  }
}

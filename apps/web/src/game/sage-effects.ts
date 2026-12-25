import { directionOf, type Point } from '@aetheria/game-rules';
import type { Blow } from './blade-effects';
import type { Brush } from './calling-effects';
import { DEPTH, standingDepth } from './depth';
import { gather, rise, spray } from './vfx/motes';

/** The middle of the body, seen from the feet. */
const CHEST = -22;
const SQUASH = 0.74;

const BREATH = ['mote-lumen', 'mote-leaf'];
const STARS = ['mote-storm', 'mote-gold'];
const FEATHERS = ['mote-petal', 'mote-gold'];
const GOLD = ['mote-gold'];

/** What gathers around somebody before each skill: signs on the ground, and small lights. */
const GATHERS: Record<string, { sigil?: string; motes: readonly string[]; dim?: number }> = {
  stonebreaker: { motes: BREATH },
  'still-breath': { sigil: 'jade-sigil', motes: BREATH },
  'temple-bell': { sigil: 'jade-sigil', motes: BREATH },
  'thousand-palms': { sigil: 'jade-sigil', motes: BREATH, dim: 0x042420 },
  'three-comets': { sigil: 'astral-sigil', motes: STARS },
  'deep-well': { sigil: 'astral-sigil', motes: STARS },
  thunderhead: { sigil: 'astral-sigil', motes: STARS },
  'star-chart': { sigil: 'astral-sigil', motes: STARS },
  'nine-stars': { sigil: 'astral-sigil', motes: STARS, dim: 0x060630 },
  'halo-toss': { motes: FEATHERS },
  'feather-ward': { sigil: 'pearl-sigil', motes: FEATHERS },
  'morning-hymn': { sigil: 'pearl-sigil', motes: GOLD },
  'telling-light': { sigil: 'pearl-sigil', motes: FEATHERS },
  'second-morning': { sigil: 'pearl-sigil', motes: GOLD, dim: 0x2c1430 },
};
/** The light in which each skill hits. */
const HITS: Record<string, { spriteId: string; motes: readonly string[] }> = {
  'open-palm': { spriteId: 'jade-spark', motes: BREATH },
  stonebreaker: { spriteId: 'jade-spark', motes: BREATH },
  'willow-kicks': { spriteId: 'jade-spark', motes: BREATH },
  'temple-bell': { spriteId: 'jade-spark', motes: BREATH },
  'thousand-palms': { spriteId: 'jade-spark', motes: BREATH },
  'star-seed': { spriteId: 'astral-spark', motes: STARS },
  'three-comets': { spriteId: 'astral-spark', motes: STARS },
  'deep-well': { spriteId: 'astral-spark', motes: STARS },
  thunderhead: { spriteId: 'astral-spark', motes: STARS },
  'nine-stars': { spriteId: 'astral-spark', motes: STARS },
  'wick-light': { spriteId: 'pearl-spark', motes: FEATHERS },
  'halo-toss': { spriteId: 'pearl-spark', motes: FEATHERS },
  'telling-light': { spriteId: 'pearl-spark', motes: FEATHERS },
  'second-morning': { spriteId: 'pearl-spark', motes: GOLD },
};
const DASHES: Record<string, { ring: string; motes: readonly string[]; far: number }> = {
  'reed-bend': { ring: 'jade-ring', motes: BREATH, far: 98 },
  'folded-sky': { ring: 'astral-ring', motes: STARS, far: 112 },
  'lantern-glide': { ring: 'pearl-ring', motes: FEATHERS, far: 92 },
};
/** Where the nine stars come down: how far from the middle, as a share of the field. */
const STAR_PLACES = [
  ...[[0, 0] as const, [0.62, -0.2] as const, [-0.55, 0.3] as const, [0.1, 0.66] as const],
  ...[[-0.35, -0.6] as const, [0.7, 0.36] as const, [-0.78, -0.1] as const],
  ...[[0.3, -0.7] as const, [0, 0.1] as const],
];
const STAR_FALLS_MS = 240;

/**
 * The pictures of the Stillfist, the Starsage and the Dawnkeeper. What has a colour of its own is laid
 * over the ground (additive: false): added light turns white on bright grass.
 */
export class SageEffects {
  /** How many of the nine stars have come down, for each place where they do. */
  private readonly fallen = new Map<string, number>();

  constructor(private readonly brush: Brush) {}

  /** Returns false when this is a skill of somebody else. */
  started(skillId: string, anchor: Point, startupMs: number): boolean {
    const look = GATHERS[skillId];
    if (!look) return false;
    const { effects, after, group, comfort } = this.brush;
    if (look.sigil)
      effects.sprites.play({
        ...{ spriteId: look.sigil, x: 0, y: 0, anchor, depth: DEPTH.groundLight },
        ...{ holdMs: startupMs, fadeOutMs: 200, additive: false },
      });
    if (look.dim !== undefined && !comfort().reducedMotion)
      effects.screen.dim(look.dim, 0.4, startupMs + 420);
    for (let ms = 0; ms < startupMs - 60; ms += 34)
      after(ms, () => group(gather(...look.motes), 3, anchor.x, anchor.y + CHEST - 6));
    return true;
  }

  dashed(dashId: string, { x, y }: Point, facing: Point): boolean {
    const look = DASHES[dashId];
    if (!look) return false;
    const { effects, after, group } = this.brush;
    const ring = (at: Point) =>
      effects.sprites.play({
        ...{ spriteId: look.ring, ...at, scale: 0.35 },
        ...{ depth: DEPTH.groundLight, additive: false },
      });
    ring({ x, y });
    for (let n = 0; n <= 5; n++)
      after(n * 34, () => {
        const far = (n / 5) * look.far;
        const shape = { ...spray(...look.motes), speed: [10, 70] as const, gravity: 20 };
        group(shape, 4, x + facing.x * far, y + facing.y * far + CHEST);
      });
    if (dashId === 'folded-sky')
      after(180, () => ring({ x: x + facing.x * look.far, y: y + facing.y * look.far }));
    return true;
  }

  struck(skillId: string, one: Blow & { target: Point }): boolean {
    const {
      at: { x, y },
      facing,
      anchor,
      blow,
      target,
    } = one;
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const direction = directionOf(facing);
    const angle = Math.atan2(facing.y, facing.x);
    const middle = y + CHEST + 5;
    const depth = DEPTH.effect;
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    const light = (spriteId: string, more = {}) =>
      sprites.play({ spriteId, x, y: middle, depth, additive: false, ...more });
    const ahead = (motes: readonly string[], many: number, far = 26) =>
      group(
        { ...spray(...motes), pattern: 'ahead' },
        many,
        ...([x + facing.x * far, middle + facing.y * far * SQUASH, angle] as const),
      );
    switch (skillId) {
      // Stillfist
      case 'open-palm':
        if (blow === 2) light(`kick-arc-${direction}`);
        else light(`palm-gust-${direction}`);
        ahead(BREATH, 3);
        return true;
      case 'stonebreaker': {
        const place = { x: x + facing.x * 34, y: middle + facing.y * 26 };
        light(`palm-gust-${direction}`, { scale: 1.6 });
        light('jade-burst', { ...place, scale: 0.7 });
        sprites.play({
          ...{ spriteId: 'jade-cracks', ...ground, scale: 0.7, fadeOutMs: 300 },
          ...{ x: place.x, y: y + facing.y * 30 },
        });
        sprites.play({ spriteId: 'jade-ring', ...ground, scale: 0.6 });
        ahead(BREATH, 22);
        if (flashes) screen.flash(0xc0ffe0, 0.16, 120);
        if (!reducedMotion) shake(200, 5);
        return true;
      }
      case 'willow-kicks':
        if (blow === 0)
          sprites.play({
            ...{ spriteId: 'willow-wheel', x: 0, y: CHEST + 8, anchor, additive: false },
            ...{ depth, holdMs: 600, fadeInMs: 50, fadeOutMs: 160 },
          });
        if (blow % 2 === 0)
          sprites.play({ spriteId: 'jade-ring', ...ground, scale: 0.6, alpha: 0.7 });
        group(spray(...BREATH), 7, x, middle);
        if (!reducedMotion) shake(70, 2);
        return true;
      case 'still-breath':
        for (const ms of [0, 200, 400])
          after(ms, () => sprites.play({ spriteId: 'jade-ring', ...ground, scale: 0.55 }));
        for (let ms = 0; ms < 700; ms += 80) after(ms, () => group(rise(...BREATH), 4, x, y - 6));
        if (flashes) screen.flash(0xc0ffe0, 0.12, 260);
        return true;
      case 'temple-bell':
        light('temple-bell', { y: y + 10, depth: standingDepth(y) + 1, alpha: 0.85 });
        for (const [ms, scale] of [
          [0, 0.95],
          [150, 0.8],
          [320, 0.95],
          [520, 0.7],
        ] as const)
          after(ms, () => sprites.play({ spriteId: 'jade-ring', ...ground, scale }));
        sprites.play({ spriteId: 'jade-cracks', ...ground, fadeOutMs: 400 });
        group(spray(...BREATH, 'mote-gold'), 34, x, y - 14);
        if (flashes) screen.flash(0xd0ffe8, 0.2, 220);
        if (!reducedMotion) shake(420, 5);
        return true;
      case 'thousand-palms':
        this.palms(x, middle, facing, blow);
        return true;
      // Starsage
      case 'star-seed':
        ahead(STARS, 4);
        return true;
      case 'three-comets':
        light('astral-spark', { x: x + facing.x * 20, y: middle + facing.y * 14 });
        sprites.play({ spriteId: 'astral-ring', ...ground, scale: 0.6 });
        ahead(STARS, 16);
        if (!reducedMotion) shake(110, 3);
        return true;
      case 'deep-well':
        sprites.play({ spriteId: 'astral-ring', ...ground, ...target });
        return true;
      case 'thunderhead':
        light('storm-cloud', {
          ...{ x: target.x, y: target.y - 158, alpha: 0.72 },
          ...{ holdMs: 4900, fadeInMs: 320, fadeOutMs: 420 },
        });
        sprites.play({ spriteId: 'astral-ring', ...ground, ...target });
        if (!reducedMotion) screen.dim(0x0a1040, 0.24, 900);
        return true;
      case 'star-chart':
        for (const ms of [0, 140])
          after(ms, () => sprites.play({ spriteId: 'astral-ring', ...ground, scale: 0.8 }));
        group(rise(...STARS), 30, x, y - 8);
        if (flashes) screen.flash(0xc8d8ff, 0.16, 220);
        return true;
      case 'nine-stars':
        sprites.play({
          ...{ spriteId: 'night-sigil', ...ground, ...target, holdMs: 700, fadeOutMs: 400 },
        });
        after(700 - STAR_FALLS_MS, () => this.star(target, 0));
        if (!reducedMotion) screen.dim(0x060630, 0.36, 2600);
        return true;
      // Dawnkeeper
      case 'wick-light':
        ahead(FEATHERS, 3);
        return true;
      case 'halo-toss':
        sprites.play({ spriteId: 'pearl-ring', ...ground, scale: 0.4 });
        ahead(FEATHERS, 14);
        return true;
      case 'feather-ward':
      case 'morning-hymn':
        sprites.play({ spriteId: 'pearl-ring', ...ground });
        after(140, () => sprites.play({ spriteId: 'pearl-ring', ...ground, alpha: 0.6 }));
        this.blessed(skillId, { x, y });
        if (flashes) screen.flash(0xfff0e0, 0.18, 240);
        return true;
      case 'telling-light':
        sprites.play({ spriteId: 'pearl-ring', ...ground, ...target, scale: 0.6 });
        return true;
      case 'second-morning': {
        const behind = { x, depth: standingDepth(y) - 2, additive: false };
        sprites.play({ spriteId: 'sunrise', ...behind, y: y + 4 });
        sprites.play({ spriteId: 'wings-open', ...behind, y: y + 6, depth: behind.depth + 1 });
        for (const [ms, scale] of [
          [0, 1],
          [130, 1],
          [300, 0.8],
        ] as const)
          after(ms, () => sprites.play({ spriteId: 'pearl-ring', ...ground, scale }));
        for (let ms = 0; ms < 1000; ms += 70)
          after(ms, () => group(rise(...FEATHERS), 4, x + (Math.random() - 0.5) * 150, y));
        group(spray(...GOLD), 40, x, y - 30);
        if (flashes) screen.flash(0xfff4d8, 0.32, 340);
        if (!reducedMotion) shake(320, 6);
        return true;
      }
      default:
        return false;
    }
  }

  private palms(x: number, y: number, facing: Point, blow: number) {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const play = (spriteId: string, more: Point & { scale: number; alpha?: number }) =>
      sprites.play({ spriteId, depth: DEPTH.effect, additive: false, ...more });
    const side = { x: -facing.y, y: facing.x };
    const place = (far: number, out: number) => ({
      x: x + facing.x * far + side.x * out,
      y: y + (facing.y * far + side.y * out) * SQUASH,
    });
    if (blow < 9) {
      const at = place(34 + (blow % 3) * 12, (((blow * 5) % 7) - 3) * 9);
      play('jade-palm', { ...at, scale: 0.38 + (blow % 3) * 0.06, alpha: 0.9 });
      play(`palm-gust-${directionOf(facing)}`, { x, y, scale: 1 });
      group(spray(...BREATH), 4, at.x, at.y);
      if (!reducedMotion) shake(60, 2);
      return;
    }
    const at = place(46, 0);
    const ground = { ...at, y: at.y + 18, depth: DEPTH.groundLight, additive: false };
    play('jade-palm', { x: at.x, y: at.y - 24, scale: 1.3 });
    after(60, () => {
      play('jade-burst', { ...at, scale: 1.05, alpha: 0.75 });
      sprites.play({ spriteId: 'jade-cracks', ...ground, fadeOutMs: 400 });
      sprites.play({ spriteId: 'jade-ring', ...ground });
      group(spray(...BREATH, 'mote-gold'), 40, at.x, at.y);
    });
    if (flashes) screen.flash(0xd0ffe8, 0.24, 200);
    if (!reducedMotion) shake(320, 7);
  }

  private starPlace({ x, y }: Point, n: number): Point {
    const [dx, dy] = STAR_PLACES[n % STAR_PLACES.length] ?? [0, 0];
    return { x: x + dx * 100, y: y + dy * 100 * SQUASH };
  }
  /** It lands so long after it has begun to fall. */
  private star(middle: Point, n: number) {
    const to = this.starPlace(middle, n);
    const way = n === 8 ? 300 : 210;
    const speed = (way / STAR_FALLS_MS) * 1000;
    this.brush.effects.sprites.play({
      ...{ spriteId: 'night-star', depth: DEPTH.effect, additive: false, holdMs: STAR_FALLS_MS },
      ...{ x: to.x - way, y: to.y - way, velocity: { x: speed, y: speed } },
      scale: n === 8 ? 1.6 : 1,
    });
  }

  /** One strike of something that goes on at a place. */
  fieldStruck(skillId: string, { x, y }: Point, first: boolean, radius: number): boolean {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    const somewhere = () => {
      const way = Math.random() * Math.PI * 2;
      const far = radius * Math.sqrt(Math.random()) * 0.88;
      return { x: x + Math.cos(way) * far, y: y + Math.sin(way) * far * SQUASH };
    };
    switch (skillId) {
      case 'deep-well':
        // Everything goes to the middle
        group({ ...gather(...STARS), speed: [180, 300] }, 10, x, y);
        return true;
      case 'thunderhead':
        for (let n = 0; n < 2; n++) {
          const at = somewhere();
          const bolt = `storm-bolt-${Math.floor(Math.random() * 3)}`;
          after(n * 90, () => {
            sprites.play({ spriteId: bolt, ...at, depth: standingDepth(at.y), additive: false });
            group(spray(...STARS), 5, at.x, at.y - 4);
          });
        }
        if (flashes) screen.flash(0xc0d8ff, 0.07, 80);
        if (!reducedMotion) shake(70, 2);
        return true;
      case 'nine-stars': {
        const key = `${Math.round(x)} ${Math.round(y)}`;
        const n = first ? 0 : (this.fallen.get(key) ?? 0);
        const at = this.starPlace({ x, y }, n);
        const last = n === 8;
        sprites.play({
          ...{ spriteId: 'comet-burst', x: at.x, y: at.y - 6, scale: last ? 1.4 : 0.8 },
          ...{ depth: standingDepth(at.y), additive: false },
        });
        sprites.play({ spriteId: 'astral-ring', ...ground, ...at, scale: last ? 1.2 : 0.5 });
        group(spray(...STARS), last ? 36 : 14, at.x, at.y - 8);
        if (flashes && (last || first)) screen.flash(0xd0dcff, last ? 0.26 : 0.12, 180);
        if (!reducedMotion) shake(last ? 320 : 110, last ? 7 : 3);
        if (last) this.fallen.delete(key);
        else {
          this.fallen.set(key, n + 1);
          this.star({ x, y }, n + 1);
        }
        return true;
      }
      case 'telling-light':
        for (let n = 0; n < 3; n++) {
          const at = somewhere();
          after(n * 70, () => {
            const depth = standingDepth(at.y);
            sprites.play({ spriteId: 'pearl-pillar', ...at, depth, additive: false, alpha: 0.75 });
            group(rise(...FEATHERS), 3, at.x, at.y);
          });
        }
        return true;
      default:
        return false;
    }
  }

  /** What flew has met something, or has come to its end. */
  burst(skillId: string, { x, y }: Point): boolean {
    const { effects, group, shake } = this.brush;
    const at = { x, y: y - 8, depth: DEPTH.effect, additive: false };
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    if (skillId === 'star-seed') {
      effects.sprites.play({ spriteId: 'seed-burst', ...at, scale: 0.75 });
      group(spray(...STARS), 7, x, y - 10);
      return true;
    }
    if (skillId !== 'three-comets') return false;
    effects.sprites.play({ spriteId: 'comet-burst', ...at, scale: 0.85 });
    effects.sprites.play({ spriteId: 'astral-ring', ...ground, scale: 0.6 });
    group(spray(...STARS), 18, x, y - 12);
    if (!this.brush.comfort().reducedMotion) shake(120, 3);
    return true;
  }

  /** Somebody has got a buff that friends share. */
  blessed(buffId: string, { x, y }: Point) {
    const { effects, group } = this.brush;
    const at = { x, y: y + 6, depth: standingDepth(y) + 1, additive: false };
    if (buffId === 'feather-ward') effects.sprites.play({ spriteId: 'wings-close', ...at });
    else if (buffId === 'morning-hymn')
      effects.sprites.play({ spriteId: 'rally-pillar', ...at, additive: true, alpha: 0.4 });
    else if (buffId !== 'second-morning') return;
    group(rise(...(buffId === 'feather-ward' ? FEATHERS : GOLD)), 14, x, y - 6);
  }

  /** Returns false when this hit looks like all others. */
  hit(skillId: string, { x, y }: Point): boolean {
    const look = HITS[skillId];
    if (!look) return false;
    const { effects, group } = this.brush;
    const at = { x, y: y - 10, depth: DEPTH.effect, additive: false };
    effects.sprites.play({ spriteId: look.spriteId, ...at });
    group(spray(...look.motes), 6, x, y - 10);
    return true;
  }
}

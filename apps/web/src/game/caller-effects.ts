import { directionOf, type Point } from '@aetheria/game-rules';
import type { Blow } from './blade-effects';
import type { Brush } from './calling-effects';
import { DEPTH, standingDepth } from './depth';
import { gather, rise, spray, type MoteShape } from './vfx/motes';

/** The middle of the body, seen from the feet. */
const CHEST = -22;
const SQUASH = 0.74;

const WATER = ['mote-drop', 'mote-storm'];
const MOON = ['mote-storm', 'mote-lumen'];
const LEAVES = ['mote-leaf', 'mote-gold'];
const HONEY = ['mote-gold'];
const DROPS: MoteShape = {
  ...{ spriteIds: WATER, pattern: 'fountain', gravity: 420 },
  ...{ speed: [80, 220], lifeMs: [320, 700] },
};

/** What gathers around somebody before each skill: signs on the ground, and small lights. */
const GATHERS: Record<string, { sigil?: string; motes: readonly string[]; dim?: number }> = {
  'call-droplings': { sigil: 'brook-sigil', motes: WATER },
  'call-drum-toad': { sigil: 'brook-sigil', motes: WATER },
  moonwell: { sigil: 'brook-sigil', motes: MOON },
  overflow: { sigil: 'brook-sigil', motes: WATER },
  'call-tidewhale': { sigil: 'brook-sigil', motes: WATER, dim: 0x041c34 },
  fetch: { motes: HONEY },
  'hedgehog-roll': { motes: LEAVES },
  'honey-treat': { sigil: 'meadow-sigil', motes: HONEY },
  'kites-above': { motes: LEAVES },
  'wild-heart': { sigil: 'meadow-sigil', motes: LEAVES, dim: 0x142808 },
};
/** The light in which each attack hits, also those of the helpers. */
const HITS: Record<string, { spriteId: string; motes: readonly string[] }> = {
  ...Object.fromEntries(
    [
      ...['ladle-toss', 'dropling-spit', 'call-drum-toad', 'toad-stomp', 'moonwell', 'overflow'],
      ...['spirit-overflow', 'call-tidewhale', 'whale-song'],
    ].map((id) => [id, { spriteId: 'brook-spark', motes: WATER }]),
  ),
  ...Object.fromEntries(
    ['acorn-shot', 'hedgehog-roll', 'kites-above', 'wild-heart'].map((id) => [
      id,
      { spriteId: 'meadow-spark', motes: LEAVES },
    ]),
  ),
  ...Object.fromEntries(
    ['fox-bite', 'fox-pounce', 'elder-swipe'].map((id) => [
      id,
      { spriteId: 'bash-burst', motes: HONEY },
    ]),
  ),
};
/** What is seen when a helper comes or goes. */
const PUFFS: Record<string, { spriteId: string; scale: number; motes: MoteShape; many: number }> = {
  dropling: { spriteId: 'brook-splash', scale: 0.8, motes: DROPS, many: 8 },
  'drum-toad': { spriteId: 'brook-splash', scale: 1.1, motes: DROPS, many: 12 },
  tidewhale: { spriteId: 'brook-crown', scale: 1, motes: DROPS, many: 24 },
  'bramble-fox': { spriteId: 'meadow-ring', scale: 0.4, motes: spray(...LEAVES), many: 8 },
  'elder-bramble': { spriteId: 'meadow-burst', scale: 0.9, motes: spray(...LEAVES), many: 26 },
};
const KITE_FALLS_MS = 230;
/** Where the kites strike: how far from the middle, as a share of the field. */
const KITE_PLACES = [
  ...[[-0.3, 0.2] as const, [0.42, -0.25] as const, [0.1, 0.5] as const, [0, 0] as const],
];

/** The pictures of the Wellcaller and the Beastfriend, and of everybody who fights for them. */
export class CallerEffects {
  /** How many kites have come down, for each place where they do. */
  private readonly dived = new Map<string, number>();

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
      effects.screen.dim(look.dim, 0.38, startupMs + 420);
    for (let ms = 0; ms < startupMs - 60; ms += 34)
      after(ms, () => group(gather(...look.motes), 3, anchor.x, anchor.y + CHEST - 6));
    return true;
  }

  dashed(dashId: string, { x, y }: Point, facing: Point): boolean {
    const { effects, after, group } = this.brush;
    const on = (far: number) => ({ x: x + facing.x * far, y: y + facing.y * far });
    const play = (spriteId: string, at: Point, scale: number, depth: number) =>
      effects.sprites.play({ spriteId, ...at, scale, depth, additive: false });
    if (dashId === 'slip-under') {
      for (const [ms, far] of [
        [0, 0],
        [110, 48],
        [230, 98],
      ] as const)
        after(ms, () => {
          const at = on(far);
          const big = far === 48 ? 0.6 : 1;
          play('brook-splash', at, big, standingDepth(at.y) + 1);
          group(DROPS, far === 48 ? 4 : 9, at.x, at.y - 4);
        });
      return true;
    }
    if (dashId !== 'hare-hop') return false;
    for (const [ms, far] of [
      [0, 0],
      [120, 50],
      [230, 100],
    ] as const)
      after(ms, () => {
        const at = on(far);
        play('meadow-ring', at, 0.34, DEPTH.groundLight);
        group({ ...spray(...LEAVES), pattern: 'fountain' }, 6, at.x, at.y - 2);
      });
    return true;
  }

  struck(skillId: string, one: Blow & { target: Point }): boolean {
    const {
      at: { x, y },
      facing,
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
    const stands = (spriteId: string, at: Point, more = {}) =>
      sprites.play({ spriteId, ...at, depth: standingDepth(at.y) + 1, additive: false, ...more });
    const ahead = (motes: readonly string[], many: number) =>
      group(
        { ...spray(...motes), pattern: 'ahead' },
        many,
        ...([x + facing.x * 24, middle + facing.y * 18, angle] as const),
      );
    switch (skillId) {
      // Wellcaller
      case 'ladle-toss':
        ahead(WATER, 5);
        return true;
      case 'call-droplings':
        sprites.play({ spriteId: 'brook-ring', ...ground, scale: 0.6 });
        group(DROPS, 14, x, y - 6);
        return true;
      case 'call-drum-toad':
        stands('brook-crown', { x, y });
        sprites.play({ spriteId: 'brook-ring', ...ground });
        group(DROPS, 26, x, y - 8);
        if (!reducedMotion) shake(180, 4);
        return true;
      case 'moonwell':
        sprites.play({ spriteId: 'brook-ring', ...ground, ...target });
        stands('brook-crown', target, { scale: 1.1 });
        after(120, () => stands('moonwell-light', target, { scale: 1.3, alpha: 0.7 }));
        group(rise(...MOON), 16, target.x, target.y - 6);
        if (flashes) screen.flash(0xc0f4ff, 0.12, 200);
        return true;
      case 'overflow':
        stands('brook-crown', { x, y }, { scale: 1.1 });
        sprites.play({ spriteId: 'brook-ring', ...ground });
        for (let n = 0; n < 3; n++) {
          const way = ((n + 0.75) / 3) * Math.PI * 2;
          const at = { x: x + Math.cos(way) * 54, y: y + Math.sin(way) * 54 * SQUASH };
          after(60 + n * 26, () => stands('brook-geyser', at, { scale: 0.62 }));
        }
        group(DROPS, 34, x, y - 10);
        if (flashes) screen.flash(0xc0f4ff, 0.16, 160);
        if (!reducedMotion) shake(240, 5);
        return true;
      case 'call-tidewhale':
        this.tide(x, y);
        return true;
      // Those who come when the Wellcaller calls
      case 'dropling-spit':
        ahead(WATER, 3);
        return true;
      case 'toad-stomp':
        stands('brook-crown', { x, y }, { scale: 0.75 });
        sprites.play({ spriteId: 'brook-ring', ...ground, scale: 0.5 });
        sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
        group(DROPS, 12, x, y - 6);
        if (!reducedMotion) shake(90, 2);
        return true;
      case 'whale-song':
        for (const ms of [0, 90, 180])
          after(ms, () =>
            sprites.play({
              ...{ spriteId: 'brook-ring', x, y: y - 40, depth, additive: false },
              ...{ scale: 0.4, alpha: 0.8 },
            }),
          );
        sprites.play({
          spriteId: 'brook-sigil',
          ...ground,
          ...target,
          holdMs: 160,
          fadeOutMs: 120,
        });
        return true;
      case 'spirit-overflow':
        stands('brook-crown', { x, y }, { scale: 0.8, alpha: 0.85 });
        group(DROPS, 16, x, y - 8);
        return true;
      // Beastfriend
      case 'acorn-shot':
        ahead(LEAVES, 3);
        return true;
      case 'fetch':
        sprites.play({ spriteId: 'paw-mark', ...ground, ...target });
        ahead(HONEY, 8);
        return true;
      case 'hedgehog-roll':
        sprites.play({ spriteId: 'meadow-ring', ...ground, scale: 0.5 });
        ahead(LEAVES, 18);
        if (!reducedMotion) shake(90, 2);
        return true;
      case 'honey-treat':
        sprites.play({ spriteId: 'honey-comb', ...ground, scale: 1.25 });
        for (const ms of [0, 160])
          after(ms, () => sprites.play({ spriteId: 'rally-ring', ...ground }));
        for (let ms = 0; ms < 700; ms += 80)
          after(ms, () => group(rise(...HONEY), 4, x + (Math.random() - 0.5) * 110, y - 4));
        if (flashes) screen.flash(0xffe8a0, 0.16, 240);
        return true;
      case 'kites-above':
        sprites.play({
          ...{ spriteId: 'rain-mark', ...ground, ...target, holdMs: 1100, fadeOutMs: 240 },
        });
        after(Math.max(0, 380 - KITE_FALLS_MS), () => this.kite(target, 0));
        return true;
      case 'wild-heart':
        this.roar(x, y);
        return true;
      // Bramble, small and big
      case 'fox-bite':
        sprites.play({
          ...{ spriteId: 'fox-bite', x: x + facing.x * 22, y: middle + 8 + facing.y * 16 },
          ...{ depth, additive: false, scale: 0.5 },
        });
        return true;
      case 'fox-pounce':
        stands('fox-bite', { x, y: y - 10 }, { depth, scale: 0.9 });
        sprites.play({ spriteId: `fox-leap-${direction}`, x, y: middle, depth, additive: false });
        sprites.play({ spriteId: 'paw-mark', ...ground, scale: 1.3 });
        sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
        group(spray(...LEAVES), 20, x, y - 10);
        if (!reducedMotion) shake(130, 4);
        return true;
      case 'elder-swipe':
        sprites.play({
          spriteId: `elder-claws-${direction}`,
          x,
          y: middle,
          depth,
          additive: false,
        });
        ahead(LEAVES, 12);
        if (!reducedMotion) shake(90, 3);
        return true;
      default:
        return false;
    }
  }

  /** The sea comes up through the ground: a ring of water, a wall behind it, and columns that follow. */
  private tide(x: number, y: number) {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    sprites.play({ spriteId: 'brook-crown', x, y, depth: standingDepth(y) + 1, additive: false });
    after(90, () =>
      sprites.play({ spriteId: 'brook-tide', x, y, depth: standingDepth(y) + 2, additive: false }),
    );
    for (const [ms, scale] of [
      [0, 0.8],
      [140, 1.15],
      [320, 1.3],
    ] as const)
      after(ms, () => sprites.play({ spriteId: 'brook-ring', ...ground, scale }));
    for (let n = 0; n < 6; n++) {
      const way = ((n + 0.5) / 6) * Math.PI * 2;
      const at = { x: x + Math.cos(way) * 108, y: y + Math.sin(way) * 108 * SQUASH };
      after(200 + ((n * 5) % 6) * 50, () => {
        const depth = standingDepth(at.y);
        sprites.play({ spriteId: 'brook-geyser', ...at, depth, additive: false });
        group(DROPS, 5, at.x, at.y - 30);
      });
    }
    group(DROPS, 48, x, y - 20);
    if (flashes) screen.flash(0xd0f8ff, 0.28, 260);
    if (!reducedMotion) shake(460, 7);
  }

  private roar(x: number, y: number) {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    sprites.play({ spriteId: 'wild-cracks', ...ground, fadeOutMs: 400 });
    sprites.play({ spriteId: 'wild-roar', ...ground });
    after(170, () => sprites.play({ spriteId: 'wild-roar', ...ground, alpha: 0.7 }));
    after(60, () =>
      sprites.play({
        ...{ spriteId: 'wild-vines', x, y, depth: standingDepth(y) - 2, additive: false },
        fadeOutMs: 200,
      }),
    );
    for (let ms = 0; ms < 900; ms += 70)
      after(ms, () => group(rise(...LEAVES), 4, x + (Math.random() - 0.5) * 200, y));
    group(spray(...LEAVES), 40, x, y - 20);
    if (flashes) screen.flash(0xf4ffc8, 0.24, 240);
    if (!reducedMotion) shake(480, 7);
  }

  private kitePlace({ x, y }: Point, n: number): Point {
    const [dx, dy] = KITE_PLACES[n % KITE_PLACES.length] ?? [0, 0];
    return { x: x + dx * 62, y: y + dy * 62 * SQUASH };
  }
  /** It strikes so long after it has begun to dive. */
  private kite(middle: Point, n: number) {
    const to = this.kitePlace(middle, n);
    const way = 230;
    const speed = (way / KITE_FALLS_MS) * 1000;
    this.brush.effects.sprites.play({
      ...{ spriteId: 'kite-dive', depth: DEPTH.effect, additive: false, holdMs: KITE_FALLS_MS },
      ...{ x: to.x - way - 24, y: to.y - way - 30, velocity: { x: speed, y: speed } },
      ...{ fadeOutMs: 40, scale: n === 3 ? 1.15 : 0.8 },
    });
  }

  /** One strike of something that goes on at a place. */
  fieldStruck(skillId: string, { x, y }: Point, first: boolean, radius: number): boolean {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    const stands = (spriteId: string, at: Point, more = {}) =>
      sprites.play({ spriteId, ...at, depth: standingDepth(at.y), additive: false, ...more });
    switch (skillId) {
      case 'moonwell':
        for (let n = 0; n < 2; n++) {
          const way = Math.random() * Math.PI * 2;
          const far = radius * Math.sqrt(Math.random()) * 0.8;
          const at = { x: x + Math.cos(way) * far, y: y + Math.sin(way) * far * SQUASH };
          after(n * 110, () => {
            stands('brook-splash', at, { scale: 0.7 });
            group(rise(...MOON), 4, at.x, at.y);
          });
        }
        return true;
      case 'whale-song':
        stands('brook-crown', { x, y });
        for (const [n, dx] of [-28, 28, 0].entries())
          after(n * 50, () =>
            stands(
              'brook-geyser',
              { x: x + dx, y: y + (dx ? -10 : 8) },
              { scale: n < 2 ? 0.7 : 1 },
            ),
          );
        sprites.play({ spriteId: 'brook-ring', ...ground });
        group(DROPS, 22, x, y - 10);
        if (!reducedMotion) shake(140, 3);
        return true;
      case 'kites-above': {
        const key = `${Math.round(x)} ${Math.round(y)}`;
        const n = first ? 0 : (this.dived.get(key) ?? 0);
        const at = this.kitePlace({ x, y }, n);
        const last = n === KITE_PLACES.length - 1;
        stands('meadow-burst', { x: at.x, y: at.y - 4 }, { scale: last ? 1.1 : 0.6 });
        sprites.play({ spriteId: 'meadow-ring', ...ground, ...at, scale: last ? 0.8 : 0.45 });
        group(spray(...LEAVES), last ? 22 : 10, at.x, at.y - 8);
        if (flashes && last) screen.flash(0xffe8b0, 0.12, 120);
        if (!reducedMotion) shake(last ? 180 : 80, last ? 4 : 2);
        if (last) this.dived.delete(key);
        else {
          this.dived.set(key, n + 1);
          after(260 - KITE_FALLS_MS, () => this.kite({ x, y }, n + 1));
        }
        return true;
      }
      default:
        return false;
    }
  }

  /** Somebody has got a buff that friends share. */
  blessed(buffId: string, { x, y }: Point): boolean {
    if (buffId !== 'honey-treat') return false;
    this.brush.group(rise(...HONEY), 14, x, y - 6);
    return true;
  }

  /** A helper is there, or gone. */
  puff(helperId: string, { x, y }: Point) {
    const look = PUFFS[helperId];
    if (!look) return;
    const flat = look.spriteId.endsWith('-ring');
    this.brush.effects.sprites.play({
      ...{ spriteId: look.spriteId, x, y, scale: look.scale, additive: false },
      depth: flat ? DEPTH.groundLight : standingDepth(y) + 1,
    });
    this.brush.group(look.motes, look.many, x, y - 10);
  }

  /** Returns false when this hit looks like all others. */
  hit(skillId: string, { x, y }: Point): boolean {
    const look = HITS[skillId];
    if (!look) return false;
    const { effects, group } = this.brush;
    const at = { x, y: y - 10, depth: DEPTH.effect, additive: false };
    effects.sprites.play({ spriteId: look.spriteId, ...at });
    group(spray(...look.motes), 5, x, y - 10);
    return true;
  }
}

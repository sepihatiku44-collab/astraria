import { directionOf, type Point } from '@aetheria/game-rules';
import type { Brush } from './calling-effects';
import { DEPTH, standingDepth } from './depth';
import { gather, rise, spray } from './vfx/motes';

/** The middle of the body, seen from the feet. */
const CHEST = -22;
const SQUASH = 0.74;

const WIND = ['mote-storm', 'mote-drop'];
const GOLD = ['mote-gold'];
const EMBERS = ['mote-ember', 'mote-gold'];
const DUSK = ['mote-arcane'];

/** What gathers around somebody before each skill: signs on the ground, and small lights. */
const GATHERS: Record<string, { sigil?: string; motes: readonly string[]; dim?: number }> = {
  crosswind: { motes: WIND },
  'still-water': { motes: WIND },
  'hundred-wings': { sigil: 'sky-sigil', motes: WIND, dim: 0x081838 },
  'oath-cleave': { motes: GOLD },
  millwheel: { motes: GOLD },
  'falling-gate': { motes: GOLD },
  unbowed: { sigil: 'oath-sigil', motes: GOLD },
  'last-verdict': { sigil: 'oath-sigil', motes: GOLD, dim: 0x281404 },
  'cross-rend': { motes: EMBERS },
  'wild-tempo': { motes: EMBERS },
  'dance-of-embers': { motes: EMBERS, dim: 0x2c0808 },
  'veil-of-dusk': { motes: DUSK },
  'last-light': { motes: DUSK, dim: 0x0c0420 },
};
/** The light in which each skill hits. */
const HITS: Record<string, { spriteId: string; motes: readonly string[]; dark?: true }> = {
  'reed-cut': { spriteId: 'sky-spark', motes: WIND },
  'skimming-cut': { spriteId: 'sky-spark', motes: WIND },
  'three-swallows': { spriteId: 'sky-spark', motes: WIND },
  crosswind: { spriteId: 'sky-spark', motes: WIND },
  'hundred-wings': { spriteId: 'sky-spark', motes: WIND },
  'broad-swing': { spriteId: 'bash-burst', motes: GOLD },
  'oath-cleave': { spriteId: 'bash-burst', motes: GOLD },
  millwheel: { spriteId: 'hit-spark', motes: GOLD },
  'falling-gate': { spriteId: 'bash-burst', motes: GOLD },
  'last-verdict': { spriteId: 'bash-burst', motes: GOLD },
  'twin-bite': { spriteId: 'fang-spark', motes: EMBERS },
  'fang-flurry': { spriteId: 'fang-spark', motes: EMBERS },
  'cross-rend': { spriteId: 'fang-spark', motes: EMBERS },
  'whirling-fangs': { spriteId: 'fang-spark', motes: EMBERS },
  'dance-of-embers': { spriteId: 'fang-spark', motes: EMBERS },
  'quiet-cut': { spriteId: 'gloom-spark', motes: DUSK, dark: true },
  'thrown-thorns': { spriteId: 'gloom-spark', motes: DUSK, dark: true },
  'behind-you': { spriteId: 'gloom-spark', motes: DUSK, dark: true },
  'dusk-mist': { spriteId: 'gloom-spark', motes: DUSK, dark: true },
  'last-light': { spriteId: 'gloom-spark', motes: DUSK, dark: true },
};
const DASHES: Record<string, { ring: string; motes: readonly string[]; far: number }> = {
  'swallow-step': { ring: 'sky-ring', motes: WIND, far: 106 },
  'shoulder-rush': { ring: 'gate-ring', motes: GOLD, far: 90 },
  pounce: { ring: 'fang-ring', motes: EMBERS, far: 104 },
  'smoke-step': { ring: 'gloom-ring', motes: DUSK, far: 108 },
};

/** One blow of an attack. anchor follows whoever strikes. */
export interface Blow {
  at: Point;
  facing: Point;
  anchor: Point;
  /** Which one it is, from 0. */
  blow: number;
}

/**
 * The pictures of the Swiftblade, the Banneret, the Twinfang and the Duskblade. Blades have a colour of
 * their own and are laid over the ground (additive: false): added light turns white on bright grass.
 */
export class BladeEffects {
  constructor(private readonly brush: Brush) {}

  /** Returns false when this is a skill of somebody else. */
  started(skillId: string, anchor: Point, startupMs: number): boolean {
    if (skillId === 'behind-you' || skillId === 'last-light') this.smoke(anchor, 0.8);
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
    const at = { x, y, depth: DEPTH.groundLight, additive: false };
    effects.sprites.play({ spriteId: look.ring, ...at, scale: 0.4 });
    if (dashId === 'smoke-step') this.smoke({ x, y }, 0.9);
    for (let n = 0; n <= 5; n++)
      after(n * 34, () => {
        const far = (n / 5) * look.far;
        const shape = { ...spray(...look.motes), speed: [10, 70] as const, gravity: 20 };
        group(shape, 4, x + facing.x * far, y + facing.y * far + CHEST);
      });
    return true;
  }

  private smoke({ x, y }: Point, scale: number) {
    const { effects, group } = this.brush;
    effects.sprites.play({
      ...{ spriteId: 'smoke-puff', x, y: y - 14, scale, alpha: 0.9 },
      ...{ depth: standingDepth(y) + 1, additive: false },
    });
    group(spray(...DUSK), 10, x, y + CHEST);
  }

  struck(skillId: string, { at: { x, y }, facing, anchor, blow }: Blow): boolean {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const direction = directionOf(facing);
    const angle = Math.atan2(facing.y, facing.x);
    const middle = y + CHEST + 5;
    const depth = DEPTH.effect;
    const ground = { x, y, depth: DEPTH.groundLight, additive: false };
    const blade = (spriteId: string, more = {}) =>
      sprites.play({ spriteId, x, y: middle, depth, additive: false, ...more });
    const ahead = (motes: readonly string[], many: number, far = 30) =>
      group(
        { ...spray(...motes), pattern: 'ahead' },
        many,
        ...([x + facing.x * far, middle + facing.y * far * SQUASH, angle] as const),
      );
    switch (skillId) {
      // Swiftblade
      case 'reed-cut':
        blade(`reed-cut-${direction}`);
        ahead(WIND, 3);
        return true;
      case 'skimming-cut':
        blade(`swallow-bird-${direction}`, { holdMs: 260, fadeOutMs: 160, alpha: 0.8 });
        blade(`dash-streak-${direction}`, { additive: true });
        if (blow === 0) {
          sprites.play({ spriteId: 'sky-ring', ...ground, scale: 0.6 });
          if (!reducedMotion) shake(110, 3);
        }
        if (blow % 2 === 1) blade(`wing-cut-${blow % 4}`, { scale: 0.7 });
        ahead(WIND, 4, 0);
        return true;
      case 'three-swallows':
        blade(`swallow-${blow % 2 ? 'b' : 'a'}-${direction}`);
        blade(`swallow-wave-${direction}`, { alpha: 0.75 });
        ahead(WIND, 8, 44);
        if (blow === 2) {
          for (const turn of [-0.5, 0, 0.5]) this.bird(x, middle, angle + turn);
          if (!reducedMotion) shake(120, 3);
        }
        return true;
      case 'crosswind':
        blade(`swallow-a-${direction}`);
        ahead(WIND, 14);
        if (!reducedMotion) shake(90, 2);
        return true;
      case 'still-water':
        for (const ms of [0, 160, 320])
          after(ms, () => sprites.play({ spriteId: 'sky-ring', ...ground, scale: 0.75 }));
        group(rise(...WIND), 26, x, y - 8);
        if (flashes) screen.flash(0xc0e8ff, 0.14, 240);
        return true;
      case 'hundred-wings': {
        for (let n = 0; n < 3; n++) {
          const way = Math.random() * Math.PI * 2;
          const far = 20 + Math.random() * 46;
          const place = { x: x + Math.cos(way) * far, y: middle + Math.sin(way) * far * SQUASH };
          after(n * 28, () => blade(`wing-cut-${(blow + n * 3) % 4}`, { ...place, scale: 0.85 }));
        }
        this.bird(x, middle, blow * 2.4);
        if (blow % 3 === 0) sprites.play({ spriteId: 'sky-ring', ...ground });
        group(spray(...WIND), 6, x, middle);
        if (blow === 0 && flashes) screen.flash(0xc0e8ff, 0.2, 180);
        if (!reducedMotion) shake(90, 3);
        if (blow === 8) {
          for (let n = 0; n < 8; n++) this.bird(x, middle, (n / 8) * Math.PI * 2);
          sprites.play({ spriteId: 'sky-ring', ...ground, scale: 1.25 });
        }
        return true;
      }
      // Banneret
      case 'broad-swing':
        blade(`broad-swing-${direction}`);
        ahead(GOLD, 6, 48);
        if (!reducedMotion) shake(70, 2);
        return true;
      case 'oath-cleave':
        blade(`broad-swing-${direction}`);
        sprites.play({
          ...{ spriteId: 'oath-cracks', ...ground, fadeOutMs: 300, scale: 0.6 },
          ...{ x: x + facing.x * 30, y: y + facing.y * 24 },
        });
        ahead(GOLD, 18);
        if (flashes) screen.flash(0xffe8a8, 0.14, 120);
        if (!reducedMotion) shake(220, 5);
        return true;
      case 'millwheel':
        if (blow === 0)
          sprites.play({
            ...{ spriteId: 'millwheel', x: 0, y: CHEST + 8, anchor, additive: false },
            ...{ depth, holdMs: 760, fadeInMs: 60, fadeOutMs: 160 },
          });
        if (blow % 2 === 0)
          sprites.play({ spriteId: 'gate-ring', ...ground, scale: 0.8, alpha: 0.6 });
        // Dust that is pulled in, like everybody near
        group({ ...gather('mote-gold', 'mote-leaf'), speed: [160, 260] }, 9, x, y - 8);
        if (!reducedMotion) shake(90, 2);
        return true;
      case 'falling-gate':
        sprites.play({ spriteId: 'oath-cracks', ...ground, fadeOutMs: 400 });
        sprites.play({ spriteId: 'gate-ring', ...ground, scale: 0.8 });
        blade('gate-burst', { y: y - 4, depth: standingDepth(y) - 1 });
        group(spray(...GOLD, 'mote-leaf'), 34, x, y - 10);
        if (flashes) screen.flash(0xffe8a8, 0.18, 160);
        if (!reducedMotion) shake(280, 7);
        return true;
      case 'unbowed':
        sprites.play({ spriteId: 'rally-pillar', x, y: y + 4, depth, alpha: 0.45 });
        sprites.play({ spriteId: 'gate-ring', ...ground, scale: 0.7 });
        group(rise('mote-gold', 'mote-ember'), 28, x, y - 8);
        if (flashes) screen.flash(0xffd890, 0.18, 220);
        if (!reducedMotion) shake(120, 3);
        return true;
      case 'last-verdict':
        this.verdict(x, y, facing);
        return true;
      // Twinfang
      case 'twin-bite':
        blade(`fang-${blow % 2 ? 'b' : 'a'}-${direction}`);
        ahead(EMBERS, 3);
        return true;
      case 'fang-flurry':
        blade(`fang-${blow % 2 ? 'b' : 'a'}-${direction}`, { scale: 1.12 });
        ahead(EMBERS, 6);
        if (blow === 5) {
          blade('cross-rend', { x: x + facing.x * 34, y: middle + facing.y * 26, scale: 0.6 });
          if (!reducedMotion) shake(90, 3);
        }
        return true;
      case 'cross-rend':
        blade('cross-rend', { x: x + facing.x * 34, y: middle + facing.y * 26 });
        sprites.play({ spriteId: 'fang-ring', ...ground, scale: 0.7 });
        ahead(EMBERS, 22);
        if (flashes) screen.flash(0xffa070, 0.16, 130);
        if (!reducedMotion) shake(160, 5);
        return true;
      case 'whirling-fangs':
        blade(`fang-a-${direction}`);
        blade(`fang-b-${direction}`);
        ahead(EMBERS, 10);
        return true;
      case 'wild-tempo':
        blade('fang-burst', { y: y - 6, depth: standingDepth(y) - 1, scale: 0.7 });
        for (const ms of [0, 130, 260])
          after(ms, () => sprites.play({ spriteId: 'fang-ring', ...ground, scale: 0.8 }));
        group(rise(...EMBERS), 28, x, y - 8);
        if (flashes) screen.flash(0xffa070, 0.16, 200);
        return true;
      case 'dance-of-embers':
        if (blow === 0)
          sprites.play({
            ...{ spriteId: 'ember-wheel', x: 0, y: CHEST + 8, anchor, additive: false },
            ...{ depth, holdMs: 900, fadeInMs: 60, fadeOutMs: 160 },
          });
        blade(`fang-${blow % 2 ? 'b' : 'a'}-${directionOf(turned(angle + blow * 2))}`);
        group(spray(...EMBERS), 7, x, y - 14);
        // The ground burns where they have been
        if (blow % 2 === 0)
          sprites.play({
            ...{ spriteId: 'ember-flames', x, y: y + 6, depth: standingDepth(y) - 1 },
            ...{ additive: false, alpha: 0.85, holdMs: 700, fadeInMs: 80, fadeOutMs: 400 },
          });
        if (!reducedMotion) shake(70, 2);
        if (blow === 11) {
          blade('fang-burst', { y: y - 6 });
          sprites.play({ spriteId: 'fang-ring', ...ground, scale: 1.2 });
          if (flashes) screen.flash(0xffa070, 0.2, 180);
        }
        return true;
      // Duskblade
      case 'quiet-cut':
        blade(`quiet-cut-${direction}`);
        ahead(DUSK, 2);
        return true;
      case 'thrown-thorns':
        ahead(DUSK, 9, 18);
        return true;
      case 'behind-you':
        this.smoke({ x, y }, 1);
        blade(`last-cut-${direction}`, {
          x: x + facing.x * 22,
          y: middle + facing.y * 16,
          scale: 0.6,
        });
        sprites.play({ spriteId: 'gloom-ring', ...ground, scale: 0.5 });
        if (!reducedMotion) shake(100, 3);
        return true;
      case 'dusk-mist':
        this.smoke({ x, y }, 1.2);
        sprites.play({ spriteId: 'gloom-ring', ...ground });
        return true;
      case 'veil-of-dusk':
        this.smoke({ x, y }, 1.25);
        sprites.play({ spriteId: 'gloom-ring', ...ground, scale: 0.8 });
        group(rise(...DUSK), 20, x, y - 8);
        return true;
      case 'last-light': {
        const place = { x: x + facing.x * 24, y: middle + facing.y * 18 };
        blade('dusk-moon', { x, y: y - 62, depth: DEPTH.effect - 1 });
        after(60, () => blade(`last-cut-${direction}`, place));
        after(150, () => {
          blade('gloom-pillar', { ...place, y: place.y + 20 });
          sprites.play({ spriteId: 'gloom-ring', ...ground, x: place.x, y: place.y + 16 });
          group(spray(...DUSK), 34, place.x, place.y);
        });
        if (flashes) screen.flash(0xe0c0ff, 0.22, 110);
        if (!reducedMotion) shake(260, 6);
        return true;
      }
      default:
        return false;
    }
  }

  /** A swallow of light that flies away. */
  private bird(x: number, y: number, angle: number) {
    const way = turned(angle);
    this.brush.effects.sprites.play({
      ...{ spriteId: `swallow-bird-${directionOf(way)}`, x: x + way.x * 26, y: y + way.y * 20 },
      ...{ velocity: { x: way.x * 260, y: way.y * 200 }, depth: DEPTH.effect },
      ...{ holdMs: 260, fadeOutMs: 180, additive: false },
    });
  }

  private verdict(x: number, y: number, facing: Point) {
    const { effects, group, after, shake } = this.brush;
    const { sprites, screen } = effects;
    const { flashes, reducedMotion } = this.brush.comfort();
    const [px, py] = [x + facing.x * 62, y + facing.y * 50];
    const depth = standingDepth(py);
    const ground = { x: px, y: py, depth: DEPTH.groundLight, additive: false };
    sprites.play({
      spriteId: 'verdict-sword',
      x: px,
      y: py + 6,
      depth: depth + 1,
      additive: false,
    });
    after(90, () => {
      const wave = `verdict-wave-${directionOf(facing)}`;
      sprites.play({ spriteId: wave, x, y: y - 4, depth: DEPTH.effect, additive: false });
      sprites.play({ spriteId: 'oath-cracks', ...ground, scale: 1.2, fadeOutMs: 500 });
      sprites.play({ spriteId: 'gate-ring', ...ground });
      sprites.play({ spriteId: 'gate-burst', x: px, y: py, depth: depth - 1, additive: false });
      group(spray(...GOLD), 46, px, py - 10);
      if (flashes) screen.flash(0xfff0c0, 0.26, 240);
      if (!reducedMotion) shake(380, 8);
    });
    for (let ms = 240; ms < 900; ms += 80)
      after(ms, () => group(rise(...GOLD), 4, px + (Math.random() - 0.5) * 90, py));
  }

  /** One strike of something that goes on at a place. */
  fieldStruck(skillId: string, { x, y }: Point, radius: number): boolean {
    if (skillId !== 'dusk-mist') return false;
    const way = Math.random() * Math.PI * 2;
    const far = radius * (0.2 + Math.random() * 0.6);
    const [px, py] = [x + Math.cos(way) * far, y + Math.sin(way) * far * SQUASH];
    this.brush.effects.sprites.play({
      ...{ spriteId: 'smoke-puff', x: px, y: py - 8, scale: 0.6, alpha: 0.8 },
      ...{ depth: standingDepth(py), additive: false },
    });
    this.brush.group(rise(...DUSK), 5, px, py);
    return true;
  }

  /** Returns false when this hit looks like all others. */
  hit(skillId: string, { x, y }: Point): boolean {
    const look = HITS[skillId];
    if (!look) return false;
    const { effects, group } = this.brush;
    const at = { x, y: y - 10, depth: DEPTH.effect };
    effects.sprites.play({ spriteId: look.spriteId, ...at, additive: !look.dark });
    group(spray(...look.motes), 6, x, y - 10);
    return true;
  }
}

const turned = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) });

import { directionOf, type Point } from '@aetheria/game-rules';
import { BladeEffects, type Blow } from './blade-effects';
import { CallerEffects } from './caller-effects';
import { CallingEffects } from './calling-effects';
import { DEPTH, standingDepth } from './depth';
import { SkillFinish } from './skill-finish';
import { SageEffects } from './sage-effects';
import type { Effects } from './vfx/effects';
import { moteFrom, type MoteShape } from './vfx/motes';

/** What the player allows. */
export interface Comfort {
  flashes: boolean;
  shake: boolean;
  reducedMotion: boolean;
}

/** The middle of the body, seen from the feet. */
const CHEST = -22;

const GATHER: MoteShape = {
  spriteIds: ['mote-lumen', 'mote-gem', 'mote-gold'],
  pattern: 'gather',
  speed: [90, 150],
  lifeMs: [180, 320],
  gravity: 0,
};
const SPRAY: MoteShape = {
  spriteIds: ['mote-lumen', 'mote-lumen', 'mote-gold', 'mote-gem'],
  pattern: 'ahead',
  speed: [90, 270],
  lifeMs: [260, 620],
  gravity: 60,
};
const EMBERS: MoteShape = {
  spriteIds: ['mote-lumen', 'mote-gold'],
  pattern: 'rise',
  speed: [10, 34],
  lifeMs: [500, 1300],
  gravity: 0,
};
const SPARKS: MoteShape = {
  spriteIds: ['mote-gold', 'mote-lumen'],
  pattern: 'burst',
  speed: [50, 170],
  lifeMs: [160, 380],
  gravity: 120,
};
const WARDS: MoteShape = {
  spriteIds: ['mote-storm'],
  pattern: 'burst',
  speed: [50, 150],
  lifeMs: [220, 460],
  gravity: 0,
};
const DROPS: MoteShape = {
  spriteIds: ['mote-drop'],
  pattern: 'fountain',
  speed: [70, 190],
  lifeMs: [300, 640],
  gravity: 420,
};
const DUST: MoteShape = {
  spriteIds: ['mote-leaf'],
  pattern: 'fountain',
  speed: [30, 80],
  lifeMs: [220, 420],
  gravity: 160,
};

const GUSTS: MoteShape = {
  spriteIds: ['mote-leaf', 'mote-lumen'],
  pattern: 'ahead',
  speed: [40, 130],
  lifeMs: [200, 420],
  gravity: 0,
};
const GOLD = ['mote-gold'];
/** The small lights of each aura. */
const AURA_MOTES: Record<string, readonly string[]> = {
  tidewarden: ['mote-storm', 'mote-drop'],
  dawnfeather: ['mote-gold', 'mote-petal'],
  emberwyrm: ['mote-ember'],
  moonwhisper: ['mote-arcane'],
  bulwark: ['mote-storm'],
  'dawn-rally': GOLD,
  'clover-tea': ['mote-leaf'],
  'falcon-eye': ['mote-leaf', 'mote-lumen'],
  'star-veil': GOLD,
  'still-water': ['mote-storm', 'mote-drop'],
  unbowed: ['mote-gold', 'mote-ember'],
  'wild-tempo': ['mote-ember'],
  'veil-of-dusk': ['mote-arcane'],
  'still-breath': ['mote-lumen', 'mote-leaf'],
  'star-chart': ['mote-storm', 'mote-gold'],
  'feather-ward': ['mote-petal'],
  'morning-hymn': GOLD,
  'second-morning': ['mote-gold', 'mote-petal'],
  'honey-treat': GOLD,
};
/** Hits that stop the pictures for longer and burst brighter. */
const HEAVY = new Set([
  ...['crescent-strike', 'shield-bash', 'lumen-nova', 'lumen-bolt', 'dawnfall'],
  ...['piercing-shot', 'ember-orb', 'arc-lightning', 'falling-star'],
  ...['skimming-cut', 'oath-cleave', 'falling-gate', 'last-verdict', 'cross-rend'],
  ...['behind-you', 'last-light', 'stonebreaker', 'temple-bell', 'three-comets', 'halo-toss'],
  ...['nine-stars', 'second-morning', 'overflow', 'call-drum-toad', 'call-tidewhale'],
  ...['wild-heart', 'toad-stomp', 'whale-song', 'fox-pounce', 'elder-swipe'],
]);
export const isHeavy = (skillId: string) => HEAVY.has(skillId);

interface Waiting {
  leftMs: number;
  run(): void;
}

/**
 * The pictures of an attack: gathering, the strike, the wave, the hit and what stays behind.
 * Nothing here can change a fight. The rules have already decided who is hit.
 */
export class AttackEffects {
  private waiting: Waiting[] = [];
  /** The other Callings. This class itself has what everybody shares, and the Squire. */
  readonly callings: CallingEffects;
  readonly blades: BladeEffects;
  readonly sages: SageEffects;
  readonly callers: CallerEffects;
  /** The blow and the smoke of every skill. */
  readonly finish: SkillFinish;

  constructor(
    private readonly effects: Effects,
    private readonly comfort: () => Comfort,
    private readonly shake: (ms: number, pixels: number) => void,
  ) {
    const brush = {
      ...{ effects, comfort, shake },
      after: (ms: number, run: () => void) => this.after(ms, run),
      group: (shape: MoteShape, count: number, x: number, y: number, angle?: number) =>
        this.group(shape, count, x, y, angle),
    };
    this.callings = new CallingEffects(brush);
    this.blades = new BladeEffects(brush);
    this.sages = new SageEffects(brush);
    this.callers = new CallerEffects(brush);
    this.finish = new SkillFinish(brush);
  }

  clear() {
    this.waiting = [];
  }

  update(deltaMs: number) {
    const due: Waiting[] = [];
    this.waiting = this.waiting.filter((entry) => {
      entry.leftMs -= deltaMs;
      if (entry.leftMs > 0) return true;
      due.push(entry);
      return false;
    });
    for (const { run } of due) run();
  }

  /** anchor follows the hero. */
  started(skillId: string, anchor: Point, startupMs: number) {
    if (this.callings.started(skillId, anchor, startupMs)) return;
    if (this.blades.started(skillId, anchor, startupMs)) return;
    if (this.sages.started(skillId, anchor, startupMs)) return;
    if (this.callers.started(skillId, anchor, startupMs)) return;
    if (skillId === 'bulwark') {
      for (let ms = 0; ms < startupMs - 40; ms += 40)
        this.after(ms, () =>
          this.group({ ...GATHER, spriteIds: ['mote-storm'] }, 3, anchor.x, anchor.y + CHEST),
        );
    }
    const { sprites, screen } = this.effects;
    const holdMs = startupMs;
    const at = { x: 0, y: 0, anchor };
    if (skillId === 'dawn-rally') {
      const depth = DEPTH.effect;
      sprites.play({ ...at, y: CHEST - 30, spriteId: 'rally-rays', depth, holdMs, fadeInMs: 200 });
      for (let ms = 0; ms < startupMs - 40; ms += 30)
        this.after(ms, () =>
          this.group({ ...GATHER, spriteIds: GOLD }, 3, anchor.x, anchor.y + CHEST - 26),
        );
    }
    if (skillId !== 'crescent-strike' && skillId !== 'lumen-nova') return;
    sprites.play({
      ...at,
      spriteId: 'lumen-sigil',
      depth: DEPTH.groundLight,
      holdMs,
      fadeOutMs: 180,
    });
    sprites.play({
      ...{ ...at, y: CHEST, spriteId: 'lumen-glow', depth: DEPTH.effect },
      ...{ holdMs, fadeInMs: 200, fadeOutMs: 120 },
    });
    sprites.play({
      ...at,
      y: CHEST,
      spriteId: 'lumen-crackle',
      depth: DEPTH.effect,
      holdMs,
      fadeOutMs: 60,
    });
    if (!this.comfort().reducedMotion) screen.dim(0x0c1440, 0.34, startupMs + 160);
    for (let ms = 0; ms < startupMs - 60; ms += 30) {
      this.after(ms, () => this.group(GATHER, 3, anchor.x, anchor.y + CHEST));
    }
  }

  /** The hero has broken off an attack: what gathered around them goes away. */
  brokenOff(anchor: Point) {
    this.waiting = [];
    this.effects.sprites.cutShort(anchor);
  }

  dashed(dashId: string, { x, y }: Point, facing: Point) {
    if (this.callings.dashed(dashId, { x, y }, facing)) return;
    if (this.blades.dashed(dashId, { x, y }, facing)) return;
    if (this.sages.dashed(dashId, { x, y }, facing)) return;
    if (this.callers.dashed(dashId, { x, y }, facing)) return;
    const angle = Math.atan2(facing.y, facing.x);
    const { sprites } = this.effects;
    sprites.play({ spriteId: 'dash-ring', x, y, depth: DEPTH.groundLight });
    const direction = directionOf(facing);
    for (const [ms, far] of [
      [0, 30],
      [80, 74],
    ] as const) {
      this.after(ms, () => {
        const at = { x: x + facing.x * far, y: y + facing.y * far + CHEST + 4 };
        sprites.play({ spriteId: `dash-streak-${direction}`, ...at, depth: DEPTH.effect });
        this.group(GUSTS, 5, at.x, at.y + 14, angle + Math.PI);
      });
    }
    this.group(DUST, 5, x, y);
  }

  /** target: where something that stays on the ground is put. */
  struck(skillId: string, blow: Blow & { target: Point }) {
    this.body(skillId, blow);
    this.finish.struck(skillId, blow);
  }

  private body(skillId: string, { target, ...one }: Blow & { target: Point }) {
    const {
      at: { x, y },
      facing,
    } = one;
    if (this.blades.struck(skillId, one)) return;
    if (this.sages.struck(skillId, { ...one, target })) return;
    if (this.callers.struck(skillId, { ...one, target })) return;
    if (this.callings.struck(skillId, { x, y }, facing, target)) return;
    if (skillId === 'bulwark') return this.guardRaised(x, y);
    if (skillId === 'shield-bash') return this.bashed(x, y, facing);
    if (skillId === 'dawn-rally') return this.rallied(x, y);
    if (skillId === 'lumen-nova') return this.novaBurst(x, y);
    const { sprites, screen } = this.effects;
    const direction = directionOf(facing);
    const angle = Math.atan2(facing.y, facing.x);
    const middle = y + CHEST + 5;
    const play = (spriteId: string, additive: boolean, more = {}) =>
      sprites.play({ spriteId, x, y: middle, depth: DEPTH.effect, additive, ...more });
    if (skillId !== 'crescent-strike') {
      play(`swing-${direction}`, false);
      this.group(SPRAY, 4, x + facing.x * 30, middle + facing.y * 22, angle);
      return;
    }
    const { flashes, reducedMotion } = this.comfort();
    play(`crescent-${direction}`, false);
    play(`crescent-gold-${direction}`, true);
    play(`crescent-wave-${direction}`, true);
    this.after(70, () => play(`crescent-wave-${direction}`, true, { alpha: 0.4, scale: 0.8 }));
    play('lumen-ring', true, { y, depth: DEPTH.groundLight });
    if (flashes) screen.flash(0xb8fff0, 0.2, 150);
    if (!reducedMotion) this.shake(170, 4);
    for (const far of [34, 56, 76]) {
      this.after(far * 1.5, () => {
        for (const turn of [-0.7, -0.35, 0, 0.35, 0.7]) {
          const way = angle + turn;
          this.group(SPRAY, 3, x + Math.cos(way) * far, middle + Math.sin(way) * far * 0.74, way);
        }
      });
    }
    // Afterglow: light seeps out of the ground where the wave passed
    sprites.play({
      ...{ spriteId: 'lumen-cracks', x: x + facing.x * 46, y: y + facing.y * 34 },
      ...{ depth: DEPTH.groundLight, fadeOutMs: 300 },
    });
    for (let ms = 140; ms < 760; ms += 60) {
      this.after(ms, () => {
        const way = angle + (Math.random() - 0.5) * 2.4;
        const far = 24 + Math.random() * 60;
        this.group(EMBERS, 2, x + Math.cos(way) * far, y + Math.sin(way) * far * 0.74);
      });
    }
  }

  private bashed(x: number, y: number, facing: Point) {
    const { sprites, screen } = this.effects;
    const { flashes, reducedMotion } = this.comfort();
    const direction = directionOf(facing);
    const at = { x: x + facing.x * 30, y: y + facing.y * 22 + CHEST + 4 };
    const depth = DEPTH.effect;
    const play = (spriteId: string, more = {}) =>
      sprites.play({ spriteId, ...at, depth, additive: false, ...more });
    play('bash-burst');
    play(`bash-wave-${direction}`, { x, y: y + CHEST + 5 });
    this.after(60, () => play(`bash-wave-${direction}`, { alpha: 0.5 }));
    sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
    const angle = Math.atan2(facing.y, facing.x);
    this.group({ ...SPRAY, spriteIds: GOLD }, 14, at.x, at.y, angle);
    this.group(DUST, 6, x, y);
    if (flashes) screen.flash(0xffe8a8, 0.14, 110);
    if (!reducedMotion) this.shake(130, 4);
  }

  private rallied(x: number, y: number) {
    const { sprites, screen } = this.effects;
    const { flashes, reducedMotion } = this.comfort();
    const depth = DEPTH.effect;
    sprites.play({ spriteId: 'rally-pillar', x, y: y + 4, depth, alpha: 0.45 });
    sprites.play({ spriteId: 'rally-ring', x, y, depth: DEPTH.groundLight });
    sprites.play({
      spriteId: 'rally-rays',
      x,
      y: y - 52,
      depth,
      holdMs: 240,
      fadeOutMs: 260,
      alpha: 0.5,
    });
    this.group({ ...EMBERS, spriteIds: GOLD, speed: [30, 90] }, 26, x, y - 10);
    this.group({ ...SPARKS, gravity: 0 }, 18, x, y - 50);
    if (flashes) screen.flash(0xffe090, 0.2, 220);
    if (!reducedMotion) this.shake(110, 2);
  }

  /** The blade is in the ground: light comes up through it and runs outwards. */
  private novaBurst(x: number, y: number) {
    const { sprites, screen } = this.effects;
    const { flashes, reducedMotion } = this.comfort();
    sprites.play({
      ...{ spriteId: 'nova-cracks', x, y, depth: DEPTH.groundLight, fadeOutMs: 300 },
      additive: false,
    });
    sprites.play({ spriteId: 'nova-ring', x, y, depth: DEPTH.groundLight, additive: false });
    sprites.play({
      spriteId: 'nova-burst',
      x,
      y: y + 6,
      depth: standingDepth(y) - 1,
      alpha: 0.6,
      additive: false,
    });
    this.after(110, () => {
      sprites.play({
        spriteId: 'nova-ring',
        x,
        y,
        depth: DEPTH.groundLight,
        alpha: 0.6,
        additive: false,
      });
    });
    // Six columns of light break out in a ring, one after the other
    for (let n = 0; n < 6; n++) {
      const way = ((n + 0.5) / 6) * Math.PI * 2;
      const [dx, dy] = [Math.cos(way) * 82, Math.sin(way) * 60];
      this.after(90 + n * 28, () => {
        const [px, py] = [x + dx, y + dy];
        sprites.play({
          spriteId: 'nova-pillar',
          x: px,
          y: py,
          depth: standingDepth(py),
          alpha: 0.7,
          additive: false,
        });
        this.group(EMBERS, 3, px, py);
      });
    }
    this.group({ ...SPRAY, pattern: 'burst', gravity: 90 }, 36, x, y - 12);
    if (flashes) screen.flash(0xd8fff0, 0.22, 200);
    if (!reducedMotion) this.shake(300, 6);
  }

  private guardRaised(x: number, y: number) {
    const { sprites, screen } = this.effects;
    const { flashes, reducedMotion } = this.comfort();
    sprites.play({ spriteId: 'bulwark-ring', x, y, depth: DEPTH.groundLight });
    sprites.play({ spriteId: 'guard-spark', x, y: y + CHEST, depth: DEPTH.effect });
    this.group(WARDS, 22, x, y + CHEST);
    if (flashes) screen.flash(0xa4e0ff, 0.12, 130);
    if (!reducedMotion) this.shake(90, 2);
  }

  /** A buff is over. */
  faded(buffId: string, { x, y }: Point) {
    this.group({ ...EMBERS, spriteIds: AURA_MOTES[buffId] ?? GOLD }, 10, x, y + CHEST);
  }

  /** One small light that rises from an aura. */
  shimmer(auraId: string, { x, y }: Point) {
    const turn = Math.random() * Math.PI * 2;
    this.group(
      { ...EMBERS, spriteIds: AURA_MOTES[auraId] ?? GOLD },
      1,
      x + Math.cos(turn) * 32,
      y + Math.sin(turn) * 20,
    );
  }

  /** damage: null = somebody else's hit, which needs no number. */
  monsterHit(skillId: string, { x, y }: Point, damage: number | null, critical: boolean) {
    const { sprites, numbers } = this.effects;
    const strong = isHeavy(skillId);
    const depth = DEPTH.effect;
    const kinds = [this.callings, this.blades, this.sages, this.callers];
    if (kinds.some((kind) => kind.hit(skillId, { x, y }))) {
      // It has a light of its own
    } else if (strong) {
      sprites.play({ spriteId: 'hit-pillar', x, y: y + 2, depth, alpha: 0.8, additive: false });
      sprites.play({ spriteId: 'hit-burst', x, y: y - 10, depth, alpha: 0.75, additive: false });
    } else sprites.play({ spriteId: 'hit-spark', x, y: y - 10, depth });
    this.finish.hit(skillId, { x, y }, critical);
    this.group(SPARKS, strong ? 12 : 6, x, y - 10);
    this.group(DROPS, strong ? 8 : 4, x, y - 8);
    if (damage === null) return;
    numbers.add(damage, x, y - 32, critical ? 'digit-critical' : 'digit', critical ? 2 : 1);
  }

  leveledUp({ x, y }: Point) {
    const { sprites, screen } = this.effects;
    const { flashes } = this.comfort();
    const depth = DEPTH.effect;
    sprites.play({ spriteId: 'rally-ring', x, y, depth: DEPTH.groundLight });
    sprites.play({ spriteId: 'rally-pillar', x, y: y + 4, depth, alpha: 0.55 });
    this.after(160, () =>
      sprites.play({ spriteId: 'nova-ring', x, y, depth: DEPTH.groundLight, alpha: 0.7 }),
    );
    for (let ms = 0; ms < 700; ms += 70)
      this.after(ms, () =>
        this.group(
          { ...EMBERS, spriteIds: ['mote-gold', 'mote-lumen'], speed: [40, 110] },
          6,
          x,
          y,
        ),
      );
    if (flashes) screen.flash(0xfff0b0, 0.18, 260);
  }

  /** Something went from the ground into the bag. */
  taken({ x, y }: Point) {
    this.group({ ...EMBERS, spriteIds: GOLD }, 5, x, y - 6);
  }

  monsterDefeated(monsterId: string, { x, y }: Point) {
    if (monsterId === 'mossback-boar') {
      this.effects.sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
      this.group({ ...SPARKS, spriteIds: ['mote-leaf', 'mote-petal'], gravity: 60 }, 22, x, y - 14);
      this.group(DUST, 8, x, y);
      return;
    }
    this.effects.sprites.play({
      spriteId: 'puff-splash',
      x,
      y: y - 6,
      depth: DEPTH.effect,
      additive: false,
      alpha: 0.9,
    });
    this.effects.sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
    this.group(DROPS, 18, x, y - 8);
  }

  landed(monsterId: string, { x, y }: Point) {
    this.effects.sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
    if (monsterId === 'puddle-puff') this.group(DROPS, 6, x, y - 2);
    this.group(DUST, 4, x, y);
  }

  playerHit({ x, y }: Point, damage: number | null, guarded: boolean) {
    if (guarded) this.group(WARDS, 10, x, y + CHEST);
    const spriteId = guarded ? 'guard-spark' : 'hurt-burst';
    this.effects.sprites.play({ spriteId, x, y: y + CHEST, depth: DEPTH.effect });
    if (damage === null) return;
    this.effects.numbers.add(damage, x, y - 64, 'digit-hurt');
    if (!this.comfort().reducedMotion) this.shake(140, 3);
  }

  appeared({ x, y }: Point) {
    this.effects.sprites.play({ spriteId: 'lumen-ring', x, y, depth: DEPTH.groundLight });
    this.group(EMBERS, 14, x, y - 6);
  }

  private group(shape: MoteShape, count: number, x: number, y: number, angle = 0) {
    for (let i = 0; i < count; i++) this.effects.motes.add(moteFrom(shape, x, y, angle));
  }

  private after(leftMs: number, run: () => void) {
    this.waiting.push({ leftMs, run });
  }
}

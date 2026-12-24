import { directionOf, type Point } from '@aetheria/game-rules';
import { DEPTH } from './depth';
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

  constructor(
    private readonly effects: Effects,
    private readonly comfort: () => Comfort,
    private readonly shake: (ms: number, pixels: number) => void,
  ) {}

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
    if (skillId === 'bulwark') {
      for (let ms = 0; ms < startupMs - 40; ms += 40)
        this.after(ms, () =>
          this.group({ ...GATHER, spriteIds: ['mote-storm'] }, 3, anchor.x, anchor.y + CHEST),
        );
    }
    if (skillId !== 'crescent-strike') return;
    const { sprites, screen } = this.effects;
    const holdMs = startupMs;
    const at = { x: 0, y: 0, anchor };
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

  struck(skillId: string, { x, y }: Point, facing: Point) {
    if (skillId === 'bulwark') return this.guardRaised(x, y);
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
  faded({ x, y }: Point) {
    this.group({ ...EMBERS, spriteIds: ['mote-storm'] }, 10, x, y + CHEST);
  }

  /** One small light that rises from an aura. */
  shimmer({ x, y }: Point) {
    const turn = Math.random() * Math.PI * 2;
    this.group(
      { ...EMBERS, spriteIds: ['mote-storm', 'mote-drop'] },
      1,
      x + Math.cos(turn) * 32,
      y + Math.sin(turn) * 20,
    );
  }

  monsterHit(skillId: string, { x, y }: Point, damage: number, critical: boolean) {
    const { sprites, numbers } = this.effects;
    const strong = skillId === 'crescent-strike';
    const depth = DEPTH.effect;
    if (strong) {
      sprites.play({ spriteId: 'hit-pillar', x, y: y + 2, depth });
      sprites.play({ spriteId: 'hit-burst', x, y: y - 10, depth, alpha: 0.75 });
    } else sprites.play({ spriteId: 'hit-spark', x, y: y - 10, depth });
    this.group(SPARKS, strong ? 12 : 6, x, y - 10);
    this.group(DROPS, strong ? 8 : 4, x, y - 8);
    numbers.add(damage, x, y - 32, critical ? 'digit-critical' : 'digit', critical ? 2 : 1);
  }

  monsterDefeated({ x, y }: Point) {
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

  landed({ x, y }: Point) {
    this.effects.sprites.play({ spriteId: 'dust-ring', x, y, depth: DEPTH.groundLight });
    this.group(DROPS, 6, x, y - 2);
    this.group(DUST, 4, x, y);
  }

  playerHit({ x, y }: Point, damage: number, guarded: boolean) {
    if (guarded) this.group(WARDS, 10, x, y + CHEST);
    const spriteId = guarded ? 'guard-spark' : 'hurt-burst';
    this.effects.sprites.play({ spriteId, x, y: y + CHEST, depth: DEPTH.effect });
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

import {
  floorAt,
  placeBox,
  type ActiveAttack,
  type AttackSpec,
  type Facing,
  type PlayerKit,
  type Strike,
  type Terrain,
} from '@astraria/game-rules';
import type { ParticlesCue, SpriteCue, VfxCue, VfxDefinition } from '@astraria/shared';
import type Phaser from 'phaser';
import { DEPTH } from '../depth';
import type { Effects } from './effects';
import { moteFrom, pick } from './motes';
import type { VfxQuality } from './quality';
import { buildTimeline, type TimelineEntry } from './timeline';

const LAYERS = { ground: DEPTH.groundLight, back: DEPTH.aura, front: DEPTH.effect } as const;
/** An effect may stand on a step that is this much higher than the attacker. */
const STEP_HEIGHT = 44;

export interface SkillVfxOptions {
  terrain: Terrain;
  quality(): VfxQuality;
  flashes(): boolean;
  shake(forMs: number, size: number): void;
  /** x = where in the map it is heard. */
  playSound(id: string, volume: number, x: number): void;
}

interface Place {
  x: number;
  y: number;
}

interface Prepared {
  spec: AttackSpec;
  definition: VfxDefinition;
  timeline: readonly TimelineEntry[];
}

/** One attack that is being shown. It can go on after the attack: smoke, falling petals. */
interface Show {
  prepared: Prepared;
  attack: ActiveAttack;
  /** True until the attack has ended in the rules. */
  running: boolean;
  ageMs: number;
  next: number;
  /** Moves with the attacker while the attack runs, then stays. */
  place: Place;
  facing: Facing;
}

/**
 * Plays the effects of attacks from data (packages/content/src/vfx). It only watches the attack:
 * damage, hit areas and timing belong to @astraria/game-rules and never wait for a picture.
 */
export class SkillVfx {
  private readonly attacks = new Map<string, Prepared>();
  private readonly user = { x: 0, y: 0 };
  private shows: Show[] = [];
  private current: Show | null = null;
  private hiddenMs = 0;

  constructor(
    private readonly effects: Effects,
    private readonly options: SkillVfxOptions,
  ) {}

  /** The attacks of a class, and the effects they can have. */
  setAttacks(kit: PlayerKit, definitions: readonly VfxDefinition[]) {
    this.clear();
    this.attacks.clear();
    for (const spec of [...kit.combo, ...kit.skills.map((skill) => skill.spec)]) {
      const definition = definitions.find(({ id }) => id === spec.vfxId);
      if (!definition) throw new Error(`Unknown effect "${spec.vfxId}"`);
      const timeline = buildTimeline(spec, definition.cues);
      this.attacks.set(spec.id, { spec, definition, timeline });
    }
  }

  /** True while an effect hides the attacker. */
  get hidesUser(): boolean {
    return this.hiddenMs > 0;
  }

  definitionOf(attackId: string): VfxDefinition | null {
    return this.attacks.get(attackId)?.definition ?? null;
  }

  clear() {
    this.shows = [];
    this.current = null;
    this.hiddenMs = 0;
  }

  update(
    attack: ActiveAttack | null,
    user: Phaser.GameObjects.Sprite,
    facing: Facing,
    deltaMs: number,
  ) {
    this.user.x = user.x;
    this.user.y = user.y;
    this.hiddenMs = Math.max(0, this.hiddenMs - deltaMs);
    if (this.current && this.current.attack !== attack) this.finish(this.current);
    if (attack && this.current?.attack !== attack) this.start(attack, facing);

    for (const show of this.shows) {
      if (show.running) {
        show.ageMs = show.attack.elapsedMs;
        show.place = { x: user.x, y: user.y };
      } else {
        show.ageMs += deltaMs;
      }
      const { timeline } = show.prepared;
      let entry = timeline[show.next];
      while (entry && entry.atMs <= show.ageMs) {
        this.play(entry.cue, entry.strike, show, user);
        entry = timeline[++show.next];
      }
    }
    this.shows = this.shows.filter(
      ({ running, next, prepared }) => running || next < prepared.timeline.length,
    );
  }

  /** The part of an effect that shows on everyone who is hit. */
  hit(attackId: string, x: number, y: number, facing: Facing) {
    for (const cue of this.definitionOf(attackId)?.cues ?? []) {
      if (cue.on === 'hit') this.playAt(cue, { x, y }, facing, null);
    }
  }

  private start(attack: ActiveAttack, facing: Facing) {
    const prepared = this.attacks.get(attack.spec.id);
    if (!prepared) return;
    this.current = {
      ...{ prepared, attack, facing, running: true, ageMs: 0, next: 0 },
      place: { x: this.user.x, y: this.user.y },
    };
    this.shows.push(this.current);
  }

  /** The attack is over. If someone interrupted it, the rest of its effect must not happen. */
  private finish(show: Show) {
    show.running = false;
    this.current = null;
    const { spec } = show.prepared;
    if (show.attack.elapsedMs >= spec.startupMs + spec.activeMs - 1) return;
    show.next = show.prepared.timeline.length;
    this.hiddenMs = 0;
    this.effects.sprites.cutShort(this.user);
    this.effects.screen.brighten();
  }

  private play(cue: VfxCue, strike: Strike | null, show: Show, user: Phaser.GameObjects.Sprite) {
    if (cue.kind === 'ghosts') this.effects.ghosts.add(user, cue.color);
    else if (cue.kind === 'vanish') this.hiddenMs = cue.forMs;
    else this.playAt(cue, show.place, show.facing, strike);
  }

  private playAt(cue: VfxCue, origin: Place, facing: Facing, strike: Strike | null) {
    if (cue.extra && !this.options.quality().extras) return;
    const { screen, motes } = this.effects;
    switch (cue.kind) {
      case 'sprite':
        this.playSprite(cue, origin, facing, strike);
        break;
      case 'particles':
        for (let i = 0; i < cue.amount; i++) {
          const { x, y } = this.placeOf(cue, origin, facing, strike);
          motes.add(moteFrom(cue, x, y, facing));
        }
        break;
      case 'dim':
        screen.dim(cue.color, cue.alpha, cue.forMs);
        break;
      case 'flash':
        if (this.options.flashes()) screen.flash(cue.color, cue.alpha, cue.forMs);
        break;
      case 'shake':
        this.options.shake(cue.forMs, cue.size);
        break;
      case 'sound':
        this.options.playSound(cue.sfxId, cue.volume, origin.x);
        break;
      default:
    }
  }

  private playSprite(cue: SpriteCue, origin: Place, facing: Facing, strike: Strike | null) {
    const place = this.placeOf(cue, origin, facing, strike);
    const anchor = cue.follow ? this.user : null;
    this.effects.sprites.play({
      spriteId: pick(cue.spriteIds),
      x: place.x - (anchor?.x ?? 0),
      y: place.y - (anchor?.y ?? 0),
      facing,
      depth: LAYERS[cue.layer],
      additive: cue.blend === 'add',
      scale: cue.scale,
      alpha: cue.alpha,
      holdMs: cue.holdMs,
      fadeInMs: cue.fadeInMs,
      fadeOutMs: cue.fadeOutMs,
      velocity: cue.velocity,
      anchor,
    });
  }

  private placeOf(
    { place, offset, spread, onGround }: SpriteCue | ParticlesCue,
    origin: Place,
    facing: Facing,
    strike: Strike | null,
  ): Place {
    const chance = (size: number) => (Math.random() * 2 - 1) * size;
    let { x, y } = origin;
    if (place === 'area' && strike) {
      const box = placeBox(strike.hitbox, origin, facing);
      x = box.x + box.width * (0.08 + 0.84 * Math.random());
    }
    x += chance(spread.x);
    // An area is chosen first and then its ground, so what falls lands there: see offset
    const groundX = place === 'area' ? x : x + offset.x * facing;
    if (onGround) y = floorAt(this.options.terrain, groundX, y, STEP_HEIGHT) ?? y;
    return { x: x + offset.x * facing, y: y + offset.y + chance(spread.y) };
  }
}

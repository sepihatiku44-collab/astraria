import { npcs, startContent } from '@aetheria/content';
import {
  createFixedStep,
  createWorld,
  directionOf,
  directionTo,
  feetOf,
  npcInReach,
  STEPS_PER_SECOND,
  stepWorld,
  type GameEvent,
  type Point,
} from '@aetheria/game-rules';
import Phaser from 'phaser';
import type { AudioEngine } from '../audio/audio-engine';
import type { SettingsStore } from '../settings/settings-store';
import { ActorView } from './actor-view';
import { AttackEffects } from './attack-effects';
import { NO_GAME_INPUT, type Controls, type GameInput } from './controls';
import { DEPTH } from './depth';
import { FightSigns } from './fight-signs';
import { createHudStore, readHud, type HudDialogue } from './hud-store';
import { MapView } from './map-view';
import { frameOf, gamePicture, loadPictures } from './pictures';
import { leapHeight, MELT_MS, monsterPose, playerPose } from './poses';
import { Effects } from './vfx/effects';
import { AutoQuality, VFX_QUALITY, type VfxQuality } from './vfx/quality';

const MAX_STEPS = 6;
/** The pictures stand still so long when a strong hit lands. The rules go on. */
const HIT_STOP_MS = { 'crescent-strike': 90, other: 40 };
const FLASH_MS = 70;
/** How fast the camera follows: the part of the way that is left after a second. */
const CAMERA_LEFT = 0.002;
const LOOK_AHEAD = 22;
/** The middle of the hero, not the feet, is the middle of the screen. */
const CAMERA_UP = 18;
/** Where the title looks. */
const TITLE_VIEW = { x: 576, y: 520 };
const STEP_SOUND_MS = 290;

export interface GameStatus {
  x: number;
  y: number;
  facing: string;
  state: string;
  monsters: number;
  /** The way to the nearest monster that is alive. */
  nearest: string;
  /** How many effects are visible. */
  effects: string;
  slowestFrameMs: number;
}

interface SceneOptions {
  settings: SettingsStore;
  controls: Controls;
  audio: AudioEngine;
  onReady(): void;
  onError(): void;
}

/** Shows the world of the rules. It holds no rules of its own. */
export class WorldScene extends Phaser.Scene {
  private world = createWorld(startContent, 1);
  private readonly fixedStep = createFixedStep(STEPS_PER_SECOND, MAX_STEPS);
  readonly hud = createHudStore(readHud(this.world, { talkTo: null, dialogue: null, defeated: 0 }));
  private mode: 'title' | 'playing' = 'title';
  private paused = false;
  private debug = false;
  private dialogue: HudDialogue | null = null;
  private defeated = 0;
  private hitStopMs = 0;
  private timeMs = 0;
  private stepSoundMs = 0;
  private slowestFrameMs = 0;
  private shakeMs = 0;
  private shakePixels = 0;
  private readonly camera = { x: TITLE_VIEW.x, y: TITLE_VIEW.y };
  private readonly auto = new AutoQuality();
  /** Places of the last step, to draw smoothly between two steps. */
  private before: { player: Point; monsters: Point[] } = { player: { x: 0, y: 0 }, monsters: [] };
  /** Follows the drawn hero, for effects that move with them. */
  private readonly heroAnchor: Point = { x: 0, y: 0 };

  private effects!: Effects;
  private attacks!: AttackEffects;
  private mapView!: MapView;
  private signs!: FightSigns;
  private heroView!: ActorView;
  private monsterViews: ActorView[] = [];
  private npcViews = new Map<string, ActorView>();
  private talkSign!: Phaser.GameObjects.Image;
  private debugLines!: Phaser.GameObjects.Graphics;

  constructor(private readonly options: SceneOptions) {
    super('world');
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, () => this.options.onError());
    loadPictures(this.load);
  }

  create() {
    const { settings, onReady, audio } = this.options;
    this.effects = new Effects(
      this,
      () => this.quality(),
      () => settings.get().effectOpacity / 100,
    );
    this.attacks = new AttackEffects(
      this.effects,
      () => settings.get(),
      (ms, pixels) => {
        if (!settings.get().shake) return;
        this.shakeMs = ms;
        this.shakePixels = pixels;
      },
    );
    const { map } = this.world;
    this.mapView = new MapView(this, map, this.effects);
    this.signs = new FightSigns(this);
    this.heroView = new ActorView(this, `${this.world.hero.id}-idle-s`);
    this.monsterViews = this.world.monsters.map(
      ({ definition }) => new ActorView(this, `${definition.id}-idle-s`),
    );
    for (const { npcId } of map.npcs) {
      this.npcViews.set(npcId, new ActorView(this, `${npcId}-idle-s`));
    }
    const sign = gamePicture('icon-talk');
    this.talkSign = this.add.image(0, 0, sign.texture, frameOf(sign)).setDepth(DEPTH.marker);
    this.debugLines = this.add.graphics().setDepth(DEPTH.debug);
    this.remember();
    audio.setLoop('music', 'harbor-theme');
    audio.setLoop('ambience', 'harbor-waves');
    onReady();
  }

  canControl(): boolean {
    return this.mode === 'playing' && !this.paused && this.dialogue === null;
  }

  play() {
    this.restart('playing');
  }
  showTitle() {
    this.restart('title');
  }

  private restart(mode: 'title' | 'playing') {
    this.mode = mode;
    this.world = createWorld(startContent, Math.floor(Math.random() * 2 ** 31));
    this.dialogue = null;
    this.defeated = 0;
    this.hitStopMs = 0;
    this.setPaused(false);
    this.effects.clear();
    this.attacks.clear();
    this.options.controls.releaseAll();
    this.remember();
    this.updateHud();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.options.controls.releaseAll();
    this.options.audio.setQuiet(paused);
  }

  setDebug(debug: boolean) {
    this.debug = debug;
    this.debugLines?.clear();
  }

  endDialogue() {
    this.dialogue = null;
    this.options.controls.releaseAll();
    this.updateHud();
  }

  takeStatus(): GameStatus {
    const { player, monsters } = this.world;
    const ways = monsters
      .filter(({ state }) => state !== 'dead')
      .map(({ position: { x, y } }) =>
        [x - player.position.x, y - player.position.y].map(Math.round),
      )
      .sort(([ax = 0, ay = 0], [bx = 0, by = 0]) => Math.hypot(ax, ay) - Math.hypot(bx, by));
    const status = {
      x: Math.round(player.position.x),
      y: Math.round(player.position.y),
      facing: directionOf(player.facing),
      state:
        player.defeatedMs !== null
          ? 'defeated'
          : (player.attack?.skill.id ?? (player.walking ? 'walk' : 'idle')),
      monsters: ways.length,
      nearest: ways[0]?.join(' ') ?? '',
      effects: this.effects ? `${this.effects.sprites.count}+${this.effects.motes.count}` : '0',
      slowestFrameMs: this.slowestFrameMs,
    };
    this.slowestFrameMs = 0;
    return status;
  }

  override update(_time: number, deltaMs: number) {
    this.slowestFrameMs = Math.max(this.slowestFrameMs, deltaMs);
    this.auto.addFrame(deltaMs);
    if (this.paused) return;
    this.timeMs += deltaMs;
    const between = this.fixedStep.advance(deltaMs, (seconds) => {
      this.remember();
      const input = this.readInput();
      stepWorld(this.world, input, seconds);
      if (input.interact) this.talk();
      for (const event of this.world.events) this.react(event);
    });
    this.attacks.update(deltaMs);
    this.effects.update(deltaMs);
    this.draw(between, deltaMs);
    this.updateHud();
  }

  private readInput(): GameInput {
    const input = this.options.controls.take();
    return this.canControl() ? input : NO_GAME_INPUT;
  }

  private quality(): VfxQuality {
    const { effects } = this.options.settings.get();
    return VFX_QUALITY[effects === 'auto' ? this.auto.level : effects];
  }

  private remember() {
    const { player, monsters } = this.world;
    this.before = {
      player: { ...player.position },
      monsters: monsters.map(({ position }) => ({ ...position })),
    };
  }

  private talk() {
    const { map, player } = this.world;
    const near = player.defeatedMs === null ? npcInReach(map, player.position) : null;
    const npc = near && npcs.find(({ id }) => id === near.npcId);
    if (!npc || !near) return;
    player.facing = directionTo(player.position, near);
    player.walking = false;
    this.dialogue = { npcId: npc.id, speaker: npc.name, role: npc.role, lines: npc.greeting };
    this.options.controls.releaseAll();
    this.options.audio.play('talk');
  }

  /** Turns what happened into light, sound and shaking. */
  private react(event: GameEvent) {
    const { world, attacks } = this;
    switch (event.type) {
      case 'attack-started': {
        const skill = [world.hero.basicAttack, ...world.hero.skills].find(
          ({ id }) => id === event.skillId,
        );
        if (!skill) return;
        attacks.started(skill.id, this.heroAnchor, skill.startupMs);
        const swings = ['slash-1', 'slash-2', 'slash-3'];
        const swing = swings[Math.floor(Math.random() * swings.length)] ?? 'slash-1';
        this.playAt(skill.id === world.hero.basicAttack.id ? swing : skill.sfxId, event.at);
        return;
      }
      case 'attack-struck':
        attacks.struck(event.skillId, event.at, event.facing);
        return;
      case 'monster-hit': {
        const strong = event.skillId === 'crescent-strike';
        attacks.monsterHit(event.skillId, event.at, event.damage, event.critical);
        if (this.options.settings.get().flashes)
          this.monsterViews[event.monsterId - 1]?.flash(FLASH_MS);
        this.hitStopMs = strong ? HIT_STOP_MS['crescent-strike'] : HIT_STOP_MS.other;
        this.playAt(strong || event.critical ? 'hit-heavy' : 'hit', event.at);
        return;
      }
      case 'monster-defeated':
        this.defeated++;
        attacks.monsterDefeated(event.at);
        this.playAt('splash', event.at);
        return;
      case 'monster-alerted':
        this.playAt('notice', event.at);
        return;
      case 'monster-leaped':
        this.playAt('jump', event.at);
        return;
      case 'monster-landed':
        attacks.landed(event.at);
        this.playAt('enemy-attack', event.at);
        return;
      case 'monster-returned':
        attacks.appeared(event.at);
        return;
      case 'player-hit':
        attacks.playerHit(event.at, event.damage);
        this.playAt('hurt', event.at);
        return;
      case 'player-defeated':
        this.playAt('player-defeated', event.at);
        return;
      case 'player-respawned':
        this.remember();
        attacks.appeared(event.at);
        this.playAt('respawn', event.at);
        return;
      case 'refused':
        this.playAt('refused', world.player.position);
    }
  }

  private playAt(id: string, at: Point) {
    const half = this.scale.width / 2;
    const [dx, dy] = [at.x - this.camera.x, at.y - this.camera.y];
    const far = Math.hypot(dx, dy) / half;
    if (far > 2 || this.mode === 'title') return;
    this.options.audio.play(id, { pan: dx / half, volume: far < 1 ? 1 : 2 - far });
  }

  private draw(between: number, deltaMs: number) {
    const { world, before } = this;
    const { player, monsters } = world;
    const mix = (from: Point, to: Point): Point =>
      // Somebody who is suddenly far away was put there: no sliding over the map
      Math.hypot(to.x - from.x, to.y - from.y) > 40
        ? to
        : { x: from.x + (to.x - from.x) * between, y: from.y + (to.y - from.y) * between };
    const hero = mix(before.player, player.position);
    Object.assign(this.heroAnchor, hero);
    const stopped = this.hitStopMs > 0;
    this.hitStopMs = Math.max(0, this.hitStopMs - deltaMs);

    if (!stopped) {
      // Blinks while nothing can hit the hero. Calmer without flashes
      const { flashes } = this.options.settings.get();
      const safe = player.safeMs > 0 && player.defeatedMs === null && player.hurtMs === 0;
      const alpha = safe ? (flashes && Math.floor(this.timeMs / 80) % 2 ? 0.45 : 0.8) : 1;
      this.heroView.show(playerPose(player, world.hero.id), hero.x, hero.y, deltaMs, 0, alpha);
      monsters.forEach((monster, index) => {
        const { x, y } = mix(before.monsters[index] ?? monster.position, monster.position);
        const gone = monster.state === 'dead' && monster.stateMs > MELT_MS;
        const pose = monsterPose(monster);
        this.monsterViews[index]?.show(pose, x, y, deltaMs, leapHeight(monster), gone ? 0 : 1);
      });
    }
    this.signs.draw(world);
    this.drawPeople(hero, deltaMs);
    this.mapView.update(deltaMs, hero, this.quality(), this.options.settings.get().reducedMotion);
    this.moveCamera(hero, deltaMs);
    this.soundOfSteps(deltaMs);
    if (this.debug) this.drawDebug();
  }

  private drawPeople(hero: Point, deltaMs: number) {
    const { map } = this.world;
    const near = this.mode === 'playing' && !this.dialogue ? npcInReach(map, hero) : null;
    for (const { npcId, x, y } of map.npcs) {
      const talking = this.dialogue?.npcId === npcId;
      const greets = talking || near?.npcId === npcId;
      const direction = greets ? directionOf(directionTo({ x, y }, hero)) : 's';
      const clip =
        talking || (near?.npcId === npcId && this.timeMs % 4000 < 1000) ? 'talk' : 'idle';
      this.npcViews
        .get(npcId)
        ?.show({ pictureId: `${npcId}-${clip}-${direction}`, frame: null }, x, y, deltaMs);
    }
    this.talkSign.setVisible(near !== null);
    if (near)
      this.talkSign.setPosition(near.x, Math.round(near.y - 58 + Math.sin(this.timeMs / 260) * 2));
  }

  private moveCamera(hero: Point, deltaMs: number) {
    const { reducedMotion } = this.options.settings.get();
    const { player, obstacles } = this.world;
    let goal: Point;
    if (this.mode === 'title') {
      const turn = reducedMotion ? 0 : this.timeMs / 9000;
      goal = { x: TITLE_VIEW.x + Math.sin(turn) * 70, y: TITLE_VIEW.y + Math.sin(turn * 0.7) * 26 };
    } else {
      const ahead = reducedMotion || !player.walking ? 0 : LOOK_AHEAD;
      goal = {
        x: hero.x + player.facing.x * ahead,
        y: hero.y - CAMERA_UP + player.facing.y * ahead,
      };
    }
    const share = 1 - CAMERA_LEFT ** (deltaMs / 1000);
    this.camera.x += (goal.x - this.camera.x) * share;
    this.camera.y += (goal.y - this.camera.y) * share;
    const { width, height } = this.scale;
    // Never shows anything outside of the map. A map that is smaller than the screen is centered
    const keep = (middle: number, view: number, size: number) =>
      view >= size ? size / 2 : Math.min(size - view / 2, Math.max(view / 2, middle));
    this.camera.x = keep(this.camera.x, width, obstacles.width);
    this.camera.y = keep(this.camera.y, height, obstacles.height);
    this.shakeMs = Math.max(0, this.shakeMs - deltaMs);
    const power = this.shakeMs > 0 ? this.shakePixels * Math.min(1, this.shakeMs / 120) : 0;
    const wobble = () => Math.round((Math.random() * 2 - 1) * power);
    this.cameras.main.setScroll(
      Math.round(this.camera.x - width / 2) + wobble(),
      Math.round(this.camera.y - height / 2) + wobble(),
    );
  }

  private soundOfSteps(deltaMs: number) {
    const { player } = this.world;
    if (!player.walking) {
      this.stepSoundMs = 0;
      return;
    }
    this.stepSoundMs += deltaMs;
    if (this.stepSoundMs < STEP_SOUND_MS) return;
    this.stepSoundMs = 0;
    this.playAt('step', player.position);
  }

  /** Shows what the rules see: solids, feet and the arc of an attack. */
  private drawDebug() {
    const { obstacles, player, monsters, hero } = this.world;
    const lines = this.debugLines.clear();
    lines.lineStyle(1, 0xff40a0, 0.6);
    for (const box of new Set(obstacles.byTile.flat())) {
      lines.strokeRect(box.x, box.y, box.width, box.height);
    }
    lines.lineStyle(1, 0x40ff90, 1);
    const bodies = [
      feetOf(player.position, hero.radius),
      ...monsters.map(({ position, definition }) => feetOf(position, definition.radius)),
    ];
    for (const { x, y, width, height } of bodies) lines.strokeRect(x, y, width, height);
  }

  private updateHud() {
    const { map, player } = this.world;
    const near =
      this.dialogue || player.defeatedMs !== null ? null : npcInReach(map, player.position);
    const talkTo = near ? (npcs.find(({ id }) => id === near.npcId)?.name ?? null) : null;
    this.hud.set(readHud(this.world, { talkTo, dialogue: this.dialogue, defeated: this.defeated }));
  }
}

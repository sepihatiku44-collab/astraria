import { gear, gearSets, heroRig, npcs, startContent } from '@aetheria/content';
import {
  acceptQuest,
  completeQuest,
  completeSet,
  createFixedStep,
  createWorld,
  DIRECTIONS,
  directionOf,
  directionTo,
  feetOf,
  npcInReach,
  questOf,
  STEPS_PER_SECOND,
  stepWorld,
  takeOff,
  wear,
  type GameEvent,
  type Point,
} from '@aetheria/game-rules';
import type { GearSlot } from '@aetheria/shared';
import Phaser from 'phaser';
import type { AudioEngine } from '../audio/audio-engine';
import type { SettingsStore } from '../settings/settings-store';
import { ActorView, type Mood } from './actor-view';
import { AttackEffects, isHeavy } from './attack-effects';
import { NO_GAME_INPUT, type Controls, type GameInput } from './controls';
import { DEPTH } from './depth';
import { FightSigns } from './fight-signs';
import { HeroView, type Auras } from './hero-view';
import {
  createHudStore,
  nameOfNpc,
  quickItemOf,
  readHud,
  type HudDialogue,
  type HudReward,
  type HudToast,
} from './hud-store';
import { MapView } from './map-view';
import { DropViews } from './drop-views';
import { frameOf, gamePicture, loadGear, loadPictures, startGearIds } from './pictures';
import { leapHeight, MELT_MS, monsterPose, playerPose } from './poses';
import { Effects } from './vfx/effects';
import { AutoQuality, VFX_QUALITY, type VfxQuality } from './vfx/quality';

const MAX_STEPS = 6;
/** The pictures stand still so long when a strong hit lands. The rules go on. */
const HIT_STOP_MS = { heavy: 90, other: 40 };
/** A dash leaves a pale copy this often. */
const GHOST_EVERY_MS = 50;
const GHOST_TINT = 0x9cf4dc;
const FLASH_MS = 70;
/** How fast the camera follows: the part of the way that is left after a second. */
const CAMERA_LEFT = 0.002;
const LOOK_AHEAD = 22;
/** The middle of the hero, not the feet, is the middle of the screen. */
const CAMERA_UP = 24;
/** Where the title looks. */
const TITLE_VIEW = { x: 576, y: 490 };
const STEP_SOUND_MS = 290;
/** The aura of a buff gets weaker in this time before it ends. */
const BUFF_FADES_MS = 1800;
/** An aura lets a small light rise this often. */
const SHIMMER_MS = 200;
/** What the hero can show in the mirror of the wardrobe, and how fast attacks play there. */
export const MIRROR_CLIPS = ['idle', 'walk', 'swing', 'crescent', 'nova'] as const;
export type MirrorClip = (typeof MIRROR_CLIPS)[number];
const MIRROR_FRAME_MS = 95;
/** The camera goes this much closer to the mirror, and holds the hero at this part of the screen. */
const MIRROR_ZOOM = 2;
const MIRROR_PLACE = { wide: { x: 0.2, y: 0.46 }, tall: { x: 0.5, y: 0.23 } };

export interface GameStatus {
  map: string;
  x: number;
  y: number;
  facing: string;
  state: string;
  monsters: number;
  /** The way to the nearest living monster of each kind: "id x y,id x y". */
  nearest: string;
  /** The way to the nearest thing on the ground. */
  drop: string;
  /** How many effects are visible. */
  effects: string;
  slowestFrameMs: number;
  /** What shines around the hero. */
  auras: string;
  /** The layers of the hero, from back to front. */
  layers: string;
}

interface SceneOptions {
  settings: SettingsStore;
  controls: Controls;
  audio: AudioEngine;
  onReady(): void;
  onError(): void;
}

const TOAST_MS = { small: 2600, warning: 2600, big: 2800 };
const MOST_TOASTS = 4;
const MAP_FADE_MS = 380;

const aura = (id: string, strength: number) => ({ id, strength });

/** Shows the world of the rules. It holds no rules of its own. */
export class WorldScene extends Phaser.Scene {
  private world = createWorld(startContent, 1);
  private readonly fixedStep = createFixedStep(STEPS_PER_SECOND, MAX_STEPS);
  readonly hud = createHudStore(
    readHud(this.world, { talkTo: null, dialogue: null, defeated: 0, toasts: [] }),
  );
  private mode: 'title' | 'playing' = 'title';
  private paused = false;
  private debug = false;
  private dialogue: HudDialogue | null = null;
  private defeated = 0;
  private toasts: (HudToast & { key: string; count: number; leftMs: number })[] = [];
  private lastToastId = 0;
  private hitStopMs = 0;
  private timeMs = 0;
  private stepSoundMs = 0;
  private shimmerMs = 0;
  private shimmers = 0;
  private ghostMs = 0;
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
  private mapView: MapView | null = null;
  private drops!: DropViews;
  private signs!: FightSigns;
  private heroView!: HeroView;
  /** The wardrobe is open: the world waits, and the hero turns in front of the camera. */
  private mirror: { turn: number; clip: MirrorClip; ms: number } | null = null;
  private monsterViews: ActorView[] = [];
  private npcViews = new Map<string, ActorView>();
  private talkSign!: Phaser.GameObjects.Image;
  private questSigns = new Map<string, Phaser.GameObjects.Image>();
  private debugLines!: Phaser.GameObjects.Graphics;

  constructor(private readonly options: SceneOptions) {
    super('world');
  }

  preload() {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, this.options.onError);
    loadPictures(this.load);
  }

  create() {
    const { settings, onReady, onError, audio } = this.options;
    // Later downloads are single things to wear. The game goes on without them
    this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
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
    this.signs = new FightSigns(this);
    this.heroView = new HeroView(this, this.world.hero.look);
    this.drops = new DropViews(this);
    const sign = gamePicture('icon-talk');
    this.talkSign = this.add.image(0, 0, sign.texture, frameOf(sign)).setDepth(DEPTH.marker);
    this.debugLines = this.add.graphics().setDepth(DEPTH.debug);
    audio.setLoop('music', 'harbor-theme');
    this.showMap();
    void loadGear(this, startGearIds).then(onReady);
  }

  /** Puts up the map that the world is on now, and everyone who lives there. */
  private showMap() {
    const { map, monsters } = this.world;
    const people = [...this.monsterViews, ...this.npcViews.values(), ...this.questSigns.values()];
    for (const old of people) old.destroy();
    this.npcViews.clear();
    this.questSigns.clear();
    this.mapView?.destroy();
    this.mapView = new MapView(this, map, this.effects, (portalId) => this.isOpen(portalId));
    this.monsterViews = monsters.map(({ definition }) => new ActorView(this, definition.id));
    for (const { npcId } of map.npcs) {
      this.npcViews.set(npcId, new ActorView(this, npcId));
      const sign = gamePicture('quest-new');
      const image = this.add.image(0, 0, sign.texture, frameOf(sign)).setDepth(DEPTH.marker);
      this.questSigns.set(npcId, image);
    }
    this.options.audio.setLoop('ambience', map.ambienceId);
    this.remember();
  }

  private isOpen(portalId: string): boolean {
    const { map, player } = this.world;
    const quest = map.portals.find(({ id }) => id === portalId)?.afterQuest;
    return quest === undefined || player.quests[quest]?.completed === true;
  }

  canControl(): boolean {
    return this.mode === 'playing' && !this.paused && !this.mirror && this.dialogue === null;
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
    this.mirror = null;
    this.defeated = 0;
    this.toasts = [];
    this.hitStopMs = 0;
    this.setPaused(false);
    this.heroView?.ghosts.clear();
    this.effects.clear();
    this.attacks.clear();
    this.options.controls.releaseAll();
    if (this.mapView) this.showMap();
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

  /** agreed: the player accepts the quest, or takes the reward. */
  endDialogue(agreed = false) {
    const quest = this.dialogue?.quest;
    this.dialogue = null;
    if (quest && agreed) {
      this.world.events = [];
      if (quest.kind === 'offer') acceptQuest(this.world, quest.id);
      else completeQuest(this.world, quest.id);
      for (const event of this.world.events) this.react(event);
    }
    this.options.controls.releaseAll();
    this.updateHud();
  }

  /** Opens or closes the wardrobe. */
  setMirror(open: boolean) {
    const { player } = this.world;
    if (open && (player.defeatedMs !== null || this.mode !== 'playing')) return;
    this.mirror = open ? { turn: DIRECTIONS.indexOf('s'), clip: 'idle', ms: 0 } : null;
    this.options.controls.releaseAll();
  }

  turnMirror(steps: number) {
    if (this.mirror) this.mirror.turn += steps + DIRECTIONS.length;
  }

  showInMirror(clip: MirrorClip) {
    if (this.mirror) Object.assign(this.mirror, { clip, ms: 0 });
  }

  /** The rules decide whether something can be worn. */
  wear(gearId: string) {
    this.playSoundOf(wear(this.world, gearId));
  }
  takeOff(slot: GearSlot) {
    this.playSoundOf(takeOff(this.world, slot));
  }
  private playSoundOf(done: boolean) {
    if (!done) this.options.audio.play('refused');
    this.updateHud();
  }

  takeStatus(): GameStatus {
    const { player, monsters } = this.world;
    const waysTo = (list: readonly { position: Point }[]) =>
      list
        .map(({ position: { x, y } }) =>
          [x - player.position.x, y - player.position.y].map(Math.round),
        )
        .sort(([ax = 0, ay = 0], [bx = 0, by = 0]) => Math.hypot(ax, ay) - Math.hypot(bx, by));
    const alive = monsters.filter(({ state }) => state !== 'dead');
    const kinds = [...new Set(alive.map(({ definition }) => definition.id))];
    const ways = kinds.map((id) => {
      const [way = []] = waysTo(alive.filter(({ definition }) => definition.id === id));
      return [id, ...way].join(' ');
    });
    const status = {
      map: this.world.map.id,
      x: Math.round(player.position.x),
      y: Math.round(player.position.y),
      facing: directionOf(player.facing),
      state:
        player.defeatedMs !== null
          ? 'defeated'
          : player.dash
            ? 'dash'
            : (player.attack?.skill.id ?? (player.walking ? 'walk' : 'idle')),
      monsters: alive.length,
      nearest: ways.join(','),
      drop: waysTo(this.world.drops)[0]?.join(' ') ?? '',
      effects: this.effects ? `${this.effects.sprites.count}+${this.effects.motes.count}` : '0',
      slowestFrameMs: this.slowestFrameMs,
      auras: this.heroView?.auras.join(' ') ?? '',
      layers: this.heroView && !this.heroView.loading ? this.heroView.sprites.join(' ') : '',
    };
    this.slowestFrameMs = 0;
    return status;
  }

  override update(_time: number, deltaMs: number) {
    this.slowestFrameMs = Math.max(this.slowestFrameMs, deltaMs);
    this.auto.addFrame(deltaMs);
    if (this.paused) return;
    this.timeMs += deltaMs;
    if (this.mirror) return this.drawMirror(this.mirror, deltaMs);
    const between = this.fixedStep.advance(deltaMs, (seconds) => {
      this.remember();
      const input = this.readInput();
      stepWorld(this.world, input, seconds);
      if (input.interact) this.talk();
      for (const event of this.world.events) this.react(event);
    });
    this.toasts = this.toasts.filter((toast) => (toast.leftMs -= deltaMs) > 0);
    this.attacks.update(deltaMs);
    this.effects.update(deltaMs);
    this.draw(between, deltaMs);
    this.updateHud();
  }

  private readInput(): GameInput {
    const input = this.options.controls.take();
    if (!this.canControl()) return NO_GAME_INPUT;
    const quick = input.quickItem ? (quickItemOf(this.world)?.id ?? null) : null;
    return { ...input, useItem: input.useItem ?? quick };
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
    this.dialogue = {
      ...{ npcId: npc.id, speaker: npc.name, role: npc.role },
      ...this.whatToSay(npc.id, npc.greeting),
    };
    this.options.controls.releaseAll();
    this.options.audio.play('talk');
  }

  private whatToSay(npcId: string, greeting: readonly string[]) {
    const wish = questOf(this.world, npcId);
    if (!wish) return { lines: greeting, quest: null };
    const { state, quest } = wish;
    if (state === 'accepted') return { lines: quest.reminder, quest: null };
    const { experience, coins, items, gearIds } = quest.rewards;
    const rewards: HudReward[] = [
      { picture: null, text: `${experience} EXP` },
      { picture: 'item-coin', text: `${coins}` },
      ...items.map(({ itemId, count }) => ({
        ...{ picture: `item-${itemId}`, text: `${count} ${this.nameOfItem(itemId)}` },
      })),
      ...gearIds.map((id) => ({
        ...{ picture: `gear-${id}`, text: gear.find((item) => item.id === id)?.name ?? id },
      })),
    ];
    const kind = state === 'ready' ? ('reward' as const) : ('offer' as const);
    return {
      lines: kind === 'reward' ? quest.done : quest.offer,
      quest: { id: quest.id, kind, name: quest.name, rewards },
    };
  }

  private nameOfItem = (itemId: string) =>
    this.world.content.items.find(({ id }) => id === itemId)?.name ?? itemId;
  private nameOfQuest = (questId: string) =>
    this.world.content.quests.find(({ id }) => id === questId)?.name ?? questId;

  /** The same kind of thing again counts up instead of a second line. */
  private toast(kind: HudToast['kind'], text: string, count = 0) {
    const same = this.toasts.find((toast) => toast.key === text);
    const sum = count + (same?.count ?? 0);
    const id = same?.id ?? ++this.lastToastId;
    const shown = count > 0 ? `+${sum} ${text}` : text;
    const next = { id, kind, text: shown, key: text, count: sum, leftMs: TOAST_MS[kind] };
    const others = this.toasts.filter((toast) => toast !== same);
    this.toasts = [...others, next].slice(-MOST_TOASTS);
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
      case 'dashed':
        attacks.brokenOff(this.heroAnchor);
        attacks.dashed(event.at, event.facing);
        this.ghostMs = GHOST_EVERY_MS;
        this.playAt(world.hero.dash.sfxId, event.at);
        return;
      case 'attack-struck':
        attacks.struck(event.skillId, event.at, event.facing);
        return;
      case 'monster-hit': {
        const strong = isHeavy(event.skillId);
        attacks.monsterHit(event.skillId, event.at, event.damage, event.critical);
        if (this.options.settings.get().flashes)
          this.monsterViews[event.monsterId - 1]?.flash(FLASH_MS);
        this.hitStopMs = strong ? HIT_STOP_MS.heavy : HIT_STOP_MS.other;
        this.playAt(strong || event.critical ? 'hit-heavy' : 'hit', event.at);
        return;
      }
      case 'monster-defeated':
        this.defeated++;
        attacks.monsterDefeated(this.kindOf(event.monsterId), event.at);
        this.playAt(
          this.kindOf(event.monsterId) === 'puddle-puff' ? 'splash' : 'enemy-defeated',
          event.at,
        );
        return;
      case 'monster-alerted':
        this.playAt('notice', event.at);
        return;
      case 'monster-struck':
        this.playAt(this.kindOf(event.monsterId) === 'puddle-puff' ? 'jump' : 'snort', event.at);
        return;
      case 'monster-landed':
        attacks.landed(this.kindOf(event.monsterId), event.at);
        this.playAt('enemy-attack', event.at);
        return;
      case 'monster-returned':
        attacks.appeared(event.at);
        return;
      case 'player-hit':
        attacks.playerHit(event.at, event.damage, event.guarded);
        this.playAt('hurt', event.at);
        return;
      case 'buff-started':
        return; // The strike of its skill has already shown it
      case 'buff-ended':
        attacks.faded(event.buffId, event.at);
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
        if (event.reason === 'missing') this.toast('warning', 'You have none left');
        this.playAt('refused', world.player.position);
        return;
      case 'experience':
        this.toast('small', 'EXP', event.amount);
        return;
      case 'level-up':
        attacks.leveledUp(event.at);
        this.toast('big', `Level ${event.level}!`);
        this.playAt('level-up', event.at);
        return;
      case 'loot-taken': {
        const name = event.itemId === null ? 'coins' : this.nameOfItem(event.itemId);
        attacks.taken(event.at);
        this.toast('small', name, event.count);
        this.playAt('coin', event.at);
        return;
      }
      case 'item-used': {
        const use = world.content.items.find(({ id }) => id === event.itemId)?.use;
        attacks.appeared(event.at);
        if (use) this.playAt(use.sfxId, event.at);
        return;
      }
      case 'quest-accepted':
        this.toast('big', this.nameOfQuest(event.questId));
        this.playAt('quest-step', world.player.position);
        return;
      case 'quest-progress':
        return; // The list of quests shows it
      case 'quest-ready':
        this.toast('small', `${this.nameOfQuest(event.questId)}: ready!`);
        this.playAt('quest-step', world.player.position);
        return;
      case 'quest-completed':
        this.toast('big', 'Quest completed!');
        this.playAt('quest-done', world.player.position);
        return;
      case 'portal-closed': {
        const portal = world.map.portals.find(({ id }) => id === event.portalId);
        const quest = world.content.quests.find(({ id }) => id === portal?.afterQuest);
        const helper = quest ? nameOfNpc(quest.npcId) : 'Somebody';
        this.toast('warning', `The gate is closed. ${helper} can open it.`);
        this.playAt('refused', event.at);
        return;
      }
      case 'map-entered':
        this.arrive();
    }
  }

  private arrive() {
    const { map, player } = this.world;
    this.attacks.clear();
    this.effects.clear();
    this.heroView.ghosts.clear();
    this.showMap();
    Object.assign(this.camera, player.position);
    this.cameras.main.fadeIn(MAP_FADE_MS, 12, 16, 40);
    this.toast('big', map.name);
    this.playAt('respawn', player.position);
  }

  private kindOf = (monsterId: number) => this.world.monsters[monsterId - 1]?.definition.id ?? '';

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
      // Has a blue light while nothing can hit the hero. It blinks, or is calm without flashes
      const { flashes } = this.options.settings.get();
      const safe = player.safeMs > 0 && player.defeatedMs === null && player.hurtMs === 0;
      const mood: Mood =
        safe && (!flashes || Math.floor(this.timeMs / 80) % 2 === 0) ? 'safe' : 'normal';
      this.heroView.dress(player.worn);
      this.heroView.show(playerPose(player), hero.x, hero.y, deltaMs, mood);
      this.shine(hero, deltaMs);
      this.leaveGhosts(deltaMs);
      monsters.forEach((monster, index) => {
        const { x, y } = mix(before.monsters[index] ?? monster.position, monster.position);
        const gone = monster.state === 'dead' && monster.stateMs > MELT_MS;
        const pose = monsterPose(monster);
        this.monsterViews[index]?.show(pose, x, y, deltaMs, leapHeight(monster), !gone);
      });
    }
    this.signs.draw(world, this.timeMs);
    this.drops.draw(world.drops, this.timeMs, this.options.settings.get().reducedMotion);
    this.drawPeople(hero, deltaMs);
    this.mapView?.update(deltaMs, hero, this.quality(), this.options.settings.get().reducedMotion);
    this.moveCamera(hero, deltaMs);
    this.soundOfSteps(deltaMs);
    if (this.debug) this.drawDebug();
  }

  private leaveGhosts(deltaMs: number) {
    const { extras } = this.quality();
    const { effectOpacity, reducedMotion } = this.options.settings.get();
    this.heroView.ghosts.update(deltaMs, effectOpacity / 100);
    if (!this.world.player.dash || !extras || reducedMotion) return;
    this.ghostMs += deltaMs;
    if (this.ghostMs < GHOST_EVERY_MS) return;
    this.ghostMs = 0;
    this.heroView.leaveGhost(GHOST_TINT);
  }

  private shine(hero: Point, deltaMs: number) {
    const { player } = this.world;
    const { reducedMotion, effectOpacity } = this.options.settings.get();
    const set = completeSet(player.worn, gear, gearSets);
    const buff = player.buffs.at(-1);
    const auras: Auras = {
      // The light comes with the pictures of the last piece, not before
      set: set && player.defeatedMs === null && !this.heroView.loading ? aura(set.id, 1) : null,
      // Never quite dark before the end: the player still has it
      buff: buff ? aura(buff.id, Math.min(1, 0.35 + (0.65 * buff.leftMs) / BUFF_FADES_MS)) : null,
    };
    const { extras } = this.quality();
    this.heroView.shine(auras, hero.x, hero.y, deltaMs, {
      ...{ opacity: effectOpacity / 100, still: reducedMotion, groundOnly: !extras },
    });
    this.shimmerMs += deltaMs;
    // They take turns when both shine
    const shining = [auras.set, auras.buff].filter((wish) => wish !== null);
    const wish = shining[this.shimmers % shining.length];
    if (!wish || reducedMotion || !extras || this.shimmerMs < SHIMMER_MS) return;
    this.shimmerMs = 0;
    this.shimmers++;
    this.attacks.shimmer(wish.id, hero);
  }

  /** The world stands still. Only the hero moves, near the camera. */
  private drawMirror(mirror: { turn: number; clip: MirrorClip; ms: number }, deltaMs: number) {
    const { player } = this.world;
    const direction = DIRECTIONS[mirror.turn % DIRECTIONS.length] ?? 's';
    mirror.ms += deltaMs;
    // Attacks follow the rules in a fight. Here they play by themselves, with a short rest
    const frames = heroRig.clips[mirror.clip]?.frames ?? 1;
    const playing = Math.floor(mirror.ms / MIRROR_FRAME_MS) % (frames + 4);
    const plays = heroRig.clips[mirror.clip]?.frameRate !== null;
    this.heroView.dress(player.worn);
    this.heroView.show(
      { clip: mirror.clip, direction, frame: plays ? null : Math.min(playing, frames - 1) },
      ...([player.position.x, player.position.y, deltaMs] as const),
    );
    this.shine(player.position, deltaMs);
    this.effects.motes.update(deltaMs);
    const { width, height } = this.scale;
    const place = width >= height ? MIRROR_PLACE.wide : MIRROR_PLACE.tall;
    this.cameras.main.setZoom(MIRROR_ZOOM).setScroll(
      // The camera zooms around its middle
      Math.round(player.position.x - ((place.x - 0.5) * width) / MIRROR_ZOOM - width / 2),
      Math.round(player.position.y - 34 - ((place.y - 0.5) * height) / MIRROR_ZOOM - height / 2),
    );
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
      this.npcViews.get(npcId)?.show({ clip, direction, frame: null }, x, y, deltaMs);
      const wish = questOf(this.world, npcId);
      const sign = this.questSigns.get(npcId);
      const shown = wish !== null && wish.state !== 'accepted' && !greets;
      sign?.setVisible(shown && this.mode === 'playing');
      if (sign && shown)
        sign
          .setFrame(frameOf(gamePicture(wish.state === 'ready' ? 'quest-ready' : 'quest-new')))
          .setPosition(x, Math.round(y - 74 + Math.sin(this.timeMs / 260) * 2));
    }
    this.talkSign.setVisible(near !== null);
    if (near)
      this.talkSign.setPosition(near.x, Math.round(near.y - 72 + Math.sin(this.timeMs / 260) * 2));
  }

  private moveCamera(hero: Point, deltaMs: number) {
    const { reducedMotion } = this.options.settings.get();
    const { player, obstacles } = this.world;
    let goal: Point;
    if (this.mode === 'title') {
      const turn = reducedMotion ? 0 : this.timeMs / 9000;
      goal = { x: TITLE_VIEW.x + Math.sin(turn) * 70, y: TITLE_VIEW.y + Math.sin(turn * 0.7) * 10 };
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
    this.cameras.main
      .setZoom(1)
      .setScroll(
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
    const { dialogue, defeated } = this;
    const toasts = this.toasts.map(({ id, kind, text }) => ({ id, kind, text }));
    this.hud.set(readHud(this.world, { talkTo, dialogue, defeated, toasts }));
  }
}

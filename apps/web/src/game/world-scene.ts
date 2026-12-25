import { gear, gearSets, heroRig, npcs } from '@aetheria/content';
import {
  attacksOf,
  completeSet,
  createFixedStep,
  DIRECTIONS,
  directionOf,
  directionTo,
  feetOf,
  findAim,
  heroOf,
  isHidden,
  npcInReach,
  questOf,
  STEPS_PER_SECOND,
  tempoOf,
  type GameEvent,
  type Identity,
  type Player,
  type Point,
} from '@aetheria/game-rules';
import { GRADES, type Appearance, type GearSlot, type WornGear } from '@aetheria/shared';
import Phaser from 'phaser';
import type { AudioEngine } from '../audio/audio-engine';
import type { SettingsStore } from '../settings/settings-store';
import { ActorView, type Mood } from './actor-view';
import { AttackEffects, isHeavy } from './attack-effects';
import { AttackViews } from './attack-views';
import { NO_GAME_INPUT, type Controls, type GameInput } from './controls';
import { DEPTH } from './depth';
import { FigureTextures } from './figure-textures';
import { LocalGame, type GameSource } from './game-source';
import { FightSigns } from './fight-signs';
import { HeroView, type Auras } from './hero-view';
import {
  createHudStore,
  GRADE_NAMES,
  nameOfNpc,
  quickItemOf,
  readHud,
  type HudDialogue,
  type HudReward,
  type HudToast,
} from './hud-store';
import { MapView } from './map-view';
import { NamePlate } from './name-plate';
import { DropViews } from './drop-views';
import {
  frameOf,
  gamePicture,
  loadGear,
  loadPictures,
  startGearIds,
  wornAtFirst,
} from './pictures';
import { helperPose, leapHeight, MELT_MS, monsterPose, playerPose, pounceHeight } from './poses';
import { Effects } from './vfx/effects';
import { AutoQuality, VFX_QUALITY, type VfxQuality } from './vfx/quality';

const MAX_STEPS = 6;
/** The pictures stand still so long when a strong hit lands. The rules go on. */
/** The blows of a combo come too fast to stop for long. */
const HIT_STOP_MS = { heavy: 90, other: 40, combo: 16 };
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
export const MIRROR_CLIPS = [
  'idle',
  'walk',
  'swing',
  'crescent',
  'nova',
  'cast',
  'shoot',
  'cleave',
] as const;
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
  /** Who fights for the hero, how far away they are, and what they do: "id x y state". */
  helpers: string;
  /** The other players, how far away they are, and what they wear: "name x y layers". */
  others: string;
}

interface SceneOptions {
  settings: SettingsStore;
  controls: Controls;
  audio: AudioEngine;
  onReady(): void;
  onError(): void;
}

const TOAST_MS = {
  ...{ small: 2600, warning: 2600, big: 2800 },
  ...{ 'grade-common': 2600, 'grade-uncommon': 3000 },
  ...{ 'grade-rare': 4000, 'grade-epic': 5000, 'grade-legendary': 6000 },
};
const MOST_TOASTS = 4;
const MAP_FADE_MS = 380;

const aura = (id: string, strength: number) => ({ id, strength });

const newGame = (identity?: Identity) =>
  new LocalGame(Math.floor(Math.random() * 2 ** 31), identity);

/** Another player on the same map. */
interface Friend {
  view: HeroView;
  plate: NamePlate;
  /** Follows the drawn figure, for effects that move with it. */
  anchor: Point;
  before: Point;
}

/** Somebody who fights for a player. */
interface HelperView {
  view: ActorView;
  before: Point;
  ageMs: number;
}
/** A helper that has just come gets solid in this time. */
const HELPER_COMES_MS = 180;

/** Shows the world of the rules. It holds no rules of its own. */
export class WorldScene extends Phaser.Scene {
  private source: GameSource = new LocalGame(1);
  private readonly fixedStep = createFixedStep(STEPS_PER_SECOND, MAX_STEPS);
  readonly hud = createHudStore(
    readHud(this.world, { talkTo: null, dialogue: null, defeated: 0, toasts: [], portrait: null }),
  );
  /** title: the town behind the menus. mirror: a hero in front of the camera. */
  private mode: 'title' | 'mirror' | 'playing' = 'title';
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
  /** What others do shakes and dims nothing here. */
  private otherAttacks!: AttackEffects;
  private attackViews!: AttackViews;
  private figures!: FigureTextures;
  private readonly friends = new Map<string, Friend>();
  private readonly helperViews = new Map<number, HelperView>();
  private ownPlate: NamePlate | null = null;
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

  private get world() {
    return this.source.world;
  }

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
    this.otherAttacks = new AttackEffects(
      this.effects,
      () => ({ flashes: false, shake: false, reducedMotion: true }),
      () => undefined,
    );
    this.attackViews = new AttackViews(this);
    this.signs = new FightSigns(this);
    this.figures = new FigureTextures(this);
    this.heroView = new HeroView(this, this.world.player.look, this.figures);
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
    for (const { view } of this.helperViews.values()) view.destroy();
    this.helperViews.clear();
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

  play(source: GameSource) {
    this.restart('playing', source);
  }
  practice(classId: string) {
    const { id, name, look } = heroOf(this.world.content, classId);
    this.play(newGame({ id: 'me', name, look, classId: id }));
  }
  showTitle() {
    this.restart('title', newGame());
  }

  /** A hero who is made or chosen stands in front of the camera. worn: null = the first clothes. */
  showHero(classId: string, look: Appearance, worn: WornGear | null) {
    if (this.mode !== 'mirror') {
      this.restart('mirror', newGame());
      this.mirror = { turn: DIRECTIONS.indexOf('s'), clip: 'idle', ms: 0 };
      void this.loadCallings();
    }
    const hero = heroOf(this.world.content, classId);
    Object.assign(this.world.player, { hero, look, worn: worn ?? hero.startGear });
    this.heroView?.setLook(look);
  }

  /** Somebody said something: it stands over their head for a while. */
  say(playerId: string, text: string) {
    const plate =
      playerId === this.world.player.id ? this.ownPlate : this.friends.get(playerId)?.plate;
    plate?.say(text);
  }

  private restart(mode: 'title' | 'mirror' | 'playing', source: GameSource) {
    this.mode = mode;
    this.source = source;
    this.heroView?.setLook(this.world.player.look);
    this.ownPlate?.destroy();
    this.ownPlate = null;
    if (source.online && this.scene.isActive()) {
      this.ownPlate = new NamePlate(this, this.world.player.name, true);
    }
    this.removeFriends();
    this.dialogue = null;
    this.mirror = null;
    this.defeated = 0;
    this.toasts = [];
    this.hitStopMs = 0;
    this.setPaused(false);
    this.heroView?.ghosts.clear();
    this.effects.clear();
    this.attackViews.clear();
    this.attacks.clear();
    this.otherAttacks.clear();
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
      if (quest.kind === 'offer') this.source.acceptQuest(quest.id);
      else this.source.completeQuest(quest.id);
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

  /** Everybody who can be chosen, one after the other, so whoever is shown now never waits for all. */
  private async loadCallings() {
    for (const ids of wornAtFirst) {
      if (!this.mirror || !this.sys.isActive()) return;
      await loadGear(this, ids);
    }
  }

  showInMirror(clip: MirrorClip) {
    if (this.mirror) Object.assign(this.mirror, { clip, ms: 0 });
  }

  /** The rules decide whether something can be worn. */
  wear(gearId: string) {
    this.playSoundOf(this.source.wear(gearId));
  }
  takeOff(slot: GearSlot) {
    this.playSoundOf(this.source.takeOff(slot));
  }
  arm(gearId: string, show: boolean) {
    this.playSoundOf(this.source.arm(gearId, show));
  }
  disarm(slot: GearSlot) {
    this.playSoundOf(this.source.disarm(slot));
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
      helpers: this.world.helpers
        .filter(({ playerId }) => playerId === player.id)
        .map(({ definition, position: { x, y }, attack, walking }) => {
          const way = [x - player.position.x, y - player.position.y].map(Math.round);
          return [definition.id, ...way, attack?.skill.id ?? (walking ? 'walk' : 'idle')].join(' ');
        })
        .join(','),
      others: [...this.friends.entries()]
        .map(([id, { view, anchor }]) => {
          const name = this.world.players.find((other) => other.id === id)?.name ?? '';
          const way = [anchor.x - player.position.x, anchor.y - player.position.y].map(Math.round);
          return [name, ...way, view.sprites.length].join(' ');
        })
        .join(','),
    };
    this.slowestFrameMs = 0;
    return status;
  }

  override update(_time: number, deltaMs: number) {
    this.slowestFrameMs = Math.max(this.slowestFrameMs, deltaMs);
    this.auto.addFrame(deltaMs);
    const waits = !this.source.online;
    if (this.paused && waits) return;
    this.timeMs += deltaMs;
    if (this.mirror && waits) return this.drawMirror(this.mirror, deltaMs);
    const between = this.fixedStep.advance(deltaMs, (seconds) => {
      this.remember();
      const input = this.readInput();
      this.source.step(input, seconds);
      if (input.interact) this.talk();
      for (const event of this.world.events) this.react(event);
    });
    this.toasts = this.toasts.filter((toast) => (toast.leftMs -= deltaMs) > 0);
    this.attacks.update(deltaMs);
    this.attackViews.update(deltaMs, this.options.settings.get().reducedMotion);
    this.otherAttacks.update(deltaMs);
    this.effects.update(deltaMs);
    this.draw(between, deltaMs);
    // The world goes on, but the hero stands before the mirror
    if (this.mirror) this.drawMirror(this.mirror, 0);
    this.updateHud();
  }

  private readInput(): GameInput {
    const input = this.options.controls.take();
    if (!this.canControl()) return NO_GAME_INPUT;
    const quick = input.quickItem ? (quickItemOf(this.world)?.id ?? null) : null;
    const { player } = this.world;
    const { basicAttack, skills } = player.hero;
    const skill = input.skillSlot === null ? null : skills[input.skillSlot - 1];
    const wanted = skill ?? (input.attack ? basicAttack : null);
    const wish = { x: input.moveX, y: input.moveY };
    const aim = wanted && findAim(this.world, player, wanted, wish);
    return { ...input, useItem: input.useItem ?? quick, aim };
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
    for (const { id, position } of this.world.players)
      Object.assign(this.friends.get(id)?.before ?? {}, position);
    for (const { id, position } of this.world.helpers)
      Object.assign(this.helperViews.get(id)?.before ?? {}, position);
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
    const wish = questOf(this.world, this.world.player, npcId);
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
    const { world } = this;
    const own = !('playerId' in event) || event.playerId === world.player.id;
    const by =
      'playerId' in event ? world.players.find(({ id }) => id === event.playerId) : undefined;
    const { hero } = by ?? world.player;
    const attacks = own ? this.attacks : this.otherAttacks;
    const anchor = own
      ? this.heroAnchor
      : (this.friends.get(event.playerId)?.anchor ?? { ...this.heroAnchor });
    switch (event.type) {
      case 'attack-started': {
        const skill = [hero.basicAttack, ...hero.skills].find(({ id }) => id === event.skillId);
        if (!skill) return;
        const tempo = by ? tempoOf(by) : 1;
        attacks.started(skill.id, anchor, skill.startupMs / tempo);
        const swings = ['slash-1', 'slash-2', 'slash-3'];
        const swing = swings[Math.floor(Math.random() * swings.length)] ?? 'slash-1';
        this.playAt(skill.sfxId === 'slash-1' ? swing : skill.sfxId, event.at);
        return;
      }
      case 'dashed':
        // The attacks of all others are in one list, so only the own one can be broken off
        if (own) attacks.brokenOff(anchor);
        attacks.dashed(hero.dash.id, event.at, event.facing);
        if (own) this.ghostMs = GHOST_EVERY_MS;
        this.playAt(hero.dash.sfxId, event.at);
        return;
      case 'attack-struck':
        attacks.struck(event.skillId, { ...event, anchor });
        return;
      case 'shot-burst':
        if (!attacks.sages.burst(event.skillId, event.at))
          attacks.callings.burst(event.skillId, event.at);
        attacks.finish.burst(event.skillId, event.at);
        this.playAt('burst', event.at);
        return;
      case 'field-struck': {
        const field = attacksOf(hero).find(({ id }) => id === event.skillId)?.field;
        const radius = field?.radius ?? 0;
        attacks.finish.fieldStruck(event.skillId, event.at, event.first, radius);
        const { blades, sages, callers } = attacks;
        if (
          !blades.fieldStruck(event.skillId, event.at, radius) &&
          !sages.fieldStruck(event.skillId, event.at, event.first, radius) &&
          !callers.fieldStruck(event.skillId, event.at, event.first, radius)
        )
          attacks.callings.fieldStruck(event.skillId, event.at, event.first, radius);
        return;
      }
      case 'chained':
        this.attackViews.lightning(event.points);
        return;
      case 'healed':
        attacks.callings.healed(event.at, own ? event.amount : null);
        return;
      case 'monster-hit': {
        const strong = isHeavy(event.skillId);
        attacks.monsterHit(event.skillId, event.at, own ? event.damage : null, event.critical);
        if (this.options.settings.get().flashes)
          this.monsterViews[event.monsterId - 1]?.flash(FLASH_MS);
        // Helpers strike all the time: only the own blows stop the pictures
        const skill = [hero.basicAttack, ...hero.skills].find(({ id }) => id === event.skillId);
        if (own && skill)
          this.hitStopMs = HIT_STOP_MS[skill.combo ? 'combo' : strong ? 'heavy' : 'other'];
        this.playAt(strong || event.critical ? 'hit-heavy' : 'hit', event.at);
        return;
      }
      case 'helper-came':
      case 'helper-left':
        attacks.callers.puff(event.helperId, event.at);
        return;
      case 'helper-started': {
        const skill = attacksOf(hero).find(({ id }) => id === event.skillId);
        if (skill) this.playAt(skill.sfxId, event.at);
        return;
      }
      case 'helper-struck':
        attacks.struck(event.skillId, { ...event, blow: 0, anchor: { ...event.at } });
        return;
      case 'monster-defeated':
        if (event.helpers.includes(world.player.id)) this.defeated++;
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
        attacks.playerHit(event.at, own ? event.damage : null, event.guarded);
        this.playAt('hurt', event.at);
        return;
      case 'buff-started':
        // The strike of its skill has already shown an own one. This one is from a friend
        if (!hero.skills.some(({ id }) => id === event.buffId))
          if (!attacks.callers.blessed(event.buffId, event.at))
            attacks.sages.blessed(event.buffId, event.at);
        return;
      case 'buff-ended':
        attacks.faded(event.buffId, event.at);
        return;
      case 'player-defeated':
        this.playAt('player-defeated', event.at);
        return;
      case 'player-respawned':
        if (own) this.remember();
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
        if (own) this.toast('big', `Level ${event.level}!`);
        this.playAt('level-up', event.at);
        return;
      case 'loot-taken': {
        const name = event.itemId === null ? 'coins' : this.nameOfItem(event.itemId);
        attacks.taken(event.at);
        this.toast('small', name, event.count);
        this.playAt('coin', event.at);
        return;
      }
      case 'gear-found': {
        const { gearId, grade, coins, at } = event;
        const name = world.content.gear.find(({ id }) => id === gearId)?.name ?? gearId;
        const great = GRADES.indexOf(grade) >= GRADES.indexOf('rare');
        attacks.taken(at);
        if (coins !== null) {
          this.toast('small', `${name} again: +${coins} coins`);
          this.playAt('coin', at);
          return;
        }
        if (great) attacks.appeared(at);
        this.toast(`grade-${grade}`, `${GRADE_NAMES[grade]}: ${name}`);
        this.playAt(great ? 'gear-great' : 'gear-found', at);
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
    this.otherAttacks.clear();
    this.attackViews.clear();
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
    if (far > 2 || this.mode !== 'playing') return;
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
    const { nudge } = this.source;
    const place = mix(before.player, player.position);
    const hero = { x: place.x + nudge.x, y: place.y + nudge.y };
    Object.assign(this.heroAnchor, hero);
    const stopped = this.hitStopMs > 0;
    this.hitStopMs = Math.max(0, this.hitStopMs - deltaMs);

    if (!stopped) {
      // Has a blue light while nothing can hit the hero. It blinks, or is calm without flashes
      const { flashes } = this.options.settings.get();
      const safe = player.safeMs > 0 && player.defeatedMs === null && player.hurtMs === 0;
      const mood: Mood =
        safe && (!flashes || Math.floor(this.timeMs / 80) % 2 === 0)
          ? 'safe'
          : isHidden(player)
            ? 'hidden'
            : 'normal';
      this.heroView.dress(player.worn);
      if (!this.mirror) this.heroView.show(playerPose(player), hero.x, hero.y, deltaMs, mood);
      this.shine(this.heroView, player, hero, deltaMs);
      this.shimmer(hero, deltaMs);
      this.leaveGhosts(deltaMs);
      monsters.forEach((monster, index) => {
        const { x, y } = mix(before.monsters[index] ?? monster.position, monster.position);
        const gone = monster.state === 'dead' && monster.stateMs > MELT_MS;
        const pose = monsterPose(monster);
        this.monsterViews[index]?.show(pose, x, y, deltaMs, leapHeight(monster), !gone);
      });
      this.drawHelpers(mix, deltaMs);
    }
    this.drawFriends(mix, deltaMs);
    this.ownPlate?.show(hero.x, hero.y, deltaMs, !this.mirror);
    const { effectOpacity } = this.options.settings.get();
    this.attackViews.draw(
      world,
      this.timeMs,
      (between * 1000) / STEPS_PER_SECOND,
      effectOpacity / 100,
    );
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

  /** The other players of this map. */
  private drawFriends(mix: (from: Point, to: Point) => Point, deltaMs: number) {
    const { player: own, players } = this.world;
    const here = new Set(players.map(({ id }) => id));
    for (const id of this.friends.keys()) if (!here.has(id)) this.removeFriend(id);
    for (const other of players) {
      if (other === own) continue;
      const { id, name, look, position, worn } = other;
      let friend = this.friends.get(id);
      if (!friend) {
        friend = {
          view: new HeroView(this, look, this.figures),
          plate: new NamePlate(this, name, false),
          ...{ anchor: { ...position }, before: { ...position } },
        };
        this.friends.set(id, friend);
      }
      const { view, plate, anchor, before } = friend;
      Object.assign(anchor, mix(before, position));
      view.dress(worn);
      const mood = isHidden(other) ? 'hidden' : 'normal';
      view.show(playerPose(other), anchor.x, anchor.y, deltaMs, mood);
      this.shine(view, other, anchor, deltaMs);
      plate.show(anchor.x, anchor.y, deltaMs);
    }
  }

  private drawHelpers(mix: (from: Point, to: Point) => Point, deltaMs: number) {
    const { helpers } = this.world;
    const here = new Set(helpers.map(({ id }) => id));
    for (const [id, { view }] of this.helperViews) {
      if (here.has(id)) continue;
      view.destroy();
      this.helperViews.delete(id);
    }
    for (const helper of helpers) {
      const { id, definition, position, hurry } = helper;
      let known = this.helperViews.get(id);
      if (!known) {
        const view = new ActorView(this, definition.id);
        this.helperViews.set(id, (known = { view, before: { ...position }, ageMs: 0 }));
      }
      known.ageMs += deltaMs;
      const { x, y } = mix(known.before, position);
      // Whoever is in a hurry also moves their feet faster
      const ms = deltaMs * (hurry?.share ?? 1);
      known.view.show(helperPose(helper), x, y, ms, pounceHeight(helper));
      known.view.fade(Math.min(1, known.ageMs / HELPER_COMES_MS));
    }
  }

  private removeFriend(id: string) {
    const friend = this.friends.get(id);
    friend?.view.destroy();
    friend?.plate.destroy();
    this.friends.delete(id);
  }
  private removeFriends() {
    for (const id of [...this.friends.keys()]) this.removeFriend(id);
  }

  /** The auras that somebody has now. The newest buff counts. */
  private aurasOf({ worn, defeatedMs, buffs }: Player, view: HeroView): Auras {
    const set = completeSet(worn, gear, gearSets);
    const buff = buffs.at(-1);
    return {
      // The light comes with the pictures of the last piece, not before
      set: set && defeatedMs === null && !view.loading ? aura(set.id, 1) : null,
      // Never quite dark before the end: the player still has it
      buff: buff ? aura(buff.id, Math.min(1, 0.35 + (0.65 * buff.leftMs) / BUFF_FADES_MS)) : null,
    };
  }

  private shine(view: HeroView, player: Player, { x, y }: Point, deltaMs: number) {
    const { reducedMotion, effectOpacity } = this.options.settings.get();
    const groundOnly = !this.quality().extras;
    view.shine(this.aurasOf(player, view), x, y, deltaMs, {
      ...{ opacity: effectOpacity / 100, still: reducedMotion, groundOnly },
    });
  }

  /** Small lights rise from the own auras. They take turns when both shine. */
  private shimmer(hero: Point, deltaMs: number) {
    this.shimmerMs += deltaMs;
    const { set, buff } = this.aurasOf(this.world.player, this.heroView);
    const shining = [set, buff].filter((wish) => wish !== null);
    const wish = shining[this.shimmers % shining.length];
    const { reducedMotion } = this.options.settings.get();
    if (!wish || reducedMotion || !this.quality().extras || this.shimmerMs < SHIMMER_MS) return;
    this.shimmerMs = 0;
    this.shimmers++;
    this.attacks.shimmer(wish.id, hero);
  }

  /** Only the hero is seen, near the camera. A game without a server stands still meanwhile. */
  private drawMirror(mirror: { turn: number; clip: MirrorClip; ms: number }, deltaMs: number) {
    const { player } = this.world;
    const online = this.source.online;
    const direction = DIRECTIONS[mirror.turn % DIRECTIONS.length] ?? 's';
    // Online the world has already drawn this frame, and its effects
    const passedMs = online ? this.game.loop.delta : deltaMs;
    mirror.ms += passedMs;
    // Attacks follow the rules in a fight. Here they play by themselves, with a short rest
    const frames = heroRig.clips[mirror.clip]?.frames ?? 1;
    const playing = Math.floor(mirror.ms / MIRROR_FRAME_MS) % (frames + 4);
    const plays = heroRig.clips[mirror.clip]?.frameRate !== null;
    this.heroView.dress(player.worn);
    this.heroView.show(
      { clip: mirror.clip, direction, frame: plays ? null : Math.min(playing, frames - 1) },
      ...([player.position.x, player.position.y, passedMs] as const),
    );
    if (!online) {
      this.shine(this.heroView, player, player.position, deltaMs);
      this.shimmer(player.position, deltaMs);
      this.effects.motes.update(deltaMs);
    }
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
      const wish = questOf(this.world, this.world.player, npcId);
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
    if (this.mode !== 'playing') {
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
    const { obstacles, player, monsters } = this.world;
    const lines = this.debugLines.clear();
    lines.lineStyle(1, 0xff40a0, 0.6);
    for (const box of new Set(obstacles.byTile.flat())) {
      lines.strokeRect(box.x, box.y, box.width, box.height);
    }
    lines.lineStyle(1, 0x40ff90, 1);
    const bodies = [
      feetOf(player.position, player.hero.radius),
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
    const portrait = this.heroView?.drawPortrait() ?? null;
    this.hud.set(readHud(this.world, { talkTo, dialogue, defeated, toasts, portrait }));
  }
}

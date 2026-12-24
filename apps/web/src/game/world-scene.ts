import { classes, progressContent, startContent, vfx } from '@astraria/content';
import {
  createFixedStep,
  createWorld,
  placeBox,
  PLAYER_ID,
  projectileBox,
  stepWorld,
  strikesBetween,
  type Body,
  type Enemy,
  type GameEvent,
  type World,
  type WorldContent,
} from '@astraria/game-rules';
import type { Appearance, ClassDefinition } from '@astraria/shared';
import Phaser from 'phaser';
import type { AudioEngine } from '../audio/audio-engine';
import type { Journey } from '../journey/journey';
import type { SettingsStore } from '../settings/settings-store';
import { createPoses, type Pose } from './actor-poses';
import { ActorView } from './actor-view';
import { NO_GAME_INPUT, type Controls } from './controls';
import { DEPTH } from './depth';
import { createFollowCamera, stepFollowCamera, type FollowCamera } from './follow-camera';
import { createHudStore, NO_EXTRAS, readHud, type HudNotice } from './hud-store';
import { HeroLooks } from './looks';
import { MapView } from './map-view';
import {
  forgetOtherClasses,
  frameOf,
  gamePicture,
  gameSprites,
  loadClassAtlas,
  loadFirstAtlases,
} from './pictures';
import { ProjectileViews } from './projectile-views';
import { isFinalStrike, isHeavyHit, soundFor } from './sound-map';
import { StoryView } from './story-view';
import { describe, heroStateOf, Storyteller } from './storyteller';
import { TitleParty } from './title-party';
import { Effects } from './vfx/effects';
import { AutoQuality, VFX_QUALITY } from './vfx/quality';
import { SkillVfx } from './vfx/skill-vfx';

const STEPS_PER_SECOND = 60;
/** React hears about HUD changes at most ten times per second. */
const HUD_INTERVAL_MS = 100;
const NOTICE_MS = 900;
/** News of the story stay long enough to be read in a fight. */
const STORY_NOTICE_MS = 1900;
/** The name of an ultimate stays on the screen for this long. */
const ULTIMATE_MS = 1300;

const TITLE_MUSIC = 'title-theme';

const poses = createPoses(gameSprites);
const { playerPose, enemyPose } = poses;

export interface WorldSceneOptions {
  settings: SettingsStore;
  audio: AudioEngine;
  controls: Controls;
  content?: WorldContent;
  onReady(): void;
  /** The pictures could not be downloaded. */
  onError(): void;
}

export interface GameStatus {
  x: number;
  y: number;
  state: string;
  enemies: number;
  /** The longest frame since the last question, in milliseconds. */
  slowestFrameMs: number;
  /** Animations and small lights on the screen, and which atlases of classes are loaded. */
  effects: string;
}

interface EnemyView {
  view: ActorView;
  marker: Phaser.GameObjects.Image;
}

/** Runs the simulation for offline play and shows it. All rules are in @astraria/game-rules. */
export class WorldScene extends Phaser.Scene {
  readonly hud;
  readonly heroes: readonly ClassDefinition[] = classes;
  private content: WorldContent;
  private world: World;
  private playing = false;
  private paused = false;
  private failed = false;
  private debug = false;
  private readonly clock = createFixedStep(STEPS_PER_SECOND, 6);
  private follow: FollowCamera = { x: 0, y: 0, lookAhead: 0 };
  private clockMs = 0;
  private landedAtMs = -Infinity;
  private airJumpedAtMs = -Infinity;
  private lastRunFrame = -1;
  private defeatedEnemies = 0;
  private hudWaitMs = 0;
  /** The first one is on the screen, the others wait. */
  private notices: (HudNotice & { ms: number })[] = [];
  private readonly autoQuality = new AutoQuality();
  private ultimate: string | null = null;
  private ultimateMs = 0;
  private shakeMs = 0;
  private shakeSize = 0;
  private slowestFrameMs = 0;
  private mapView!: MapView;
  private effects!: Effects;
  private skillVfx!: SkillVfx;
  private projectiles!: ProjectileViews;
  private titleParty!: TitleParty;
  private storyView!: StoryView;
  private story!: Storyteller;
  private looks!: HeroLooks;
  private playerView!: ActorView;
  private bars!: Phaser.GameObjects.Graphics;
  private debugBoxes!: Phaser.GameObjects.Graphics;
  private readonly enemyViews = new Map<string, EnemyView>();

  constructor(private readonly options: WorldSceneOptions) {
    super('world');
    this.content = options.content ?? startContent;
    this.useClass(options.settings.get().classId);
    this.world = createWorld(this.content);
    this.hud = createHudStore(readHud(this.world, NO_EXTRAS));
  }

  preload() {
    const onError = () => {
      this.failed = true;
      this.options.onError();
    };
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onError);
    });
    loadFirstAtlases(this.load);
  }

  create() {
    if (this.failed) return;
    this.mapView = new MapView(this, this.content.map);
    const { settings } = this.options;
    const quality = () => {
      const { effects } = settings.get();
      return VFX_QUALITY[effects === 'auto' ? this.autoQuality.level : effects];
    };
    this.effects = new Effects(this, quality);
    this.skillVfx = new SkillVfx(this.effects, {
      terrain: this.content.map,
      quality,
      flashes: () => settings.get().flashes,
      shake: (ms, size) => this.shake(ms, size),
      playSound: (id, volume, x) => this.options.audio.play(id, { volume, pan: this.panAt(x) }),
    });
    this.projectiles = new ProjectileViews(this, this.effects.motes);
    const { player } = this.world;
    this.titleParty = new TitleParty(this, player.body.y, this.heroes, poses);
    this.storyView = new StoryView(this, progressContent, poses);
    this.story = new Storyteller({
      audio: this.options.audio,
      effects: this.effects,
      placeOf: (target) => this.storyView.placeOf(target),
      say: (text) => this.say(text, true),
      refuse: (text) => this.say(text),
    });
    this.looks = new HeroLooks(this.textures);
    const pose = this.playerPose();
    this.playerView = new ActorView(this, player.body.x, player.body.y, pose, DEPTH.player);
    this.bars = this.add.graphics().setDepth(DEPTH.marker);
    this.debugBoxes = this.add.graphics().setDepth(DEPTH.debug);

    const updateLiving = () => {
      this.mapView.setLiving(quality().livingDecoration && !settings.get().reducedMotion);
    };
    updateLiving();
    const stopListening = settings.subscribe(updateLiving);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopListening();
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });
    this.layout();
    this.updateLoops();
    this.chooseClass(this.content.playerClass.id);
    this.options.onReady();
  }

  get classId() {
    return this.content.playerClass.id;
  }

  private useClass(classId: string) {
    const playerClass = this.heroes.find(({ id }) => id === classId);
    if (playerClass) this.content = { ...this.content, playerClass };
  }

  /** Shows this hero in the golden circle, and gets the effects of the class ready. */
  chooseClass(classId: string) {
    this.useClass(classId);
    this.titleParty.choose(this.content.playerClass.id);
    this.looks.reset().catch(() => undefined);
    // An error is reported when the player really starts
    loadClassAtlas(this, this.content.playerClass.id).catch(() => undefined);
  }

  showHero(classId: string, look: Appearance) {
    this.useClass(classId);
    this.titleParty.choose(this.content.playerClass.id, true);
    // Without its marks a hero keeps the old colours. That must not stop anyone from playing.
    this.looks.wear(classId, look).catch((error: unknown) => console.warn(error));
  }

  /** Starts as soon as the effects of the class are there. */
  async play(journey: Journey | null) {
    if (journey) this.useClass(journey.save.classId);
    const { id } = this.content.playerClass;
    if (journey) this.showHero(id, journey.save.appearance);
    await loadClassAtlas(this, id);
    if (id !== this.content.playerClass.id) return; // another hero was chosen in the meantime
    this.effects.clear();
    forgetOtherClasses(this, id);
    this.restart(true, journey);
  }

  /** A fresh world, with or without a player who can act. */
  restart(playing: boolean, journey: Journey | null = null) {
    const seed = Math.floor(Math.random() * 2 ** 32);
    this.world = createWorld(this.content, seed, journey ? heroStateOf(journey.save) : undefined);
    this.story.begin(this.world, journey);
    this.playing = playing;
    this.paused = false;
    this.defeatedEnemies = 0;
    this.notices = [];
    this.ultimate = null;
    this.effects.clear();
    this.skillVfx.setAttacks(this.world.kit, vfx[this.world.kit.definition.id] ?? []);
    this.projectiles.clear();
    this.options.controls.releaseAll();
    for (const id of [...this.enemyViews.keys()]) this.removeEnemyView(id);
    this.layout();
    this.updateHud();
    this.updateLoops();
    this.options.audio.setQuiet(false);
  }

  private updateLoops() {
    const { map } = this.content;
    this.options.audio.setLoop('music', this.playing ? map.musicCue : TITLE_MUSIC);
    this.options.audio.setLoop('ambience', map.ambienceCue);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.options.controls.releaseAll();
    this.options.audio.setQuiet(paused);
  }

  setDebug(debug: boolean) {
    this.debug = debug;
  }

  canControl(): boolean {
    return this.playing && !this.paused && !this.story.dialogue;
  }

  takeStatus(): GameStatus {
    const { player, enemies } = this.world;
    const slowestFrameMs = this.slowestFrameMs;
    this.slowestFrameMs = 0;
    return {
      x: Math.round(player.body.x),
      y: Math.round(player.body.y),
      state: player.state,
      enemies: enemies.length,
      slowestFrameMs,
      effects: [
        this.effects.sprites.count,
        this.effects.motes.count,
        this.textures.getTextureKeys().filter((key) => /^vfx-(?!common)/.test(key)),
      ].join(' '),
    };
  }

  override update(_time: number, deltaMs: number) {
    if (this.failed) return;
    this.slowestFrameMs = Math.max(this.slowestFrameMs, deltaMs);
    if (this.playing && !this.paused) this.autoQuality.addFrame(deltaMs);
    if (this.paused) return; // the last picture stays, and Phaser still handles a new screen size

    this.clockMs += deltaMs;
    const alpha = this.clock.advance(deltaMs, (seconds) => {
      const input = { ...(this.canControl() ? this.options.controls.take() : NO_GAME_INPUT) };
      if (input.interact && this.story.interact()) this.talkBegins();
      if (input.useItemId && !this.story.hasItem(input.useItemId)) input.useItemId = null;
      for (const event of stepWorld(this.world, input, seconds)) this.show(event);
    });
    this.story.updateTarget();
    this.updateActors(alpha, deltaMs);
    this.effects.update(deltaMs);
    this.updateCamera(deltaMs);
    this.updateTitle(deltaMs);
    this.storyView.update(this.story.save, this.playing, this.clockMs);
    if (this.debug) this.drawDebugBoxes();
    else this.debugBoxes.clear();

    const [notice] = this.notices;
    if (notice && (notice.ms -= deltaMs) <= 0) this.notices.shift();
    this.ultimateMs -= deltaMs;
    if (this.ultimateMs <= 0) this.ultimate = null;
    this.hudWaitMs -= deltaMs;
    if (this.hudWaitMs <= 0) this.updateHud();
  }

  /** The title shows the whole party, the game shows only the player. */
  private updateTitle(deltaMs: number) {
    const { width } = this.scale;
    this.playerView.sprite.setVisible(this.playing && !this.skillVfx.hidesUser);
    const middle = this.cameras.main.scrollX + width / 2;
    this.titleParty.update(!this.playing, middle, width, this.clockMs, deltaMs);
  }

  private updateHud() {
    this.hudWaitMs = HUD_INTERVAL_MS;
    this.story.follow();
    this.hud.set(this.readHud());
  }

  private readHud() {
    const [notice] = this.notices;
    const { target, dialogue } = this.story;
    return readHud(this.world, {
      defeatedEnemies: this.defeatedEnemies,
      notice: notice ? { text: notice.text, story: notice.story } : null,
      ultimate: this.ultimate,
      target: target && describe(target),
      dialogue,
      goal: this.playing ? this.story.goalSide(this.scale.width * 0.3) : null,
    });
  }

  private talkBegins() {
    this.options.controls.releaseAll();
    this.updateHud();
  }

  /** The player has read everything. */
  endDialogue() {
    this.story.endDialogue();
    this.updateHud();
  }

  /** Refused buttons show at once. News of the story wait for each other. */
  private say(text: string, story = false) {
    const notice = { text, story, ms: story ? STORY_NOTICE_MS : NOTICE_MS };
    if (story) this.notices.push(notice);
    else this.notices = [notice, ...this.notices.filter((entry) => entry.story)];
    this.updateHud();
  }

  /** Turns events of the simulation into pictures and sounds. */
  private show(event: GameEvent) {
    const { player, kit } = this.world;
    const sound = soundFor(event, kit, this.enemyOf(event)?.definition.id);
    if (sound) this.options.audio.play(sound, { pan: this.panOf(event) });
    switch (event.type) {
      case 'hit': {
        const finisher = isFinalStrike(event, kit);
        const heavy = isHeavyHit(event, kit);
        const hurtsPlayer = event.targetId === PLAYER_ID;
        const target = hurtsPlayer ? this.playerView : this.enemyViews.get(event.targetId)?.view;
        const attacker = hurtsPlayer
          ? this.enemyViews.get(event.attackerId)?.view
          : this.playerView;
        const stopMs = finisher ? 110 : heavy ? 75 : event.strike > 0 ? 25 : 45;
        target?.freeze(stopMs);
        if (!finisher) attacker?.freeze(stopMs); // the last blow must show the sword coming down
        target?.flash(70);
        if (hurtsPlayer) this.effects.burst('impact-hurt', event.x, event.y);
        else this.skillVfx.hit(event.attackId, event.x, event.y, player.facing);
        const style = hurtsPlayer ? 'digit-hurt' : event.critical ? 'digit-critical' : 'digit';
        // The numbers of a skill with many strikes climb like stairs instead of covering each other
        const stairs = finisher ? 0 : (event.strike % 5) * 9;
        const above = finisher ? 58 : 18 + stairs;
        const size = finisher && this.isUltimate(event.attackId) ? 2 : 1;
        this.effects.numbers.add(event.damage, event.x + stairs, event.y - above, style, size);
        if (heavy || hurtsPlayer) this.shake(130, 2);
        if (hurtsPlayer) this.updateHud();
        break;
      }
      case 'attack-started': {
        if (event.actorId !== PLAYER_ID || !this.isUltimate(event.attackId)) break;
        this.ultimate = event.attackId;
        this.ultimateMs = ULTIMATE_MS;
        this.updateHud();
        break;
      }
      case 'healed':
        this.effects.numbers.add(event.amount, event.x, event.y - 64, 'digit-heal');
        this.updateHud();
        break;
      case 'jumped':
        if (event.inAir) this.showAirJump();
        else this.effects.burst('dust', player.body.x, player.body.y, false);
        break;
      case 'landed':
        this.effects.burst('dust', player.body.x, player.body.y, false);
        this.landedAtMs = this.clockMs;
        this.airJumpedAtMs = -Infinity;
        break;
      case 'enemy-defeated':
        this.defeatedEnemies++;
        this.story.report({ kind: 'defeat', groupId: event.groupId });
        break;
      case 'item-used':
        this.story.report({ kind: 'use-item', itemId: event.itemId });
        break;
      case 'item-refused': {
        const item = progressContent.items.find(({ id }) => id === event.itemId);
        const full = item && item.restores.hp > 0 ? 'HP is full' : 'MP is full';
        this.say(event.reason === 'full' ? full : 'Not ready yet');
        break;
      }
      case 'skill-refused':
        if (event.reason === 'locked') this.say('Finish the quest of Warden Mira to unlock this');
        else this.say(event.reason === 'mp' ? 'Not enough MP' : 'Not ready yet');
        break;
      case 'player-respawned':
        this.placeCamera();
        this.updateHud();
        break;
      default:
    }
  }

  /** Left or right in the ears, like on the screen. */
  private panOf(event: GameEvent): number {
    const { body } = this.enemyOf(event) ?? this.world.player;
    return this.panAt('x' in event ? event.x : body.x);
  }

  private enemyOf(event: GameEvent): Enemy | undefined {
    const enemyId = 'enemyId' in event ? event.enemyId : 'actorId' in event ? event.actorId : null;
    return this.world.enemies.find(({ id }) => id === enemyId);
  }

  private panAt(x: number): number {
    const { width } = this.scale;
    return (x - this.cameras.main.scrollX - width / 2) / (width / 2);
  }

  /** A ring of light under the feet, and sparks that fall from it. */
  private showAirJump() {
    this.airJumpedAtMs = this.clockMs;
    const { x, y } = this.world.player.body;
    this.effects.burst('air-ring', x, y);
    for (let i = 0; i < 12; i++) {
      this.effects.motes.add({
        spriteId: i % 3 === 0 ? 'mote-gold' : 'mote-storm',
        x: x + (Math.random() - 0.5) * 22,
        y,
        vx: (Math.random() - 0.5) * 130,
        vy: 20 + Math.random() * 90,
        gravity: 160,
        lifeMs: 260 + Math.random() * 220,
        sway: 0,
      });
    }
  }

  private isUltimate(attackId: string): boolean {
    const { skills } = this.world.kit;
    return skills.some(({ definition: { id, ultimate } }) => id === attackId && ultimate);
  }

  private playerPose(): Pose {
    return playerPose(this.world.player, this.content.playerClass.id, this.clockMs, {
      sinceLandingMs: this.clockMs - this.landedAtMs,
      sinceAirJumpMs: this.clockMs - this.airJumpedAtMs,
    });
  }

  /** One step sound each time a foot comes down: twice in every round of the run. */
  private updateSteps({ spriteId, frame }: Pose) {
    const { frames, id } = gamePicture(spriteId);
    const running = id.endsWith('-run');
    if (running && frame !== this.lastRunFrame && frame % (frames.length / 2) === 0) {
      this.options.audio.play('step', { volume: 0.7 + Math.random() * 0.3 });
    }
    this.lastRunFrame = running ? frame : -1;
  }

  private shake(ms: number, size: number) {
    if (!this.options.settings.get().shake || (this.shakeMs > 0 && size < this.shakeSize)) return;
    this.shakeMs = ms;
    this.shakeSize = size;
  }

  private updateActors(alpha: number, deltaMs: number) {
    const at = (body: Body): [number, number] => [
      body.previousX + (body.x - body.previousX) * alpha,
      body.previousY + (body.y - body.previousY) * alpha,
    ];

    const { player, enemies } = this.world;
    const pose = this.playerPose();
    if (this.playing) this.updateSteps(pose);
    this.playerView.update(...at(player.body), player.facing, pose, deltaMs);
    // Protected after a hit or a respawn. Without blinking when motion is reduced.
    const isProtected = player.invulnerableMs > 0 && player.state !== 'defeated';
    const blink =
      this.options.settings.get().reducedMotion || Math.floor(this.clockMs / 70) % 2 === 0;
    this.playerView.sprite.setAlpha(isProtected && blink ? 0.55 : 1);
    this.skillVfx.update(player.attack, this.playerView.sprite, player.facing, deltaMs);
    this.projectiles.update(this.world.projectiles, alpha, this.clockMs, (attackId) =>
      this.skillVfx.definitionOf(attackId),
    );

    this.bars.clear();
    const alive = new Set<string>();
    for (const enemy of enemies) {
      alive.add(enemy.id);
      const { view, marker } = this.enemyViews.get(enemy.id) ?? this.addEnemyView(enemy);
      view.update(...at(enemy.body), enemy.facing, enemyPose(enemy, this.clockMs), deltaMs);
      const top = Math.round(view.y) - enemy.body.height - 18;
      this.updateMarker(marker, enemy, Math.round(view.x), top);
      if (enemy.hp < enemy.definition.stats.maxHp && enemy.state !== 'defeated') {
        this.drawHealthBar(enemy, Math.round(view.x), top);
      }
    }
    for (const id of [...this.enemyViews.keys()]) if (!alive.has(id)) this.removeEnemyView(id);
  }

  private addEnemyView(enemy: Enemy): EnemyView {
    const { x, y } = enemy.body;
    const marker = gamePicture('notice');
    const entry = {
      view: new ActorView(this, x, y, enemyPose(enemy, 0), DEPTH.enemy),
      marker: this.add
        .image(x, y, marker.texture, frameOf(marker))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.marker)
        .setVisible(false),
    };
    this.enemyViews.set(enemy.id, entry);
    return entry;
  }

  private removeEnemyView(id: string) {
    const entry = this.enemyViews.get(id);
    entry?.view.destroy();
    entry?.marker.destroy();
    this.enemyViews.delete(id);
  }

  /** "!" = it saw the player. A red triangle = it is about to attack. */
  private updateMarker(marker: Phaser.GameObjects.Image, enemy: Enemy, x: number, top: number) {
    const spriteId =
      enemy.state === 'detect' ? 'notice' : enemy.state === 'windup' ? 'danger' : null;
    marker.setVisible(spriteId !== null);
    if (spriteId) marker.setFrame(frameOf(gamePicture(spriteId))).setPosition(x, top - 4);
  }

  private drawHealthBar(enemy: Enemy, x: number, top: number) {
    const width = 26;
    const left = x - width / 2;
    const filled = Math.max(1, Math.round((enemy.hp / enemy.definition.stats.maxHp) * width));
    this.bars.fillStyle(0x1d1b3a).fillRect(left - 1, top - 1, width + 2, 5);
    this.bars.fillStyle(0x5c1f45).fillRect(left, top, width, 3);
    this.bars.fillStyle(0xf07c74).fillRect(left, top, filled, 3);
  }

  private view() {
    return { width: this.scale.width, height: this.scale.height };
  }

  private target() {
    const { player } = this.world;
    return { x: player.body.x, y: player.body.y, facing: player.facing };
  }

  private placeCamera() {
    this.follow = createFollowCamera(this.target(), this.view(), this.content.map);
  }

  private layout() {
    this.mapView.layout(this.scale.width);
    this.placeCamera();
    this.updateCamera(0);
  }

  private updateCamera(deltaMs: number) {
    const { map } = this.content;
    const { x, y } = this.playerView;
    const target = { x, y, facing: this.world.player.facing };
    const lookAhead = this.playing && !this.options.settings.get().reducedMotion;
    if (deltaMs > 0) {
      stepFollowCamera(this.follow, target, this.view(), map, deltaMs / 1000, lookAhead);
    }
    this.shakeMs = Math.max(0, this.shakeMs - deltaMs);
    const size = Math.min(this.shakeSize, Math.ceil(this.shakeMs / 40));
    const shake = Math.floor(this.shakeMs / 30) % 2 === 0 ? size : -size;

    // Rounded together with the player. Rounding both on their own makes the player tremble.
    const camera = this.cameras.main;
    const limitX = Math.max(0, map.width - this.scale.width);
    const scrollX = Math.round(x) - Math.round(x - this.follow.x);
    camera.scrollX = Phaser.Math.Clamp(scrollX, 0, limitX);
    // Never below the map: there is nothing to see
    const limitY = map.height - this.scale.height;
    camera.scrollY = Math.min(Math.round(this.follow.y) + shake, limitY);
    this.mapView.scrollTo(camera.scrollX);
  }

  /** Bodies are blue, active attacks are red. */
  private drawDebugBoxes() {
    const { player, enemies } = this.world;
    this.debugBoxes.clear().lineStyle(1, 0x58ccff);
    for (const { body } of [player, ...enemies]) {
      this.debugBoxes.strokeRect(
        body.x - body.width / 2,
        body.y - body.height,
        body.width,
        body.height,
      );
    }
    this.debugBoxes.lineStyle(1, 0xff4060);
    const { attack } = player;
    if (attack) {
      for (const strike of strikesBetween(attack.spec, attack.elapsedMs - 1, attack.elapsedMs)) {
        const box = placeBox(strike.hitbox, player.body, player.facing);
        this.debugBoxes.strokeRect(box.x, box.y, box.width, box.height);
      }
    }
    for (const projectile of this.world.projectiles) {
      const box = projectileBox(projectile);
      this.debugBoxes.strokeRect(box.x, box.y, box.width, box.height);
    }
    for (const enemy of enemies) {
      if (enemy.state !== 'attack') continue;
      const box = placeBox(enemy.hitbox, enemy.body, enemy.facing);
      this.debugBoxes.strokeRect(box.x, box.y, box.width, box.height);
    }
  }
}

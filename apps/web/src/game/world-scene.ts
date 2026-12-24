import { cleave, hitboxes, mossling, sunleafMeadow, warrior } from '@astraria/content';
import {
  createFixedStep,
  createWorld,
  NO_INPUT,
  placeBox,
  PLAYER_ID,
  stepWorld,
  strikesBetween,
  type Body,
  type Enemy,
  type GameEvent,
  type World,
} from '@astraria/game-rules';
import Phaser from 'phaser';
import { enemyPose, playerPose } from './actor-poses';
import { ActorView } from './actor-view';
import { CleaveShow } from './cleave-show';
import { TitleParty } from './title-party';
import type { Controls } from './controls';
import { DEPTH } from './depth';
import { Effects } from './effects';
import { createFollowCamera, stepFollowCamera, type FollowCamera } from './follow-camera';
import { createHudStore, readHud } from './hud-store';
import { MapView } from './map-view';
import { actorPicture, frameOf, loadAtlases } from './pictures';

const STEPS_PER_SECOND = 60;
/** React hears about HUD changes at most ten times per second. */
const HUD_INTERVAL_MS = 100;
const NOTICE_MS = 900;
/** The sword trail is attached to the chest. */
const CHEST = 24;
const TRAIL_FRAME_MS = 45;

const content = {
  map: sunleafMeadow,
  playerClass: warrior,
  skills: [cleave],
  hitboxes,
  enemies: [mossling],
};
const map = sunleafMeadow;

export interface WorldSceneOptions {
  reducedMotion: boolean;
  controls: Controls;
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
}

interface EnemyView {
  view: ActorView;
  marker: Phaser.GameObjects.Image;
}

/** Runs the simulation for offline play and shows it. All rules are in @astraria/game-rules. */
export class WorldScene extends Phaser.Scene {
  readonly hud;
  private world: World = createWorld(content);
  private playing = false;
  private paused = false;
  private failed = false;
  private debug = false;
  private readonly clock = createFixedStep(STEPS_PER_SECOND, 6);
  private follow: FollowCamera = { x: 0, y: 0, lookAhead: 0 };
  private clockMs = 0;
  private landedAtMs = -Infinity;
  private defeatedEnemies = 0;
  private hudWaitMs = 0;
  private notice: string | null = null;
  private noticeMs = 0;
  private shakeMs = 0;
  private shakeSize = 0;
  private slowestFrameMs = 0;
  private mapView!: MapView;
  private effects!: Effects;
  private cleaveShow!: CleaveShow;
  private titleParty!: TitleParty;
  private playerView!: ActorView;
  private trail!: Phaser.GameObjects.Sprite;
  private bars!: Phaser.GameObjects.Graphics;
  private debugBoxes!: Phaser.GameObjects.Graphics;
  private readonly enemyViews = new Map<string, EnemyView>();

  constructor(private readonly options: WorldSceneOptions) {
    super('world');
    this.hud = createHudStore(readHud(this.world, 0, null));
  }

  preload() {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      this.failed = true;
      this.options.onError();
    });
    loadAtlases(this.load);
  }

  create() {
    if (this.failed) return;
    this.mapView = new MapView(this, map, this.options.reducedMotion);
    this.effects = new Effects(this);
    this.cleaveShow = new CleaveShow(this, this.effects, {
      reducedMotion: this.options.reducedMotion,
      shake: (ms, size) => this.shake(ms, size),
    });
    const { player } = this.world;
    this.titleParty = new TitleParty(this, player.body.y);
    const pose = playerPose(player, 0, Infinity);
    this.playerView = new ActorView(this, player.body.x, player.body.y, pose, DEPTH.player);
    this.trail = this.add
      .sprite(0, 0, actorPicture('slash-1').texture)
      .setDepth(DEPTH.effect)
      .setVisible(false);
    this.bars = this.add.graphics().setDepth(DEPTH.marker);
    this.debugBoxes = this.add.graphics().setDepth(DEPTH.debug);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });
    this.layout();
    this.options.onReady();
  }

  /** A fresh world, with or without a player who can act. */
  restart(playing: boolean) {
    this.world = createWorld(content, Math.floor(Math.random() * 2 ** 32));
    this.playing = playing;
    this.paused = false;
    this.defeatedEnemies = 0;
    this.notice = null;
    this.options.controls.releaseAll();
    for (const id of [...this.enemyViews.keys()]) this.removeEnemyView(id);
    this.layout();
    this.updateHud();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.options.controls.releaseAll();
  }

  setDebug(debug: boolean) {
    this.debug = debug;
  }

  canControl(): boolean {
    return this.playing && !this.paused;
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
    };
  }

  override update(_time: number, deltaMs: number) {
    if (this.failed) return;
    this.slowestFrameMs = Math.max(this.slowestFrameMs, deltaMs);
    if (this.paused) return; // the last picture stays, and Phaser still handles a new screen size

    this.clockMs += deltaMs;
    const alpha = this.clock.advance(deltaMs, (seconds) => {
      const input = this.playing ? this.options.controls.take() : NO_INPUT;
      for (const event of stepWorld(this.world, input, seconds)) this.show(event);
    });
    this.updateActors(alpha, deltaMs);
    this.effects.update(deltaMs);
    this.updateCamera(deltaMs);
    this.updateTitle();
    if (this.debug) this.drawDebugBoxes();
    else this.debugBoxes.clear();

    this.noticeMs -= deltaMs;
    if (this.noticeMs <= 0) this.notice = null;
    this.hudWaitMs -= deltaMs;
    if (this.hudWaitMs <= 0) this.updateHud();
  }

  /** The title shows the whole party, the game shows only the player. */
  private updateTitle() {
    const { width } = this.scale;
    this.playerView.sprite.setVisible(this.playing);
    this.titleParty.update(
      !this.playing,
      this.cameras.main.scrollX + width / 2,
      width,
      this.clockMs,
    );
  }

  private updateHud() {
    this.hudWaitMs = HUD_INTERVAL_MS;
    this.hud.set(readHud(this.world, this.defeatedEnemies, this.notice));
  }

  /** Turns events of the simulation into pictures. */
  private show(event: GameEvent) {
    const { player } = this.world;
    switch (event.type) {
      case 'hit': {
        const finisher = event.attackId === cleave.id && event.strike === cleave.followUps.length;
        const heavy = event.attackId === 'warrior-slash-3' || finisher;
        const hurtsPlayer = event.targetId === PLAYER_ID;
        const target = hurtsPlayer ? this.playerView : this.enemyViews.get(event.targetId)?.view;
        const attacker = hurtsPlayer
          ? this.enemyViews.get(event.attackerId)?.view
          : this.playerView;
        const stopMs = finisher ? 110 : heavy ? 75 : event.attackId === cleave.id ? 25 : 45;
        target?.freeze(stopMs);
        if (!finisher) attacker?.freeze(stopMs); // the last blow must show the sword coming down
        target?.flash(70);
        this.effects.burst('impact', event.x, event.y);
        const style = hurtsPlayer ? 'digit-hurt' : event.critical ? 'digit-critical' : 'digit';
        // The numbers of a skill with many strikes climb like stairs instead of covering each other
        const stairs = event.strike * 9;
        this.effects.number(event.damage, event.x + stairs, event.y - 18 - stairs, style);
        if (heavy || hurtsPlayer) this.shake(130, 2);
        if (!hurtsPlayer) this.splash(event.x, event.y, heavy ? 9 : 4);
        if (hurtsPlayer) this.updateHud();
        break;
      }
      case 'jumped':
      case 'landed':
        this.effects.burst('dust', player.body.x, player.body.y);
        if (event.type === 'landed') this.landedAtMs = this.clockMs;
        break;
      case 'enemy-defeated':
        this.defeatedEnemies++;
        break;
      case 'skill-refused':
        this.notice = event.reason === 'mp' ? 'Not enough MP' : 'Not ready yet';
        this.noticeMs = NOTICE_MS;
        this.updateHud();
        break;
      case 'player-respawned':
        this.placeCamera();
        this.updateHud();
        break;
      default:
    }
  }

  private shake(ms: number, size: number) {
    if (this.options.reducedMotion || (this.shakeMs > 0 && size < this.shakeSize)) return;
    this.shakeMs = ms;
    this.shakeSize = size;
  }

  /** Blue sparks that fly the way the sword goes. */
  private splash(x: number, y: number, count: number) {
    const { facing } = this.world.player;
    for (let i = 0; i < count; i++) {
      this.effects.mote({
        ...{ spriteId: i % 4 === 0 ? 'mote-gold' : 'mote-blue', x, y },
        vx: facing * (40 + Math.random() * 170),
        vy: 50 - Math.random() * 190,
        gravity: 380,
        lifeMs: 260 + Math.random() * 200,
      });
    }
  }

  private updateActors(alpha: number, deltaMs: number) {
    const at = (body: Body): [number, number] => [
      body.previousX + (body.x - body.previousX) * alpha,
      body.previousY + (body.y - body.previousY) * alpha,
    ];

    const { player, enemies } = this.world;
    const pose = playerPose(player, this.clockMs, this.clockMs - this.landedAtMs);
    this.playerView.update(...at(player.body), player.facing, pose, deltaMs);
    // Protected after a hit or a respawn. Without blinking when motion is reduced.
    const isProtected = player.invulnerableMs > 0 && player.state !== 'defeated';
    const blink = this.options.reducedMotion || Math.floor(this.clockMs / 70) % 2 === 0;
    this.playerView.sprite.setAlpha(isProtected && blink ? 0.55 : 1);
    this.updateTrail();
    const { attack, facing } = player;
    const place = { x: this.playerView.x, y: this.playerView.y, facing };
    this.cleaveShow.update(
      attack,
      { ...place, sprite: this.playerView.sprite },
      this.clockMs,
      deltaMs,
    );

    this.bars.clear();
    const alive = new Set<string>();
    for (const enemy of enemies) {
      alive.add(enemy.id);
      const { view, marker } = this.enemyViews.get(enemy.id) ?? this.addEnemyView(enemy);
      view.update(...at(enemy.body), enemy.facing, enemyPose(enemy, this.clockMs), deltaMs);
      const top = Math.round(view.y) - 42;
      this.updateMarker(marker, enemy, Math.round(view.x), top);
      if (enemy.hp < enemy.definition.stats.maxHp && enemy.state !== 'defeated') {
        this.drawHealthBar(enemy, Math.round(view.x), top);
      }
    }
    for (const id of [...this.enemyViews.keys()]) if (!alive.has(id)) this.removeEnemyView(id);
  }

  private addEnemyView(enemy: Enemy): EnemyView {
    const { x, y } = enemy.body;
    const marker = actorPicture('notice');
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
    if (spriteId) marker.setFrame(frameOf(actorPicture(spriteId))).setPosition(x, top - 4);
  }

  private drawHealthBar(enemy: Enemy, x: number, top: number) {
    const width = 26;
    const left = x - width / 2;
    const filled = Math.max(1, Math.round((enemy.hp / enemy.definition.stats.maxHp) * width));
    this.bars.fillStyle(0x1d1b3a).fillRect(left - 1, top - 1, width + 2, 5);
    this.bars.fillStyle(0x5c1f45).fillRect(left, top, width, 3);
    this.bars.fillStyle(0xf07c74).fillRect(left, top, filled, 3);
  }

  /** Starts with the active part of the attack, so the light shows where it hits. */
  private updateTrail() {
    const { attack, facing } = this.world.player;
    const sinceHitMs = attack ? attack.elapsedMs - attack.spec.startupMs : -1;
    const frame = Math.floor(sinceHitMs / TRAIL_FRAME_MS);
    const picture = attack ? actorPicture(attack.spec.vfxId) : null;
    const visible = picture !== null && frame >= 0 && frame < picture.frames.length;
    this.trail.setVisible(visible);
    if (!visible) return;
    this.trail
      .setFrame(frameOf(picture, frame))
      .setFlipX(facing === -1)
      .setPosition(
        Math.round(this.playerView.x) + (picture.id === 'cleave' ? 0 : facing * 6),
        Math.round(this.playerView.y) - CHEST,
      );
  }

  private view() {
    return { width: this.scale.width, height: this.scale.height };
  }

  private target() {
    const { player } = this.world;
    return { x: player.body.x, y: player.body.y, facing: player.facing };
  }

  private placeCamera() {
    this.follow = createFollowCamera(this.target(), this.view(), map);
  }

  private layout() {
    this.mapView.layout(this.scale.width);
    this.placeCamera();
    this.updateCamera(0);
  }

  private updateCamera(deltaMs: number) {
    const { x, y } = this.playerView;
    const target = { x, y, facing: this.world.player.facing };
    const lookAhead = this.playing && !this.options.reducedMotion;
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
    for (const enemy of enemies) {
      if (enemy.state !== 'attack') continue;
      const box = placeBox(enemy.hitbox, enemy.body, enemy.facing);
      this.debugBoxes.strokeRect(box.x, box.y, box.width, box.height);
    }
  }
}

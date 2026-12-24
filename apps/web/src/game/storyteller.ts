import { progressContent } from '@astraria/content';
import {
  itemCount,
  lockedSkillIds,
  openObjectIds,
  openStep,
  setLevel,
  setWantedEnemy,
  targetInReach,
  unlockSkill,
  wantedEnemyId,
  type HeroState,
  type Target,
  type World,
} from '@astraria/game-rules';
import type { CharacterSave, ProgressAction, ProgressEvent } from '@astraria/shared';
import type { AudioEngine } from '../audio/audio-engine';
import type { Journey } from '../journey/journey';
import type { HudDialogue, HudTarget } from './hud-store';
import { goalPlaces, type GoalPlace } from './story-view';
import type { Effects } from './vfx/effects';

const { npcs, map, quests, skills, items } = progressContent;
const nameOf = (list: readonly { id: string; name: string }[], id: string) =>
  list.find((entry) => entry.id === id)?.name ?? id;
const isWaystone = (objectId: string) =>
  map.interactables.find(({ id }) => id === objectId)?.kind === 'waystone';

/** What a saved character brings into a fresh world. */
export const heroStateOf = (save: CharacterSave): HeroState => ({
  level: save.level,
  spawnId: save.spawnId,
  lockedSkillIds: lockedSkillIds(save, progressContent),
  wantedEnemyId: wantedEnemyId(save, progressContent),
});

/** For the button that uses something in reach. */
export function describe({ kind, id }: Target): HudTarget {
  if (kind === 'npc') return { kind: 'talk', text: `Talk to ${nameOf(npcs, id)}` };
  return { kind: 'use', text: isWaystone(id) ? 'Wake the waystone' : 'Take the supplies' };
}

interface Options {
  audio: Pick<AudioEngine, 'play'>;
  effects: Effects;
  placeOf(target: Target): GoalPlace | null;
  /** News of the story. */
  say(text: string): void;
  /** Something is not possible now. */
  refuse(text: string): void;
}

/**
 * Stands between the world and the journey of a character. It tells the journey what happened, and
 * lets the world and the player see what came out of it. Without a journey it is silent.
 */
export class Storyteller {
  /** The nearest person or thing that can be used now. */
  target: Target | null = null;
  dialogue: HudDialogue | null = null;
  private world: World | null = null;
  private journey: Journey | null = null;
  private level = 1;
  private wantedId: string | null = null;

  constructor(private readonly options: Options) {}

  get save(): CharacterSave | null {
    return this.journey?.save ?? null;
  }

  /** journey = null: practice, or the title. */
  begin(world: World, journey: Journey | null) {
    this.world = world;
    this.journey = journey;
    this.target = null;
    this.dialogue = null;
    if (!journey) return;
    this.level = journey.save.level;
    this.wantedId = wantedEnemyId(journey.save, progressContent);
  }

  /** False when it counts nothing. */
  report(action: ProgressAction): boolean {
    const events = this.journey?.act(action);
    if (!events) return false;
    for (const event of events) this.celebrate(event);
    this.follow();
    return true;
  }

  /** The world follows the character, also when the server has corrected it. */
  follow() {
    const { save, world } = this;
    if (!save || !world) return;
    if (save.level !== this.level) {
      this.level = save.level;
      setLevel(world, save.level);
    }
    const locked = lockedSkillIds(save, progressContent);
    for (const { definition, locked: wasLocked } of world.kit.skills) {
      if (wasLocked && !locked.includes(definition.id)) unlockSkill(world, definition.id);
    }
    const wantedId = wantedEnemyId(save, progressContent);
    if (wantedId !== this.wantedId) {
      this.wantedId = wantedId;
      setWantedEnemy(world, wantedId);
    }
    world.spawnId = save.spawnId;
  }

  updateTarget() {
    const { save, world } = this;
    const busy = !save || !world || this.dialogue || world.player.state === 'defeated';
    if (busy) {
      this.target = null;
      return;
    }
    const open = openObjectIds(save, progressContent);
    this.target = targetInReach(map, world.player.body, (id) => open.includes(id));
  }

  /** Uses what is in reach. True when someone begins to talk. */
  interact(): boolean {
    const { target } = this;
    if (!target) return false;
    if (target.kind === 'npc') return this.talkTo(target.id);
    if (!this.report({ kind: 'interact', objectId: target.id })) return false;
    this.target = null;
    const isStone = isWaystone(target.id);
    this.options.audio.play(isStone ? 'waystone' : 'crate');
    const place = this.options.placeOf(target);
    if (!place) return false;
    this.options.effects.burst(isStone ? 'air-ring' : 'impact-gold', place.x, place.y);
    if (isStone) this.showSparks(place.x, place.y);
    return false;
  }

  /** Only now the quest goes on, so nobody misses it by leaving in the middle. */
  endDialogue() {
    const { dialogue } = this;
    this.dialogue = null;
    if (dialogue) this.report({ kind: 'talk', npcId: dialogue.npcId });
  }

  hasItem(itemId: string): boolean {
    if (!this.save) return false; // practice has no bag
    if (itemCount(this.save, itemId) > 0) return true;
    this.options.audio.play('refused');
    this.options.refuse(`No ${nameOf(items, itemId)} left. Visit Warden Mira`);
    return false;
  }

  /** On which side the nearest goal is. null when it is near, or when there is none. */
  goalSide(nearDistance: number): 'left' | 'right' | null {
    const { save, world } = this;
    if (!save || !world) return null;
    const [nearest] = goalPlaces(save, progressContent)
      .map(({ x }) => x - world.player.body.x)
      .sort((a, b) => Math.abs(a) - Math.abs(b));
    if (nearest === undefined || Math.abs(nearest) < nearDistance) return null;
    return nearest < 0 ? 'left' : 'right';
  }

  private talkTo(npcId: string): boolean {
    const npc = npcs.find(({ id }) => id === npcId);
    if (!npc || !this.save) return false;
    const lines = openStep(this.save, progressContent)?.step.dialogue ?? npc.smallTalk;
    this.dialogue = { npcId, speaker: npc.name, lines };
    this.target = null;
    this.options.audio.play('talk');
    return true;
  }

  private celebrate(event: ProgressEvent) {
    const { audio, say } = this.options;
    switch (event.type) {
      case 'level-up':
        audio.play('level-up');
        this.showLevelUp();
        say(`Level ${event.level}!`);
        break;
      case 'quest-step': {
        const step = quests.find(({ id }) => id === event.questId)?.steps[event.step];
        audio.play('quest-step');
        if (step) say(`New goal: ${step.goal}`);
        break;
      }
      case 'quest-done':
        audio.play('quest-done');
        say(`Quest complete: ${nameOf(quests, event.questId)}`);
        break;
      case 'skill-unlocked':
        say(`Ultimate unlocked: ${nameOf(skills, event.skillId)}`);
        break;
      case 'item':
        say(`+${event.quantity} ${nameOf(items, event.itemId)}`);
        break;
      default:
    }
  }

  private showLevelUp() {
    if (!this.world) return;
    const { x, y } = this.world.player.body;
    this.options.effects.burst('air-ring', x, y);
    this.options.effects.burst('impact-gold', x, y - 30);
    this.showSparks(x, y);
  }

  /** Golden light that rises from the ground. */
  private showSparks(x: number, y: number) {
    for (let i = 0; i < 26; i++) {
      this.options.effects.motes.add({
        spriteId: 'mote-gold',
        x: x + (Math.random() - 0.5) * 44,
        y: y - Math.random() * 14,
        vx: (Math.random() - 0.5) * 24,
        vy: -50 - Math.random() * 110,
        gravity: 0,
        lifeMs: 500 + Math.random() * 600,
        sway: 0,
      });
    }
  }
}

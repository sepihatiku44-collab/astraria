import {
  GRADES,
  type Appearance,
  type CharacterState,
  type SkillDefinition,
  type WornGear,
} from '@aetheria/shared';
import type { Drop } from '../progress/loot';
import type { GameEvent } from '../world/events';
import type { Point } from '../world/geometry';
import { attacksOf as allAttacksOf, helpersOf, type Helper } from '../world/helper';
import type { Monster, MonsterState } from '../world/monster';
import { tempoOf, type ActiveBuff, type Player } from '../world/player';
import type { WorldContent, Zone } from '../world/world';

/**
 * What the server tells about the world, as short lists of numbers. The last number of each is only
 * the age of what somebody does: everyone counts it on their own, so it is no reason to send a frame.
 */
export type MonsterFrame = readonly number[];
/** It has its place where the others have it. skillId = '' while it does not attack. */
export type HelperFrame = readonly [
  id: number,
  x: number,
  y: number,
  angle: number,
  walking: number,
  hurry: number,
  playerId: string,
  helperId: string,
  skillId: string,
  ageMs: number,
];
export type DropFrame = readonly [
  id: number,
  itemId: string | null,
  count: number,
  x: number,
  y: number,
  /** For gear, from 1. 0 = it is something else. */
  grade: number,
  ageMs: number,
];
export type PlayerFrame = readonly [
  id: string,
  x: number,
  y: number,
  angle: number,
  doing: number,
  skill: number,
  hp: number,
  hurt: number,
  safe: number,
  buffs: readonly string[],
  ageMs: number,
];
/** What everybody may know about somebody, and what changes rarely. */
export interface PlayerCard {
  id: string;
  name: string;
  look: Appearance;
  classId: string;
  level: number;
  worn: WornGear;
}
/** Everything that the next step of the own hero depends on. */
export interface SelfFrame extends Pick<
  Player,
  'position' | 'facing' | 'walking' | 'hp' | 'dash' | 'cooldowns' | 'safeMs' | 'hurtMs'
> {
  defeatedMs: number | null;
  attack: { skillId: string; ageMs: number; struck: number; aim: Point | null } | null;
  waiting: { skillId: string; leftMs: number; aim: Point | null } | null;
  buffs: { id: string; leftMs: number }[];
}
/** What the own hero has gained. */
export type Book = Pick<
  CharacterState,
  'level' | 'experience' | 'coins' | 'bag' | 'owned' | 'quests' | 'worn' | 'armed'
>;

/** Everything about a map, for somebody who has just come. */
export interface ZoneMessage {
  mapId: string;
  /** How many steps the server has made. */
  step: number;
  /** The newest own input that is in here. */
  ack: number;
  you: SelfFrame;
  book: Book;
  cards: PlayerCard[];
  players: PlayerFrame[];
  monsters: MonsterFrame[];
  helpers: HelperFrame[];
  drops: DropFrame[];
}
/** Only what has changed since the last message. */
export interface TickMessage {
  step: number;
  ack: number;
  you: SelfFrame;
  book?: Book;
  cards?: PlayerCard[];
  players?: PlayerFrame[];
  /** Players who are not here any more. */
  gone?: string[];
  monsters?: MonsterFrame[];
  helpers?: HelperFrame[];
  /** Helpers who are not here any more. */
  helpersGone?: number[];
  drops?: DropFrame[];
  events?: GameEvent[];
}

const STATES: readonly MonsterState[] = [
  ...(['idle', 'patrol', 'alert', 'chase', 'windup'] as const),
  ...(['strike', 'recover', 'stunned', 'return', 'dead'] as const),
];
const DOING = { rest: 0, walk: 1, attack: 2, dash: 3, defeated: 4 } as const;

/** Whatever has no end yet lasts until the next frame says something else. */
const UNTIL_TOLD = 60_000;

const tenth = (value: number) => Math.round(value * 10) / 10;
const angleOf = ({ x, y }: Point) => Math.round(Math.atan2(y, x) * 100) / 100;
const wayOf = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) });

export const frameOfMonster = (monster: Monster): MonsterFrame => {
  const { id, position, facing, state, hp, goal, strikeFrom, stunMs, stateMs, slow, broken } =
    monster;
  // Where it goes matters only to those who are warned
  const aims = state === 'windup' || state === 'strike';
  const [to, from] = aims ? [goal, strikeFrom] : [position, position];
  return [
    ...[id, tenth(position.x), tenth(position.y), angleOf(facing), STATES.indexOf(state), hp],
    ...[tenth(to.x), tenth(to.y), tenth(from.x), tenth(from.y)],
    ...[state === 'stunned' ? Math.round(stunMs) : 0, slow ? (slow.share === 0 ? 2 : 1) : 0],
    ...[Number(broken !== null), Math.round(stateMs)],
  ];
};

/** Puts a frame into a monster of the same map. ageMs = how long ago the frame was true. */
export function applyMonsterFrame(monster: Monster, frame: MonsterFrame, ageMs = 0) {
  const [, x = 0, y = 0, angle = 0, state = 0, hp = 0] = frame;
  const [toX = 0, toY = 0, fromX = 0, fromY = 0, stunMs = 0, slow = 0, broken = 0, stateMs = 0] =
    frame.slice(6);
  Object.assign(monster, {
    ...{ position: { x, y }, facing: wayOf(angle), state: STATES[state] ?? 'idle', hp },
    ...{ goal: { x: toX, y: toY }, strikeFrom: { x: fromX, y: fromY } },
    ...{ stunMs, stateMs: stateMs + ageMs },
    slow: slow === 0 ? null : { share: slow === 2 ? 0 : 0.5, leftMs: UNTIL_TOLD },
    // How much stronger hits are is a matter of the server
    broken: broken === 0 ? null : { share: 1, leftMs: UNTIL_TOLD },
  });
}

export const frameOfHelper = (helper: Helper): HelperFrame => {
  const { id, position, facing, walking, hurry, playerId, definition, attack } = helper;
  return [
    ...([id, tenth(position.x), tenth(position.y), angleOf(facing)] as const),
    ...([Number(walking), Number(hurry !== null), playerId, definition.id] as const),
    ...([attack?.skill.id ?? '', Math.round(attack?.ageMs ?? 0)] as const),
  ];
};

/** Who that is, as far as a browser needs to know. null = content that it does not have. */
export function helperOfFrame(
  { heroes }: WorldContent,
  [id, x, y, angle, walking, hurry, playerId, helperId, skillId, began]: HelperFrame,
  ageMs = 0,
): Helper | null {
  const definition = heroes.flatMap(helpersOf).find((one) => one.id === helperId);
  if (!definition) return null;
  const skill = heroes.flatMap(allAttacksOf).find((one) => one.id === skillId);
  const position = { x, y };
  return {
    ...{ id, playerId, definition, position, facing: wayOf(angle), walking: walking === 1 },
    attack: skill
      ? { skill, ageMs: began + ageMs, struck: true, target: position, leapt: 1 }
      : null,
    ...{ order: null, targetId: null, restMs: 0, leftMs: null, instead: false, stuckMs: 0 },
    hurry: hurry ? { share: 1, leftMs: UNTIL_TOLD } : null,
  };
}

const attacksOf = ({ hero }: Player) => [hero.basicAttack, ...hero.skills];

export function frameOfPlayer(player: Player): PlayerFrame {
  const { attack, dash, defeatedMs, walking, position, facing } = player;
  const [doing, ageMs] =
    defeatedMs !== null
      ? [DOING.defeated, defeatedMs]
      : dash
        ? [DOING.dash, dash.ageMs]
        : attack
          ? [DOING.attack, attack.ageMs]
          : [walking ? DOING.walk : DOING.rest, 0];
  return [
    ...([player.id, tenth(position.x), tenth(position.y), angleOf(facing), doing] as const),
    attack ? attacksOf(player).findIndex(({ id }) => id === attack.skill.id) : 0,
    ...([Math.ceil(player.hp), Number(player.hurtMs > 0), Number(player.safeMs > 0)] as const),
    player.buffs.map(({ id }) => id),
    Math.round(ageMs),
  ];
}

/** So long the picture of a hit stays. */
const HURT_SHOWN_MS = 260;

export function applyPlayerFrame(
  content: WorldContent,
  player: Player,
  frame: PlayerFrame,
  ageMs = 0,
) {
  const [, x, y, angle, doing, skill, hp, hurt, safe, buffs, began] = frame;
  const active = buffs.flatMap((id) => buffOf(content, id, UNTIL_TOLD) ?? []);
  const fast = doing === DOING.attack ? tempoOf({ buffs: active }) : 1;
  const age = began + ageMs * fast;
  const facing = wayOf(angle);
  const definition = attacksOf(player)[skill];
  Object.assign(player, {
    ...{ position: { x, y }, facing, hp, walking: doing === DOING.walk },
    dash: doing === DOING.dash ? { ageMs: age, way: facing } : null,
    attack:
      doing === DOING.attack && definition
        ? { skill: definition, ageMs: age, struck: 1, aim: null }
        : null,
    defeatedMs: doing === DOING.defeated ? age : null,
    hurtMs: hurt ? HURT_SHOWN_MS : 0,
    safeMs: safe ? UNTIL_TOLD : 0,
    buffs: active,
  });
}

function buffOf({ heroes, items }: WorldContent, id: string, leftMs: number): ActiveBuff | null {
  const definition =
    heroes.flatMap(({ skills }) => skills).find((skill) => skill.id === id)?.buff ??
    items.find((item) => item.id === id)?.use?.buff;
  return definition ? { id, definition, leftMs } : null;
}

export const cardOf = ({ id, name, look, hero, level, worn }: Player): PlayerCard => ({
  ...{ id, name, look, classId: hero.id, level, worn },
});

export const bookOf = (player: Player): Book => {
  const { level, experience, coins, bag, owned, quests, worn, armed } = player;
  return { level, experience, coins, bag: [...bag], owned, quests, worn, armed };
};

/** Exact numbers: the browser goes on from here with the same rules. */
export function frameOfSelf(player: Player): SelfFrame {
  const { position, facing, walking, hp, dash, safeMs, hurtMs, defeatedMs } = player;
  const { attack, waiting, buffs, cooldowns } = player;
  return {
    ...{ position, facing, walking, hp, dash, safeMs, hurtMs, defeatedMs },
    cooldowns: Object.fromEntries(Object.entries(cooldowns).filter(([, left]) => left > 0)),
    attack: attack && {
      skillId: attack.skill.id,
      ageMs: attack.ageMs,
      struck: attack.struck,
      aim: attack.aim,
    },
    waiting: waiting && {
      ...{ skillId: waiting.skill.id, leftMs: waiting.leftMs, aim: waiting.aim },
    },
    buffs: buffs.map(({ id, leftMs }) => ({ id, leftMs })),
  };
}

export function applySelfFrame(content: WorldContent, player: Player, frame: SelfFrame) {
  const skillOf = (id: string): SkillDefinition | undefined =>
    attacksOf(player).find((skill) => skill.id === id);
  const { attack, waiting, buffs, dash } = frame;
  const attacks = attack && skillOf(attack.skillId);
  const waits = waiting && skillOf(waiting.skillId);
  Object.assign(player, frame, {
    position: { ...frame.position },
    facing: { ...frame.facing },
    cooldowns: { ...frame.cooldowns },
    dash: dash && { ageMs: dash.ageMs, way: { ...dash.way } },
    attack: attacks
      ? { skill: attacks, ageMs: attack.ageMs, struck: attack.struck, aim: attack.aim }
      : null,
    waiting: waits ? { skill: waits, leftMs: waiting.leftMs, aim: waiting.aim } : null,
    buffs: buffs.flatMap(({ id, leftMs }) => buffOf(content, id, leftMs) ?? []),
  });
}

export const frameOfDrop = ({ id, itemId, count, grade, position, ageMs }: Drop): DropFrame => [
  ...([id, itemId, count, Math.round(position.x), Math.round(position.y)] as const),
  ...([grade === null ? 0 : GRADES.indexOf(grade) + 1, Math.round(ageMs)] as const),
];
export const dropOfFrame = (
  [id, itemId, count, x, y, grade, ageMs]: DropFrame,
  ownerId: string,
): Drop => ({
  ...{ id, ownerId, itemId, count, position: { x, y }, ageMs },
  grade: GRADES[grade - 1] ?? null,
});

/** The same for two frames that differ only in their age. */
export const newsOf = (frame: MonsterFrame | PlayerFrame | HelperFrame | DropFrame) =>
  JSON.stringify(frame.slice(0, -1));

export const zoneMessage = (
  zone: Zone,
  player: Player,
  { step, ack }: Pick<ZoneMessage, 'step' | 'ack'>,
): ZoneMessage => {
  const others = zone.players.filter(({ id }) => id !== player.id);
  return {
    ...{ mapId: zone.map.id, step, ack },
    ...{ you: frameOfSelf(player), book: bookOf(player) },
    cards: others.map(cardOf),
    players: others.map((other) => frameOfPlayer(other)),
    monsters: zone.monsters.map(frameOfMonster),
    helpers: zone.helpers.map(frameOfHelper),
    drops: zone.drops.filter(({ ownerId }) => ownerId === player.id).map(frameOfDrop),
  };
};

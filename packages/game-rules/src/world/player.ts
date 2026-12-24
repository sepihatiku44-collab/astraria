import type { ClassDefinition, ItemDefinition, SkillDefinition } from '@astraria/shared';
import { approach } from '../math';
import {
  advanceAttack,
  attackDurationMs,
  type ActiveAttack,
  type AttackSpec,
  type Strike,
} from './attack';
import { createBody, dropThrough, GRAVITY, moveBody, type Body, type Terrain } from './body';
import type { Emit } from './events';
import type { Facing } from './geometry';

export const PLAYER_ID = 'player';

/** Small allowances that make the controls feel fair. All in milliseconds. */
const COYOTE_MS = 90; // may still jump just after walking off an edge
const JUMP_BUFFER_MS = 120; // a jump pressed just before landing still counts
const ATTACK_BUFFER_MS = 220; // so does an attack or skill pressed during the previous attack
const COMBO_GRACE_MS = 260; // the chain continues this long after an attack has ended
/** Letting go of jump early makes a shorter jump. The shortest one still clears a 32 pixel step. */
const SHORT_JUMP_FACTOR = 0.72;

export const HURT_INVULNERABLE_MS = 900;
/** Potions help in a hard fight, but cannot win it alone. */
export const POTION_COOLDOWN_MS = 4000;
export const RESPAWN_INVULNERABLE_MS = 1500;
/** The player sees what happened before respawning. */
export const RESPAWN_DELAY_MS = 900;

/** What the player wants to do in this step. The same intents as the client messages in shared. */
export interface PlayerInput {
  moveX: -1 | 0 | 1;
  /** Held. Together with jump: drop through a platform. */
  down: boolean;
  /** Held. Longer hold = higher jump. */
  jumpHeld: boolean;
  /** Pressed since the last step. */
  jump: boolean;
  attack: boolean;
  /** Skill slot pressed since the last step, counted from 1. */
  skillSlot: number | null;
  /** Potion to drink in this step. Whoever sends it makes sure that the player has one. */
  useItemId: string | null;
  respawn: boolean;
}

export const NO_INPUT: Readonly<PlayerInput> = {
  moveX: 0,
  down: false,
  jumpHeld: false,
  jump: false,
  attack: false,
  skillSlot: null,
  useItemId: null,
  respawn: false,
};

export interface Player {
  id: typeof PLAYER_ID;
  body: Body;
  facing: Facing;
  hp: number;
  mp: number;
  state: 'free' | 'attacking' | 'hurt' | 'defeated';
  /** Time in the current state. */
  stateMs: number;
  attack: ActiveAttack | null;
  /** The combo hit that comes next, from 0. */
  comboStep: number;
  comboGraceMs: number;
  attackBufferMs: number;
  skillBufferMs: number;
  /** The slot that skillBufferMs is about. */
  bufferedSkill: number;
  jumpBufferMs: number;
  coyoteMs: number;
  /** Jumps left before the player must land. */
  airJumpsLeft: number;
  /** True while a jump can still be cut short. */
  rising: boolean;
  hurtMs: number;
  invulnerableMs: number;
  /** Milliseconds left for each skill ID. */
  cooldowns: Record<string, number>;
  /** Milliseconds until the next potion. */
  potionMs: number;
}

export interface PlayerKit {
  definition: ClassDefinition;
  combo: readonly AttackSpec[];
  /** Same order as the skill slots. */
  skills: readonly { definition: SkillDefinition; spec: AttackSpec; locked: boolean }[];
}

export function createPlayer(kit: PlayerKit, spawn: { x: number; y: number }): Player {
  return {
    id: PLAYER_ID,
    body: createBody(spawn.x, spawn.y, kit.definition.body),
    facing: 1,
    hp: kit.definition.stats.maxHp,
    mp: kit.definition.stats.maxMp,
    state: 'free',
    stateMs: 0,
    attack: null,
    comboStep: 0,
    comboGraceMs: 0,
    attackBufferMs: 0,
    skillBufferMs: 0,
    bufferedSkill: 0,
    jumpBufferMs: 0,
    coyoteMs: COYOTE_MS, // starts on the ground
    airJumpsLeft: kit.definition.movement.airJumps,
    rising: false,
    hurtMs: 0,
    invulnerableMs: 0,
    cooldowns: {},
    potionMs: 0,
  };
}

function setState(player: Player, state: Player['state']) {
  player.state = state;
  player.stateMs = 0;
}

/** Moves the player one step. Returns the strikes of the current attack that can hit now. */
export function stepPlayer(
  player: Player,
  kit: PlayerKit,
  terrain: Terrain,
  input: PlayerInput,
  seconds: number,
  emit: Emit,
): readonly Strike[] {
  const stepMs = seconds * 1000;
  const { stats, movement } = kit.definition;
  tickTimers(player, stepMs);

  let strikes: readonly Strike[] = [];
  if (player.state === 'defeated') {
    slowDown(player, movement.friction * seconds);
  } else {
    player.mp = Math.min(stats.maxMp, player.mp + stats.mpPerSecond * seconds);
    if (input.jump) player.jumpBufferMs = JUMP_BUFFER_MS;
    if (input.attack) player.attackBufferMs = ATTACK_BUFFER_MS;
    if (input.skillSlot !== null && isSkillReady(player, kit, input.skillSlot, emit)) {
      player.bufferedSkill = input.skillSlot;
      player.skillBufferMs = ATTACK_BUFFER_MS;
    }
    if (player.state === 'hurt') {
      slowDown(player, movement.friction * 0.4 * seconds);
      if (player.stateMs >= player.hurtMs && player.body.grounded) setState(player, 'free');
    } else {
      startActions(player, kit, terrain, input, emit);
      if (player.attack) strikes = runAttack(player, kit, stepMs, seconds);
      else run(player, kit, input, seconds);
    }
    if (player.rising && !input.jumpHeld && player.body.vy < 0) {
      player.body.vy *= SHORT_JUMP_FACTOR;
      player.rising = false;
    }
  }

  const wasGrounded = player.body.grounded;
  moveBody(player.body, terrain, seconds);
  if (player.body.grounded) {
    player.rising = false;
    player.coyoteMs = COYOTE_MS;
    player.airJumpsLeft = movement.airJumps;
    if (!wasGrounded) emit({ type: 'landed', actorId: player.id });
  }
  return strikes;
}

function tickTimers(player: Player, stepMs: number) {
  const left = (value: number) => Math.max(0, value - stepMs);
  player.stateMs += stepMs;
  player.comboGraceMs = left(player.comboGraceMs);
  player.attackBufferMs = left(player.attackBufferMs);
  player.skillBufferMs = left(player.skillBufferMs);
  player.jumpBufferMs = left(player.jumpBufferMs);
  player.coyoteMs = left(player.coyoteMs);
  player.invulnerableMs = left(player.invulnerableMs);
  player.potionMs = left(player.potionMs);
  for (const [id, value] of Object.entries(player.cooldowns)) player.cooldowns[id] = left(value);
}

function slowDown(player: Player, amount: number) {
  if (player.body.grounded) player.body.vx = approach(player.body.vx, 0, amount);
}

function run(player: Player, kit: PlayerKit, input: PlayerInput, seconds: number) {
  const { runSpeed, acceleration, friction, airAcceleration } = kit.definition.movement;
  const { body } = player;
  if (input.moveX !== 0) player.facing = input.moveX;
  const rate = !body.grounded ? airAcceleration : input.moveX === 0 ? friction : acceleration;
  body.vx = approach(body.vx, input.moveX * runSpeed, rate * seconds);
}

function startActions(
  player: Player,
  kit: PlayerKit,
  terrain: Terrain,
  input: PlayerInput,
  emit: Emit,
) {
  const { attack } = player;
  if (attack && attack.elapsedMs < attack.spec.cancelFromMs) return;
  if (player.skillBufferMs > 0) {
    useSkill(player, kit, input, emit);
    return;
  }
  if (player.jumpBufferMs > 0 && jump(player, kit, terrain, input, emit)) return;
  if (player.attackBufferMs > 0) {
    const hit = kit.combo[player.comboStep] ?? kit.combo[0];
    if (!hit) return;
    player.attackBufferMs = 0;
    startAttack(player, hit, input, emit);
    player.comboStep = (kit.combo.indexOf(hit) + 1) % kit.combo.length;
  }
}

function startAttack(player: Player, spec: AttackSpec, input: PlayerInput, emit: Emit) {
  if (input.moveX !== 0) player.facing = input.moveX;
  player.attack = { spec, elapsedMs: 0, strikeIndex: 0, hitIds: [], startedStrikes: 0 };
  player.rising = false;
  setState(player, 'attacking');
  emit({ type: 'attack-started', actorId: player.id, attackId: spec.id });
}

function isSkillReady(player: Player, kit: PlayerKit, slot: number, emit: Emit): boolean {
  const entry = kit.skills[slot - 1];
  if (!entry) return false;
  const { definition: skill, locked } = entry;
  const cooling = (player.cooldowns[skill.id] ?? 0) > 0;
  const reason = locked ? 'locked' : cooling ? 'cooldown' : player.mp < skill.mpCost ? 'mp' : null;
  if (reason) emit({ type: 'skill-refused', skillId: skill.id, reason });
  return reason === null;
}

function useSkill(player: Player, kit: PlayerKit, input: PlayerInput, emit: Emit) {
  const skill = kit.skills[player.bufferedSkill - 1];
  player.skillBufferMs = 0;
  if (!skill) return;
  player.mp -= skill.definition.mpCost;
  player.cooldowns[skill.definition.id] = skill.definition.cooldownMs;
  player.comboStep = 0;
  startAttack(player, skill.spec, input, emit);
}

function jump(
  player: Player,
  kit: PlayerKit,
  terrain: Terrain,
  input: PlayerInput,
  emit: Emit,
): boolean {
  const { body } = player;
  const { movement } = kit.definition;
  const wantsDown = input.down && body.grounded;
  if (wantsDown && dropThrough(body, terrain)) {
    player.coyoteMs = 0;
  } else if (!wantsDown && (player.coyoteMs > 0 || player.airJumpsLeft > 0)) {
    const inAir = player.coyoteMs <= 0;
    if (inAir) player.airJumpsLeft--;
    body.vy = -(inAir ? movement.airJumpSpeed : movement.jumpSpeed);
    // A second jump may also turn the player around at once
    if (inAir && input.moveX !== 0) body.vx = input.moveX * movement.runSpeed;
    body.grounded = false;
    player.rising = true;
    player.coyoteMs = 0;
    emit({ type: 'jumped', actorId: player.id, inAir });
  } else {
    return false;
  }
  player.jumpBufferMs = 0;
  endAttack(player);
  return true;
}

function runAttack(
  player: Player,
  kit: PlayerKit,
  stepMs: number,
  seconds: number,
): readonly Strike[] {
  const attack = player.attack as ActiveAttack;
  const { spec } = attack;
  const strikes = advanceAttack(attack, stepMs);
  const swinging =
    attack.elapsedMs >= spec.lungeFromMs && attack.elapsedMs < spec.startupMs + spec.activeMs;
  if (player.body.grounded) {
    if (swinging) player.body.vx = player.facing * spec.lungeSpeed;
    else slowDown(player, kit.definition.movement.friction * seconds);
  }
  if (attack.elapsedMs >= attackDurationMs(spec)) endAttack(player);
  return strikes;
}

function endAttack(player: Player) {
  if (!player.attack) return;
  player.comboGraceMs = COMBO_GRACE_MS;
  player.attack = null;
  setState(player, 'free');
}

/** Restarts the chain when the player waited too long. */
export function updateCombo(player: Player) {
  if (!player.attack && player.comboGraceMs === 0) player.comboStep = 0;
}

/** Drinks a potion. Its share counts from the full HP and MP. */
export function drinkPotion(
  player: Player,
  { definition: { stats } }: PlayerKit,
  { id: itemId, restores }: ItemDefinition,
  emit: Emit,
) {
  if (player.state === 'defeated') return;
  const helps =
    (restores.hp > 0 && player.hp < stats.maxHp) ||
    (restores.mp > 0 && player.mp <= stats.maxMp - 1);
  if (player.potionMs > 0 || !helps) {
    emit({ type: 'item-refused', itemId, reason: helps ? 'cooldown' : 'full' });
    return;
  }
  player.potionMs = POTION_COOLDOWN_MS;
  emit({ type: 'item-used', itemId });
  const { x, y } = player.body;
  const hp = healPlayer(player, stats.maxHp, restores.hp);
  if (hp > 0) emit({ type: 'healed', actorId: player.id, resource: 'hp', amount: hp, x, y });
  const mp = Math.min(stats.maxMp - player.mp, stats.maxMp * restores.mp);
  player.mp += mp;
  if (mp >= 1) {
    emit({ type: 'healed', actorId: player.id, resource: 'mp', amount: Math.round(mp), x, y });
  }
}

/** Gives HP back. Returns how much it really was. */
export function healPlayer(player: Player, maxHp: number, share: number): number {
  const amount = Math.min(maxHp - player.hp, Math.round(maxHp * share));
  player.hp += amount;
  return amount;
}

export interface IncomingHit {
  damage: number;
  direction: Facing;
  staggerMs: number;
  knockback: { x: number; up: number };
}

export const canBeHit = (player: Player) =>
  player.state !== 'defeated' && player.invulnerableMs === 0 && !player.attack?.spec.protectsUser;

export function hurtPlayer(player: Player, hit: IncomingHit, emit: Emit) {
  player.hp = Math.max(0, player.hp - hit.damage);
  player.attack = null;
  player.comboStep = 0;
  player.attackBufferMs = 0;
  player.skillBufferMs = 0;
  player.jumpBufferMs = 0;
  player.rising = false;
  player.hurtMs = hit.staggerMs;
  // Longer than the stagger, so a group of enemies cannot hold the player in place
  player.invulnerableMs = HURT_INVULNERABLE_MS;
  player.facing = hit.direction === 1 ? -1 : 1;
  player.body.vx = hit.direction * hit.knockback.x;
  if (hit.knockback.up > 0) {
    player.body.vy = -hit.knockback.up;
    player.body.grounded = false;
  }
  setState(player, player.hp === 0 ? 'defeated' : 'hurt');
  if (player.hp === 0) emit({ type: 'player-defeated' });
}

export const canRespawn = (player: Player) =>
  player.state === 'defeated' && player.stateMs >= RESPAWN_DELAY_MS;

/** Highest point of one full jump from the ground, in logical pixels. Used to check that maps can be played. */
export const jumpHeight = (kit: Pick<PlayerKit, 'definition'>) =>
  kit.definition.movement.jumpSpeed ** 2 / (2 * GRAVITY);

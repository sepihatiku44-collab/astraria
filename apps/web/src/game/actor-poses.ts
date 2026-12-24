import { DEFEATED_MS, type ActiveAttack, type Enemy, type Player } from '@astraria/game-rules';

/** Which picture shows an actor right now. Follows the simulation, never the other way round. */
export interface Pose {
  spriteId: string;
  frame: number;
}

const LAND_MS = 90;

/** How many frames of each attack animation show the startup, the active part and the recovery. */
const ATTACK_FRAMES: Readonly<Record<string, readonly [number, number, number]>> = {
  'warrior-slash-1': [1, 2, 2],
  'warrior-slash-2': [1, 2, 2],
  'warrior-slash-3': [2, 2, 2],
  'warrior-cleave': [2, 3, 2],
};

function loop(spriteId: string, frames: number, frameRate: number, clockMs: number): Pose {
  return { spriteId, frame: Math.floor((clockMs / 1000) * frameRate) % frames };
}

/** Plays the frames once over a given time and stays on the last one. */
function once(spriteId: string, frames: number, elapsedMs: number, durationMs: number): Pose {
  const frame = Math.floor((elapsedMs / Math.max(1, durationMs)) * frames);
  return { spriteId, frame: Math.min(frames - 1, Math.max(0, frame)) };
}

export function attackPose({ spec, elapsedMs }: ActiveAttack): Pose {
  const counts = ATTACK_FRAMES[spec.animationId];
  if (!counts) throw new Error(`No frames for the attack "${spec.animationId}"`);
  const lengths = [spec.startupMs, spec.hitbox.activeMs, spec.recoveryMs];
  let start = 0;
  let first = 0;
  for (const [index, count] of counts.entries()) {
    const length = lengths[index] ?? 0;
    if (elapsedMs < start + length || index === counts.length - 1) {
      const { frame } = once(spec.animationId, count, elapsedMs - start, length);
      return { spriteId: spec.animationId, frame: first + frame };
    }
    start += length;
    first += count;
  }
  return { spriteId: spec.animationId, frame: 0 };
}

export function playerPose(player: Player, clockMs: number, sinceLandingMs: number): Pose {
  const { body } = player;
  if (player.state === 'defeated') return once('warrior-defeated', 4, player.stateMs, 800);
  if (player.state === 'hurt') return once('warrior-hurt', 2, player.stateMs, player.hurtMs);
  if (player.attack) return attackPose(player.attack);
  if (!body.grounded) {
    const spriteId =
      body.vy < -90 ? 'warrior-jump' : body.vy < 110 ? 'warrior-apex' : 'warrior-fall';
    return { spriteId, frame: 0 };
  }
  if (Math.abs(body.vx) > 20) return loop('warrior-run', 8, 14, clockMs);
  if (sinceLandingMs < LAND_MS) return { spriteId: 'warrior-land', frame: 0 };
  return loop('warrior-idle', 4, 5, clockMs);
}

export function enemyPose(enemy: Enemy, clockMs: number): Pose {
  const { state, stateMs, definition } = enemy;
  const id = (name: string) => `${definition.id}-${name}`;
  switch (state) {
    case 'patrol':
    case 'return':
      return loop(id('walk'), 6, 7, clockMs);
    case 'chase':
      return Math.abs(enemy.body.vx) > 5
        ? loop(id('walk'), 6, 13, clockMs)
        : loop(id('idle'), 4, 5, clockMs);
    case 'detect':
      return once(id('detect'), 2, stateMs, definition.detectMs);
    case 'windup':
      return once(id('windup'), 2, stateMs, definition.attack.windupMs * 0.6);
    case 'attack':
      return once(id('attack'), 2, stateMs, enemy.hitbox.activeMs);
    case 'recover':
      return once(id('recover'), 2, stateMs, definition.attack.recoverMs);
    case 'hurt':
      return once(id('hurt'), 2, stateMs, enemy.staggerMs);
    case 'defeated':
      return once(id('defeated'), 4, stateMs, DEFEATED_MS);
    case 'idle':
      return loop(id('idle'), 4, 4, clockMs);
  }
}

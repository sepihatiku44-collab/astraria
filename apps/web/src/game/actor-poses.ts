import { DEFEATED_MS, type ActiveAttack, type Enemy, type Player } from '@astraria/game-rules';
import type { SpriteAsset } from '@astraria/shared';

/** Which picture shows an actor right now. Follows the simulation, never the other way round. */
export interface Pose {
  spriteId: string;
  frame: number;
}

const LAND_MS = 90;
const AIR_JUMP_MS = 380;

/** Times since something happened, for pictures that the simulation does not need to know about. */
export interface PlayerMoments {
  sinceLandingMs: number;
  sinceAirJumpMs: number;
}

export type Poses = ReturnType<typeof createPoses>;

/** Frame counts, speeds and attack phases come from the manifest, so new art needs no new code. */
export function createPoses(list: readonly SpriteAsset[]) {
  const sprites = new Map(list.map((sprite) => [sprite.id, sprite]));

  function spriteOf(spriteId: string): SpriteAsset {
    const sprite = sprites.get(spriteId);
    if (!sprite) throw new Error(`No picture "${spriteId}"`);
    return sprite;
  }

  /** Repeats at the speed from the manifest. pace 2 = twice as fast. */
  function loop(spriteId: string, clockMs: number, pace = 1): Pose {
    const { frames, frameRate } = spriteOf(spriteId);
    const frame = Math.floor((clockMs / 1000) * (frameRate ?? 0) * pace) % frames.length;
    return { spriteId, frame };
  }

  function frameAt(frames: number, elapsedMs: number, durationMs: number): number {
    const frame = Math.floor((elapsedMs / Math.max(1, durationMs)) * frames);
    return Math.min(frames - 1, Math.max(0, frame));
  }

  /** Plays the frames once over a given time and stays on the last one. */
  function once(spriteId: string, elapsedMs: number, durationMs: number): Pose {
    return { spriteId, frame: frameAt(spriteOf(spriteId).frames.length, elapsedMs, durationMs) };
  }

  function attackPose({ spec, elapsedMs }: ActiveAttack): Pose {
    const counts = spriteOf(spec.animationId).phases;
    if (!counts) throw new Error(`"${spec.animationId}" has no attack phases`);
    const lengths = [spec.startupMs, spec.activeMs, spec.recoveryMs];
    let start = 0;
    let first = 0;
    for (const [index, count] of counts.entries()) {
      const length = lengths[index] ?? 0;
      if (elapsedMs < start + length || index === counts.length - 1) {
        const frame = first + frameAt(count, elapsedMs - start, length);
        return { spriteId: spec.animationId, frame };
      }
      start += length;
      first += count;
    }
    return { spriteId: spec.animationId, frame: 0 };
  }

  function playerPose(
    player: Player,
    classId: string,
    clockMs: number,
    { sinceLandingMs, sinceAirJumpMs }: PlayerMoments,
  ): Pose {
    const { body } = player;
    const id = (name: string) => `${classId}-${name}`;
    if (player.state === 'defeated') return once(id('defeated'), player.stateMs, 800);
    if (player.state === 'hurt') return once(id('hurt'), player.stateMs, player.hurtMs);
    if (player.attack) return attackPose(player.attack);
    if (!body.grounded) {
      if (sinceAirJumpMs < AIR_JUMP_MS) return once(id('air-jump'), sinceAirJumpMs, AIR_JUMP_MS);
      return once(id(body.vy < -90 ? 'jump' : body.vy < 110 ? 'apex' : 'fall'), 0, 1);
    }
    if (Math.abs(body.vx) > 20) return loop(id('run'), clockMs);
    if (sinceLandingMs < LAND_MS) return once(id('land'), 0, 1);
    return loop(id('idle'), clockMs);
  }

  function enemyPose(enemy: Enemy, clockMs: number): Pose {
    const { state, stateMs, definition } = enemy;
    const id = (name: string) => `${definition.id}-${name}`;
    switch (state) {
      case 'patrol':
      case 'return':
        return loop(id('walk'), clockMs, 0.8);
      case 'chase':
        return Math.abs(enemy.body.vx) > 5
          ? loop(id('walk'), clockMs, 1.4)
          : loop(id('idle'), clockMs);
      case 'detect':
        return once(id('detect'), stateMs, definition.detectMs);
      case 'windup':
        return once(id('windup'), stateMs, definition.attack.windupMs * 0.6);
      case 'attack':
        return once(id('attack'), stateMs, enemy.hitbox.activeMs);
      case 'recover':
        return once(id('recover'), stateMs, definition.attack.recoverMs);
      case 'hurt':
        return once(id('hurt'), stateMs, enemy.staggerMs);
      case 'defeated':
        return once(id('defeated'), stateMs, DEFEATED_MS);
      case 'idle':
        return loop(id('idle'), clockMs);
    }
  }

  return { loop, once, attackPose, playerPose, enemyPose };
}

import type { Strike } from './attack';
import type { Terrain } from './body';
import { overlaps, placeBox, type Box, type Facing } from './geometry';

/** Something that flies on its own after an attack has sent it: an arrow, a bolt of magic. */
export interface Projectile {
  id: string;
  attackId: string;
  vfxId: string;
  maxTargets: number;
  strike: Strike;
  facing: Facing;
  /** The feet of the attacker at the start, moved forward since then. The hitbox starts here. */
  x: number;
  y: number;
  previousX: number;
  ageMs: number;
  hitIds: string[];
}

/** Everything it touched in the last step. */
export function projectileBox({ strike, facing, x, y, previousX }: Projectile): Box {
  const box = placeBox(strike.hitbox, { x, y }, facing);
  const way = Math.abs(x - previousX);
  return { ...box, x: facing === 1 ? box.x - way : box.x, width: box.width + way };
}

/** Flies one step. Returns false when it is over: too old, or it flew into a wall. */
export function moveProjectile(projectile: Projectile, terrain: Terrain, seconds: number): boolean {
  const { flight } = projectile.strike.hitbox;
  if (!flight) return false;
  projectile.previousX = projectile.x;
  projectile.x += projectile.facing * flight.speed * seconds;
  projectile.ageMs += seconds * 1000;
  if (projectile.ageMs >= flight.lifeMs) return false;
  // Only its upper middle must fit through, so it flies over a low step
  const box = placeBox(projectile.strike.hitbox, projectile, projectile.facing);
  const middle = {
    x: box.x + box.width / 2 - 1,
    y: box.y + box.height / 4,
    width: 2,
    height: 2,
  };
  return !terrain.solids.some((solid) => overlaps(solid, middle));
}

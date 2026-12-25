import type { Grade, MonsterDefinition } from '@aetheria/shared';
import { nextRandom } from '../random';
import { isBlocked } from '../world/collision';
import { distanceBetween, type Point } from '../world/geometry';
import type { Zone } from '../world/world';
import { giveItem } from './items';
import { giveGear, rollGrade } from './strength';

/** Something that lies on the ground. */
export interface Drop {
  id: number;
  /** Only they can see it and take it. */
  ownerId: string;
  /** null = coins. With a grade it is the ID of gear. */
  itemId: string | null;
  count: number;
  grade: Grade | null;
  position: Point;
  ageMs: number;
}

/** It can be seen this long before anybody can take it. */
export const DROP_REST_MS = 450;
export const DROP_LIFE_MS = 60_000;
const TAKE_RANGE = 30;
const SPREAD = 20;
const DROP_RADIUS = 5;

/** A monster leaves what its table says for one player. Every line is rolled for itself. */
export function dropLoot(
  zone: Zone,
  ownerId: string,
  { coins, loot, gear }: MonsterDefinition,
  at: Point,
) {
  const { random } = zone;
  const between = (from: number, to: number) =>
    from + Math.floor(nextRandom(random) * (to - from + 1));
  const put = (itemId: string | null, count: number, grade: Grade | null = null) => {
    if (count < 1) return;
    const angle = nextRandom(random) * Math.PI * 2;
    const far = SPREAD * (0.4 + 0.6 * nextRandom(random));
    const place = { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far * 0.74 };
    // Never behind a wall
    const position = isBlocked(zone.obstacles, place, DROP_RADIUS) ? { ...at } : place;
    zone.drops.push({ id: ++zone.lastDropId, ownerId, itemId, count, grade, position, ageMs: 0 });
  };
  put(null, between(coins.min, coins.max));
  for (const { itemId, chance, min, max } of loot) {
    if (nextRandom(random) < chance) put(itemId, between(min, max));
  }
  for (const { chance, pieces } of gear) {
    if (nextRandom(random) >= chance) continue;
    const piece = pieces[between(0, pieces.length - 1)];
    if (piece) put(piece, 1, rollGrade(zone.content.grades, random));
  }
}

/** Walking over something takes it. What does not fit into the bag stays there. */
export function stepDrops(zone: Zone, ms: number) {
  const { players, events } = zone;
  zone.drops = zone.drops.filter((drop) => {
    drop.ageMs += ms;
    if (drop.ageMs > DROP_LIFE_MS) return false;
    const player = players.find(({ id }) => id === drop.ownerId);
    if (!player) return false;
    if (drop.ageMs < DROP_REST_MS || player.defeatedMs !== null) return true;
    if (distanceBetween(drop.position, player.position) > TAKE_RANGE) return true;
    const { itemId, count, grade, position } = drop;
    if (itemId !== null && grade !== null) {
      const coins = giveGear(zone.content, player, itemId, grade);
      events.push({
        ...{ type: 'gear-found', playerId: player.id, gearId: itemId, grade, coins },
        at: { ...position },
      });
      return false;
    }
    const left = itemId === null ? 0 : giveItem(zone, player, itemId, count);
    if (itemId === null) player.coins += count;
    if (left < count)
      events.push({
        ...{ type: 'loot-taken', playerId: player.id, itemId },
        ...{ count: count - left, at: { ...position } },
      });
    drop.count = left;
    return left > 0;
  });
}

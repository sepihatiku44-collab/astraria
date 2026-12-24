import type { MonsterDefinition } from '@aetheria/shared';
import { nextRandom } from '../random';
import { isBlocked } from '../world/collision';
import { distanceBetween, type Point } from '../world/geometry';
import type { World } from '../world/world';
import { giveItem } from './items';

/** Something that lies on the ground. */
export interface Drop {
  id: number;
  /** null = coins. */
  itemId: string | null;
  count: number;
  position: Point;
  ageMs: number;
}

/** It can be seen this long before anybody can take it. */
export const DROP_REST_MS = 450;
export const DROP_LIFE_MS = 60_000;
const TAKE_RANGE = 30;
const SPREAD = 20;
const DROP_RADIUS = 5;

/** A monster leaves what its table says. Every line is rolled for itself. */
export function dropLoot(world: World, { coins, loot }: MonsterDefinition, at: Point) {
  const { random } = world;
  const between = (from: number, to: number) =>
    from + Math.floor(nextRandom(random) * (to - from + 1));
  const put = (itemId: string | null, count: number) => {
    if (count < 1) return;
    const angle = nextRandom(random) * Math.PI * 2;
    const far = SPREAD * (0.4 + 0.6 * nextRandom(random));
    const place = { x: at.x + Math.cos(angle) * far, y: at.y + Math.sin(angle) * far * 0.74 };
    // Never behind a wall
    const position = isBlocked(world.obstacles, place, DROP_RADIUS) ? { ...at } : place;
    world.drops.push({ id: ++world.lastDropId, itemId, count, position, ageMs: 0 });
  };
  put(null, between(coins.min, coins.max));
  for (const { itemId, chance, min, max } of loot) {
    if (nextRandom(random) < chance) put(itemId, between(min, max));
  }
}

/** Walking over something takes it. What does not fit into the bag stays there. */
export function stepDrops(world: World, ms: number) {
  const { player, events } = world;
  world.drops = world.drops.filter((drop) => {
    drop.ageMs += ms;
    if (drop.ageMs > DROP_LIFE_MS) return false;
    if (drop.ageMs < DROP_REST_MS || player.defeatedMs !== null) return true;
    if (distanceBetween(drop.position, player.position) > TAKE_RANGE) return true;
    const { itemId, count, position } = drop;
    const left = itemId === null ? 0 : giveItem(world, itemId, count);
    if (itemId === null) player.coins += count;
    if (left < count)
      events.push({ type: 'loot-taken', itemId, count: count - left, at: { ...position } });
    drop.count = left;
    return left > 0;
  });
}

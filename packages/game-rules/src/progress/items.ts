import { giveBuff, heroStats } from '../world/player';
import type { World } from '../world/world';
import { putInto, takeFrom } from './bag';

/** Puts as much as fits into the bag. Returns how many did not fit. */
export function giveItem(world: World, itemId: string, count: number): number {
  const item = world.content.items.find(({ id }) => id === itemId);
  if (!item) throw new Error(`Unknown item "${itemId}"`);
  const { bag, left } = putInto(world.player.bag, item, count);
  world.player.bag = bag;
  return left;
}

/** Uses up one. The rules decide whether that is possible now. */
export function useItem(world: World, itemId: string) {
  const { player, content, events } = world;
  const use = content.items.find(({ id }) => id === itemId)?.use;
  if (!use) return;
  if ((player.cooldowns[itemId] ?? 0) > 0) {
    events.push({ type: 'refused', reason: 'cooldown' });
    return;
  }
  const bag = takeFrom(player.bag, itemId, 1);
  if (!bag) {
    events.push({ type: 'refused', reason: 'missing' });
    return;
  }
  player.bag = bag;
  player.cooldowns[itemId] = use.cooldownMs;
  player.hp = Math.min(heroStats(world).maxHp, player.hp + use.heal);
  if (use.buff) giveBuff(world, itemId, use.buff);
  events.push({ type: 'item-used', itemId, at: { ...player.position } });
}

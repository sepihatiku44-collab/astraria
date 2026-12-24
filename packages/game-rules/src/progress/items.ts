import { giveBuff, heroStats, type Player } from '../world/player';
import type { Zone } from '../world/world';
import { putInto, takeFrom } from './bag';

/** Puts as much as fits into the bag. Returns how many did not fit. */
export function giveItem(zone: Zone, player: Player, itemId: string, count: number): number {
  const item = zone.content.items.find(({ id }) => id === itemId);
  if (!item) throw new Error(`Unknown item "${itemId}"`);
  const { bag, left } = putInto(player.bag, item, count);
  player.bag = bag;
  return left;
}

/** Uses up one. The rules decide whether that is possible now. */
export function useItem(zone: Zone, player: Player, itemId: string) {
  const { content, events } = zone;
  const use = content.items.find(({ id }) => id === itemId)?.use;
  if (!use) return;
  if ((player.cooldowns[itemId] ?? 0) > 0) {
    events.push({ type: 'refused', playerId: player.id, reason: 'cooldown' });
    return;
  }
  const bag = takeFrom(player.bag, itemId, 1);
  if (!bag) {
    events.push({ type: 'refused', playerId: player.id, reason: 'missing' });
    return;
  }
  player.bag = bag;
  player.cooldowns[itemId] = use.cooldownMs;
  player.hp = Math.min(heroStats(zone, player).maxHp, player.hp + use.heal);
  if (use.buff) giveBuff(zone, player, itemId, use.buff);
  events.push({ type: 'item-used', playerId: player.id, itemId, at: { ...player.position } });
}

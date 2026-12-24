import { heroStats, type Player } from '../world/player';
import type { Zone } from '../world/world';

/** Base EXP that is needed for the next level. null = the highest level. */
export const toNextLevel = ({ content }: Zone, player: Player): number | null =>
  content.levels.toNext[player.level - 1] ?? null;

/** Can lift someone over several levels. A new level heals. */
export function giveExperience(zone: Zone, player: Player, amount: number) {
  const { events } = zone;
  const { id: playerId } = player;
  let needed = toNextLevel(zone, player);
  if (amount <= 0 || needed === null) return;
  player.experience += amount;
  events.push({ type: 'experience', playerId, amount, at: { ...player.position } });
  while (needed !== null && player.experience >= needed) {
    player.experience -= needed;
    player.level++;
    player.hp = heroStats(zone, player).maxHp;
    events.push({ type: 'level-up', playerId, level: player.level, at: { ...player.position } });
    needed = toNextLevel(zone, player);
  }
  if (needed === null) player.experience = 0;
}

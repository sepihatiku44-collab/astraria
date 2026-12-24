import { heroStats } from '../world/player';
import type { World } from '../world/world';

/** Base EXP that is needed for the next level. null = the highest level. */
export const toNextLevel = ({ content, player }: World): number | null =>
  content.levels.toNext[player.level - 1] ?? null;

/** Can lift someone over several levels. A new level heals. */
export function giveExperience(world: World, amount: number) {
  const { player, events } = world;
  let needed = toNextLevel(world);
  if (amount <= 0 || needed === null) return;
  player.experience += amount;
  events.push({ type: 'experience', amount, at: { ...player.position } });
  while (needed !== null && player.experience >= needed) {
    player.experience -= needed;
    player.level++;
    player.hp = heroStats(world).maxHp;
    events.push({ type: 'level-up', level: player.level, at: { ...player.position } });
    needed = toNextLevel(world);
  }
  if (needed === null) player.experience = 0;
}

import type { MapDefinition } from '@aetheria/shared';
import { distanceBetween, type Point } from './geometry';

export const TALK_RANGE = 52;

/** Who the player can talk to: the nearest one in reach. */
export function npcInReach(map: MapDefinition, from: Point) {
  let best: MapDefinition['npcs'][number] | null = null;
  let nearest = TALK_RANGE;
  for (const npc of map.npcs) {
    const far = distanceBetween(from, npc);
    if (far > nearest) continue;
    nearest = far;
    best = npc;
  }
  return best;
}

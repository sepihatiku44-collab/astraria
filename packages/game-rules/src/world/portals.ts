import type { MapDefinition } from '@aetheria/shared';
import { distanceBetween, type Point } from './geometry';
import type { Player } from './player';
import type { Zone } from './world';

export const portalAt = ({ portals }: MapDefinition, at: Point) =>
  portals.find((portal) => distanceBetween(portal, at) <= portal.radius);

/** Whoever steps into a portal belongs on another map, if it is open. Who runs the zones moves them. */
export function stepPortals({ map, events }: Zone, player: Player) {
  if (player.defeatedMs !== null) return;
  const portal = portalAt(map, player.position);
  if (!portal) {
    player.atPortal = null;
    return;
  }
  // Only the first step into it counts, so nobody is sent back and forth
  if (player.atPortal === portal.id) return;
  player.atPortal = portal.id;
  if (portal.afterQuest && !player.quests[portal.afterQuest]?.completed) {
    const at = { x: portal.x, y: portal.y };
    events.push({ type: 'portal-closed', playerId: player.id, portalId: portal.id, at });
    return;
  }
  player.travel = { mapId: portal.toMapId, to: { ...portal.to } };
}

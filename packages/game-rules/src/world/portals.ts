import { noteVisit } from '../progress/quests';
import { distanceBetween } from './geometry';
import type { World } from './world';
import { enterMap } from './world';

/** Whoever steps into a portal comes out on another map, if it is open. */
export function stepPortals(world: World) {
  const { player, map, events } = world;
  if (player.defeatedMs !== null) return;
  const portal = map.portals.find(
    (entry) => distanceBetween(entry, player.position) <= entry.radius,
  );
  if (!portal) {
    world.atPortal = null;
    return;
  }
  // Only the first step into it counts, so nobody is sent back and forth
  if (world.atPortal === portal.id) return;
  world.atPortal = portal.id;
  if (portal.afterQuest && !player.quests[portal.afterQuest]?.completed) {
    events.push({ type: 'portal-closed', portalId: portal.id, at: { x: portal.x, y: portal.y } });
    return;
  }
  enterMap(world, portal.toMapId, portal.to);
  // Whoever comes out in the middle of the way back does not go back at once
  world.atPortal =
    world.map.portals.find((entry) => distanceBetween(entry, portal.to) <= entry.radius)?.id ??
    null;
  noteVisit(world);
  events.push({ type: 'map-entered', mapId: portal.toMapId });
}

import type { MapDefinition } from '@astraria/shared';
import type { Body } from './body';

/** Feet may be this far from a person or an object. */
const REACH = { x: 40, y: 36 };

export type Target = { kind: 'npc'; id: string } | { kind: 'object'; id: string };

/** The nearest person or usable object within reach. */
export function targetInReach(
  { npcs, interactables }: MapDefinition,
  { x, y }: Pick<Body, 'x' | 'y'>,
  isUsable: (objectId: string) => boolean,
): Target | null {
  const places: { target: Target; x: number; y: number }[] = [
    ...npcs.map((npc) => ({ target: { kind: 'npc' as const, id: npc.npcId }, x: npc.x, y: npc.y })),
    ...interactables
      .filter(({ id }) => isUsable(id))
      .map((object) => ({
        target: { kind: 'object' as const, id: object.id },
        x: object.x + object.width / 2,
        y: object.y + object.height,
      })),
  ];
  const [nearest] = places
    .filter((place) => Math.abs(place.x - x) <= REACH.x && Math.abs(place.y - y) <= REACH.y)
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  return nearest?.target ?? null;
}

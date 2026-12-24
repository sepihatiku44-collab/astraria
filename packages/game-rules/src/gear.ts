import type {
  ClassDefinition,
  GearDefinition,
  GearSlot,
  RigDefinition,
  WornGear,
} from '@aetheria/shared';
import type { World } from './world/world';

/** Puts something on. What was in its slot comes off. Returns false if that is not possible. */
export function wear({ player, gear }: World, gearId: string): boolean {
  const item = gear.find(({ id }) => id === gearId);
  if (!item || player.defeatedMs !== null) return false;
  player.worn = { ...player.worn, [item.slot]: item.id };
  return true;
}

export function takeOff({ player }: World, slot: GearSlot): boolean {
  if (player.worn[slot] === undefined || player.defeatedMs !== null) return false;
  player.worn = Object.fromEntries(Object.entries(player.worn).filter(([name]) => name !== slot));
  return true;
}

/** One picture of a figure. The full name of a frame is "<sprite>-<clip>-<direction>_<frame>". */
export interface FigureLayer {
  layer: string;
  sprite: string;
  /** The gear that it belongs to. null = the figure itself. */
  gearId: string | null;
}

/**
 * Which pictures make up someone, from back to front. The slots say what is worn, and the table of
 * the rig says where each slot lies. Unknown gear is left out: a new item must not break old games.
 */
export function layersOf(
  rig: RigDefinition,
  look: ClassDefinition['look'],
  worn: WornGear,
  gear: readonly GearDefinition[],
): FigureLayer[] {
  const items = Object.values(worn).flatMap((id) => gear.find((item) => item.id === id) ?? []);
  const hidden = new Set(items.flatMap(({ hides }) => hides));
  const shown = items.filter(({ slot }) => !hidden.has(slot));
  const pressed = shown.some(({ pressesHair }) => pressesHair);
  const layers: FigureLayer[] = [
    { layer: 'body', sprite: 'body', gearId: null },
    { layer: 'face', sprite: look.face, gearId: null },
    { layer: 'hair', sprite: pressed ? `${look.hair}-pressed` : look.hair, gearId: null },
    ...shown.flatMap(({ id, slot }) => {
      const { front, back } = rig.slots[slot];
      return [
        { layer: back, sprite: `${id}-back`, gearId: id },
        { layer: front, sprite: `${id}-front`, gearId: id },
      ];
    }),
  ];
  return layers.sort((a, b) => rig.layers.indexOf(a.layer) - rig.layers.indexOf(b.layer));
}

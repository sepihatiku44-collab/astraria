import type {
  Appearance,
  GearDefinition,
  GearSet,
  GearSlot,
  RigDefinition,
  WornGear,
} from '@aetheria/shared';
import type { Player } from './world/player';

/** Puts something on. What was in its slot comes off. Returns false if that is not possible. */
export function wear(
  { gear }: { gear: readonly GearDefinition[] },
  player: Player,
  gearId: string,
): boolean {
  const item = gear.find(({ id }) => id === gearId);
  if (!item || player.defeatedMs !== null) return false;
  if (item.earned && !player.earned.includes(gearId)) return false;
  player.worn = { ...player.worn, [item.slot]: item.id };
  return true;
}

export function takeOff(player: Player, slot: GearSlot): boolean {
  if (player.worn[slot] === undefined || player.defeatedMs !== null) return false;
  player.worn = Object.fromEntries(Object.entries(player.worn).filter(([name]) => name !== slot));
  return true;
}

/** What is worn and not covered by a costume. */
function visibleGear(worn: WornGear, gear: readonly GearDefinition[]): GearDefinition[] {
  const items = Object.values(worn).flatMap((id) => gear.find((item) => item.id === id) ?? []);
  const hidden = new Set(items.flatMap(({ hides }) => hides));
  return items.filter(({ slot }) => !hidden.has(slot));
}

/** The set that is complete. A piece below a costume does not count: an aura belongs to what is seen. */
export function completeSet(
  worn: WornGear,
  gear: readonly GearDefinition[],
  sets: readonly GearSet[],
): GearSet | null {
  const seen = new Set(visibleGear(worn, gear).map(({ id }) => id));
  return sets.find(({ pieces }) => pieces.every((id) => seen.has(id))) ?? null;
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
  look: Pick<Appearance, 'face' | 'hair'>,
  worn: WornGear,
  gear: readonly GearDefinition[],
): FigureLayer[] {
  const shown = visibleGear(worn, gear);
  const pressed = shown.some(({ pressesHair }) => pressesHair);
  const hair = pressed ? `${look.hair}-pressed` : look.hair;
  const layers: FigureLayer[] = [
    // Most hair has nothing behind the body
    { layer: 'hair-back', sprite: `${hair}-back`, gearId: null },
    { layer: 'body', sprite: 'body', gearId: null },
    { layer: 'face', sprite: look.face, gearId: null },
    { layer: 'hair', sprite: hair, gearId: null },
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

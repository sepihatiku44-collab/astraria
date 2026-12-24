import type { ItemDefinition } from '@aetheria/shared';

export interface BagSlot {
  itemId: string;
  count: number;
}
/** Its places from first to last. An empty place at the end is simply not there. */
export type Bag = readonly BagSlot[];
export const BAG_SIZE = 20;

export const countOf = (bag: Bag, itemId: string) =>
  bag.reduce((sum, slot) => sum + (slot.itemId === itemId ? slot.count : 0), 0);

/** Fills open stacks first. Returns the new bag and how many did not fit. */
export function putInto(bag: Bag, { id, stack }: ItemDefinition, count: number) {
  let left = count;
  const slots = bag.map((slot) => {
    if (slot.itemId !== id) return slot;
    const more = Math.min(left, stack - slot.count);
    left -= more;
    return { ...slot, count: slot.count + more };
  });
  while (left > 0 && slots.length < BAG_SIZE) {
    const more = Math.min(left, stack);
    slots.push({ itemId: id, count: more });
    left -= more;
  }
  return { bag: slots as Bag, left };
}

/** All of them or nothing. null = there are not enough. */
export function takeFrom(bag: Bag, itemId: string, count: number): Bag | null {
  if (countOf(bag, itemId) < count) return null;
  let left = count;
  // The newest stack gets smaller first
  const slots = [...bag].reverse().map((slot) => {
    if (slot.itemId !== itemId) return slot;
    const less = Math.min(left, slot.count);
    left -= less;
    return { ...slot, count: slot.count - less };
  });
  return slots.reverse().filter((slot) => slot.count > 0);
}

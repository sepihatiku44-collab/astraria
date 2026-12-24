interface Reusable {
  sprite: { visible: boolean };
}

/**
 * Something hidden from the pool, or something new. null when "max" are visible already, so a wild
 * fight can never use more than the quality setting allows.
 */
export function takeFree<T extends Reusable>(pool: T[], max: number, create: () => T): T | null {
  for (let i = 0; i < max; i++) {
    const entry = pool[i];
    if (!entry) {
      const created = create();
      pool.push(created);
      return created;
    }
    if (!entry.sprite.visible) return entry;
  }
  return null;
}

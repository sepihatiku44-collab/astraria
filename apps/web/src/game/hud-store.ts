import { canRespawn, type World } from '@astraria/game-rules';

/** What the HUD shows. React reads it, and only the game writes it. */
export interface HudState {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  skill: { name: string; mpCost: number; cooldownMs: number; remainingMs: number };
  defeatedEnemies: number;
  status: 'alive' | 'defeated' | 'can-respawn';
  notice: string | null;
}

export interface HudStore {
  getSnapshot(): HudState;
  subscribe(listener: () => void): () => void;
}

const COOLDOWN_STEP_MS = 100;

export function readHud(world: World, defeatedEnemies: number, notice: string | null): HudState {
  const { player, kit } = world;
  const skill = kit.skills[0]?.definition;
  const remaining = skill ? (player.cooldowns[skill.id] ?? 0) : 0;
  return {
    hp: player.hp,
    maxHp: kit.definition.stats.maxHp,
    mp: Math.floor(player.mp),
    maxMp: kit.definition.stats.maxMp,
    skill: {
      name: skill?.name ?? '',
      mpCost: skill?.mpCost ?? 0,
      cooldownMs: skill?.cooldownMs ?? 0,
      remainingMs: Math.ceil(remaining / COOLDOWN_STEP_MS) * COOLDOWN_STEP_MS,
    },
    defeatedEnemies,
    status: player.state !== 'defeated' ? 'alive' : canRespawn(player) ? 'can-respawn' : 'defeated',
    notice,
  };
}

/** Tells React only when something on the HUD has really changed. */
export function createHudStore(first: HudState): HudStore & { set(next: HudState): void } {
  let current = first;
  let text = JSON.stringify(first);
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next) {
      const nextText = JSON.stringify(next);
      if (nextText === text) return;
      text = nextText;
      current = next;
      for (const listener of listeners) listener();
    },
  };
}

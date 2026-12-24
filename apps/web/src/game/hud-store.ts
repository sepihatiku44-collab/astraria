import { canRespawn, type World } from '@astraria/game-rules';

export interface HudSkill {
  id: string;
  name: string;
  mpCost: number;
  cooldownMs: number;
  remainingMs: number;
}

/** What the HUD shows. React reads it, and only the game writes it. */
export interface HudState {
  mapName: string;
  classId: string;
  className: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  /** In the order of the skill buttons. */
  skills: HudSkill[];
  /** The ultimate that has just begun. Its name fills the screen for a moment. */
  ultimate: string | null;
  defeatedEnemies: number;
  status: 'alive' | 'defeated' | 'can-respawn';
  notice: string | null;
}

export interface HudStore {
  getSnapshot(): HudState;
  subscribe(listener: () => void): () => void;
}

const COOLDOWN_STEP_MS = 100;

export function readHud(
  world: World,
  defeatedEnemies: number,
  notice: string | null,
  ultimate: string | null,
): HudState {
  const { player, kit } = world;
  return {
    mapName: world.map.name,
    classId: kit.definition.id,
    className: kit.definition.name,
    hp: player.hp,
    maxHp: kit.definition.stats.maxHp,
    mp: Math.floor(player.mp),
    maxMp: kit.definition.stats.maxMp,
    skills: kit.skills.map(({ definition: { id, name, mpCost, cooldownMs } }) => {
      const steps = Math.ceil((player.cooldowns[id] ?? 0) / COOLDOWN_STEP_MS);
      return { id, name, mpCost, cooldownMs, remainingMs: steps * COOLDOWN_STEP_MS };
    }),
    ultimate,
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

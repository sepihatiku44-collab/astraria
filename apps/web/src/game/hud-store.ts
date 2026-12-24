import { canRespawn, type World } from '@aetheria/game-rules';
import type { WornGear } from '@aetheria/shared';

export interface HudSkill {
  id: string;
  name: string;
  cooldownMs: number;
  remainingMs: number;
}

export interface HudDialogue {
  npcId: string;
  speaker: string;
  role: string;
  lines: readonly string[];
}

/** What only the scene knows. */
export interface HudExtras {
  /** Who can be talked to now. */
  talkTo: string | null;
  dialogue: HudDialogue | null;
  /** How many monsters were defeated in this visit. */
  defeated: number;
}

/** What the HUD shows. React reads it, and only the game writes it. */
export interface HudState extends HudExtras {
  mapName: string;
  heroId: string;
  heroName: string;
  hp: number;
  maxHp: number;
  attack: { id: string; name: string };
  /** What helps the hero now, with the whole seconds that are left. */
  buffs: { id: string; name: string; seconds: number }[];
  /** In the order of the hotbar. */
  skills: HudSkill[];
  status: 'alive' | 'defeated' | 'can-respawn';
  worn: WornGear;
}

export interface HudStore {
  getSnapshot(): HudState;
  subscribe(listener: () => void): () => void;
}

const COOLDOWN_STEP_MS = 100;
const inSteps = (ms: number) => Math.ceil(ms / COOLDOWN_STEP_MS) * COOLDOWN_STEP_MS;

export function readHud({ player, hero, map }: World, extras: HudExtras): HudState {
  return {
    mapName: map.name,
    heroId: hero.id,
    heroName: hero.name,
    hp: player.hp,
    maxHp: hero.stats.maxHp,
    attack: { id: hero.basicAttack.id, name: hero.basicAttack.name },
    skills: hero.skills.map(({ id, name, cooldownMs }) => ({
      ...{ id, name, cooldownMs },
      remainingMs: inSteps(player.cooldowns[id] ?? 0),
    })),
    buffs: player.buffs.map(({ id, leftMs }) => ({
      id,
      name: hero.skills.find((skill) => skill.id === id)?.name ?? id,
      seconds: Math.ceil(leftMs / 1000),
    })),
    status: player.defeatedMs === null ? 'alive' : canRespawn(player) ? 'can-respawn' : 'defeated',
    worn: player.worn,
    ...extras,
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

import { canRespawn, type World } from '@astraria/game-rules';

export interface HudSkill {
  id: string;
  name: string;
  mpCost: number;
  cooldownMs: number;
  remainingMs: number;
  /** A quest has to unlock it first. */
  locked: boolean;
}

export interface HudNotice {
  text: string;
  /** A step of the story, not just a refused button. */
  story: boolean;
}

/** Something in reach that the player can use. */
export interface HudTarget {
  kind: 'talk' | 'use';
  /** For example "Talk to Warden Mira". */
  text: string;
}

export interface HudDialogue {
  npcId: string;
  speaker: string;
  lines: readonly string[];
}

/** What only the scene knows. */
export interface HudExtras {
  defeatedEnemies: number;
  notice: HudNotice | null;
  /** The ultimate that has just begun. Its name fills the screen for a moment. */
  ultimate: string | null;
  target: HudTarget | null;
  dialogue: HudDialogue | null;
  /** Where the goal of the quest is, when it is not on the screen. */
  goal: 'left' | 'right' | null;
}

/** What the HUD shows. React reads it, and only the game writes it. */
export interface HudState extends HudExtras {
  mapName: string;
  classId: string;
  className: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  /** In the order of the skill buttons. */
  skills: HudSkill[];
  /** Until the next potion. */
  potionMs: number;
  status: 'alive' | 'defeated' | 'can-respawn';
}

export const NO_EXTRAS: HudExtras = {
  defeatedEnemies: 0,
  notice: null,
  ultimate: null,
  target: null,
  dialogue: null,
  goal: null,
};

export interface HudStore {
  getSnapshot(): HudState;
  subscribe(listener: () => void): () => void;
}

const COOLDOWN_STEP_MS = 100;

const inSteps = (ms: number) => Math.ceil(ms / COOLDOWN_STEP_MS) * COOLDOWN_STEP_MS;

export function readHud(world: World, extras: HudExtras): HudState {
  const { player, kit } = world;
  return {
    mapName: world.map.name,
    classId: kit.definition.id,
    className: kit.definition.name,
    hp: player.hp,
    maxHp: kit.definition.stats.maxHp,
    mp: Math.floor(player.mp),
    maxMp: kit.definition.stats.maxMp,
    skills: kit.skills.map(({ definition: { id, name, mpCost, cooldownMs }, locked }) => ({
      ...{ id, name, mpCost, cooldownMs, locked },
      remainingMs: inSteps(player.cooldowns[id] ?? 0),
    })),
    potionMs: inSteps(player.potionMs),
    status: player.state !== 'defeated' ? 'alive' : canRespawn(player) ? 'can-respawn' : 'defeated',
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

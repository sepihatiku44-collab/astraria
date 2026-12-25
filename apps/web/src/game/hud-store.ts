import { npcs } from '@aetheria/content';
import {
  betterGear,
  canRespawn,
  countOf,
  heroStats,
  objectivesOf,
  questState,
  toNextLevel,
  type Bag,
  type World,
} from '@aetheria/game-rules';
import type { GearSlot, Grade, OwnedGear, Strength, WornGear } from '@aetheria/shared';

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
  /** A choice at the end of the talk. */
  quest: { id: string; kind: 'offer' | 'reward'; name: string; rewards: HudReward[] } | null;
}

export interface HudReward {
  /** null = experience has no picture. */
  picture: string | null;
  text: string;
}

export interface HudQuest {
  id: string;
  name: string;
  objectives: { text: string; now: number; goal: number }[];
  /** Where to go when nothing is left to do. */
  next: string | null;
}

/** A short message. big = in the middle, for great moments. */
export interface HudToast {
  id: number;
  /** The last ones tell of found gear. */
  kind: 'small' | 'warning' | 'big' | `grade-${Grade}`;
  text: string;
}

/** What only the scene knows. */
export interface HudExtras {
  /** Who can be talked to now. */
  talkTo: string | null;
  dialogue: HudDialogue | null;
  /** How many monsters were defeated in this visit. */
  defeated: number;
  toasts: HudToast[];
  /** The head of the hero, as the address of a picture. */
  portrait: string | null;
}

/** What the HUD shows. React reads it, and only the game writes it. */
export interface HudState extends HudExtras {
  mapName: string;
  heroId: string;
  heroName: string;
  hp: number;
  maxHp: number;
  level: number;
  experience: number;
  /** null = the highest level. */
  toNext: number | null;
  coins: number;
  bag: Bag;
  /** Found gear, what of it is in use, and which pieces would be better. */
  owned: OwnedGear;
  armed: WornGear;
  better: readonly string[];
  /** With level and gear. */
  strength: Strength;
  /** On its own button. */
  quickItem: (HudSkill & { count: number }) | null;
  quests: HudQuest[];
  attack: { id: string; name: string };
  dash: HudSkill;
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

const cooling = (
  { id, name, cooldownMs }: Omit<HudSkill, 'remainingMs'>,
  cooldowns: Record<string, number>,
): HudSkill => ({ id, name, cooldownMs, remainingMs: inSteps(cooldowns[id] ?? 0) });

export const GRADE_NAMES: Record<Grade, string> = {
  ...{ common: 'Common', uncommon: 'Uncommon', rare: 'Rare' },
  ...{ epic: 'Epic', legendary: 'Legendary' },
};

export const SLOT_NAMES: Record<GearSlot, string> = {
  weapon: 'Weapon',
  offhand: 'Off hand',
  head: 'Head',
  body: 'Body',
  gloves: 'Gloves',
  boots: 'Boots',
  'accessory-1': 'Accessory 1',
  'accessory-2': 'Accessory 2',
  costume: 'Costume',
};

export const nameOfNpc = (id: string) => npcs.find((npc) => npc.id === id)?.name ?? id;

function readQuests(world: World): HudQuest[] {
  const { quests } = world.content;
  const of = (...states: ReturnType<typeof questState>[]) =>
    quests.filter((quest) => states.includes(questState(world.player, quest)));
  const active = of('accepted', 'ready').map((quest) => ({
    ...{ id: quest.id, name: quest.name, objectives: objectivesOf(world.player, quest) },
    next:
      questState(world.player, quest) === 'ready' ? `Go back to ${nameOfNpc(quest.npcId)}` : null,
  }));
  if (active.length > 0) return active;
  // Nobody should wonder what to do
  return of('available')
    .slice(0, 1)
    .map(({ id, npcId }) => ({
      ...{ id, name: `${nameOfNpc(npcId)} needs help`, objectives: [] },
      next: `Talk to ${nameOfNpc(npcId)}`,
    }));
}

/** The first thing in the content that can be used. */
export const quickItemOf = ({ content }: World) => content.items.find(({ use }) => use);

function readQuickItem(world: World): HudState['quickItem'] {
  const item = quickItemOf(world);
  if (!item?.use) return null;
  const { player } = world;
  return {
    ...cooling({ ...item, cooldownMs: item.use.cooldownMs }, player.cooldowns),
    count: countOf(player.bag, item.id),
  };
}

export function readHud(world: World, extras: HudExtras): HudState {
  const { player, map, content } = world;
  const { hero } = player;
  const strength = heroStats(world, player);
  const helpers = [...content.heroes.flatMap(({ skills }) => skills), ...content.items];
  return {
    mapName: map.name,
    heroId: hero.id,
    heroName: player.name,
    hp: Math.ceil(player.hp),
    maxHp: strength.maxHp,
    ...{ level: player.level, experience: player.experience, toNext: toNextLevel(world, player) },
    ...{ coins: player.coins, bag: player.bag, owned: player.owned },
    ...{ armed: player.armed, strength },
    better: betterGear(content, player).map(({ id }) => id),
    quickItem: readQuickItem(world),
    quests: readQuests(world),
    attack: { id: hero.basicAttack.id, name: hero.basicAttack.name },
    dash: cooling(hero.dash, player.cooldowns),
    skills: hero.skills.map((skill) => cooling(skill, player.cooldowns)),
    buffs: player.buffs.map(({ id, leftMs }) => ({
      id,
      name: helpers.find((helper) => helper.id === id)?.name ?? id,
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

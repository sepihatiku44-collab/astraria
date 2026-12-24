import type {
  Appearance,
  CharacterSave,
  ClassDefinition,
  EnemyDefinition,
  ItemDefinition,
  MapDefinition,
  NpcDefinition,
  ProgressAction,
  ProgressEvent,
  QuestDefinition,
  SkillDefinition,
} from '@astraria/shared';
import { DEFEATED_MS } from '../world/enemy';
import { addXp, enemyStatsAt } from './level';

export interface ProgressContent {
  map: MapDefinition;
  classes: readonly ClassDefinition[];
  skills: readonly SkillDefinition[];
  enemies: readonly EnemyDefinition[];
  items: readonly ItemDefinition[];
  npcs: readonly NpcDefinition[];
  /** In the order of the story. */
  quests: readonly QuestDefinition[];
  /** Experience that each level needs for the next one. */
  levelXp: readonly number[];
  bagSlots: number;
  starterItems: readonly { itemId: string; quantity: number }[];
}

export type RefusedReason = 'too-fast' | 'not-now' | 'unknown' | 'no-item';
export interface ProgressResult {
  save: CharacterSave;
  events: ProgressEvent[];
  /** Actions that were not possible. They changed nothing. */
  refused: { index: number; reason: RefusedReason }[];
}

/** A new run begins with all enemies there, so a group may fall twice in a short time. */
const FULL_GROUPS = 2;

const groupsOf = ({ map }: ProgressContent) => map.enemySpawnGroups;
const mostCredit = (group: MapDefinition['enemySpawnGroups'][number]) =>
  group.maxAlive * (group.onDemand ? 1 : FULL_GROUPS);

export interface NewCharacter {
  id: string;
  name: string;
  classId: string;
  appearance: Appearance;
}

export function createSave(
  character: NewCharacter,
  content: ProgressContent,
  nowMs: number,
): CharacterSave {
  const save: CharacterSave = {
    ...character,
    level: 1,
    xp: 0,
    mapId: content.map.mapId,
    spawnId: content.map.spawnPoints[0]?.id ?? 'start',
    items: [],
    quests: [],
    unlockedSkillIds: [],
    credit: {
      atMs: nowMs,
      groups: Object.fromEntries(groupsOf(content).map((group) => [group.id, mostCredit(group)])),
    },
    version: 1,
  };
  for (const { itemId, quantity } of content.starterItems) addItem(save, content, itemId, quantity);
  startNextQuest(save, content);
  return save;
}

/** The part of the story that is open now. null = everything is done. */
export function openStep(save: Pick<CharacterSave, 'quests'>, content: ProgressContent) {
  const progress = save.quests.find(({ status }) => status === 'active');
  const quest = content.quests.find(({ id }) => id === progress?.questId);
  const step = quest?.steps[progress?.step ?? 0];
  if (!progress || !quest || !step) return null;
  const { objective } = step;
  const total =
    objective.kind === 'defeat'
      ? objective.count
      : objective.kind === 'interact'
        ? objective.objectIds.length
        : 1;
  return { quest, step, progress, done: Math.min(total, progress.count), total };
}

/** Enemies that only come while a quest asks for them. */
export function wantedEnemyId(save: CharacterSave, content: ProgressContent): string | null {
  const objective = openStep(save, content)?.step.objective;
  return objective?.kind === 'defeat' ? objective.enemyId : null;
}

/** Objects of the map that the player can use now. */
export function openObjectIds(save: CharacterSave, content: ProgressContent): string[] {
  const open = openStep(save, content);
  if (open?.step.objective.kind !== 'interact') return [];
  const { objectIds } = open.step.objective;
  return objectIds.filter((id) => !open.progress.objects.includes(id));
}

/** True once the player has used this object in a quest: a crate is gone, a waystone shines. */
export function isObjectDone(
  { quests }: Pick<CharacterSave, 'quests'>,
  content: Pick<ProgressContent, 'quests'>,
  objectId: string,
): boolean {
  return content.quests.some((quest) => {
    const progress = quests.find(({ questId }) => questId === quest.id);
    const index = quest.steps.findIndex(
      ({ objective }) => objective.kind === 'interact' && objective.objectIds.includes(objectId),
    );
    if (!progress || index < 0) return false;
    const past = progress.status === 'done' || progress.step > index;
    return past || (progress.step === index && progress.objects.includes(objectId));
  });
}

/** Where the character may come back: the first place, and waystones that shine. */
export function isSpawnOpen(save: CharacterSave, content: ProgressContent, spawnId: string) {
  const { spawnPoints, interactables } = content.map;
  if (!spawnPoints.some(({ id }) => id === spawnId)) return false;
  const waystone = interactables.find(({ spawnId: at }) => at === spawnId);
  return !waystone || isObjectDone(save, content, waystone.id);
}

/** The ultimate of a class stays locked until a quest unlocks it. */
export function lockedSkillIds(save: CharacterSave, content: ProgressContent): string[] {
  const playerClass = content.classes.find(({ id }) => id === save.classId);
  return (playerClass?.skillIds ?? []).filter((id) => {
    const skill = content.skills.find((entry) => entry.id === id);
    return skill?.ultimate && !save.unlockedSkillIds.includes(id);
  });
}

export function itemCount({ items }: Pick<CharacterSave, 'items'>, itemId: string): number {
  return items.reduce((sum, item) => sum + (item.itemId === itemId ? item.quantity : 0), 0);
}

/**
 * The only way a character changes. It gets what the player says that happened and decides what it
 * is worth. The same code runs on the server for accounts, and on the device for characters
 * without an account.
 */
export function applyActions(
  before: CharacterSave,
  actions: readonly ProgressAction[],
  content: ProgressContent,
  nowMs: number,
): ProgressResult {
  const save = JSON.parse(JSON.stringify(before)) as CharacterSave;
  const events: ProgressEvent[] = [];
  const refused: ProgressResult['refused'] = [];
  refillCredit(save, content, nowMs);
  actions.forEach((action, index) => {
    const reason = applyAction(save, action, content, events);
    if (reason) refused.push({ index, reason });
  });
  save.version = before.version + 1;
  return { save, events, refused };
}

/**
 * Until the server runs the fights itself (Phase 4), a defeat cannot be proved. But nobody can
 * defeat more enemies than the map has. Each group gives credit as fast as it comes back to life.
 */
function refillCredit(save: CharacterSave, content: ProgressContent, nowMs: number) {
  const elapsedMs = Math.max(0, nowMs - save.credit.atMs);
  const groups: Record<string, number> = {};
  for (const group of groupsOf(content)) {
    const most = mostCredit(group);
    const back = (elapsedMs * group.maxAlive) / (group.respawnMs + DEFEATED_MS);
    groups[group.id] = Math.min(most, (save.credit.groups[group.id] ?? most) + back);
  }
  save.credit = { atMs: Math.max(nowMs, save.credit.atMs), groups };
}

function applyAction(
  save: CharacterSave,
  action: ProgressAction,
  content: ProgressContent,
  events: ProgressEvent[],
): RefusedReason | null {
  const objective = openStep(save, content)?.step.objective;
  switch (action.kind) {
    case 'defeat': {
      const group = groupsOf(content).find(({ id }) => id === action.groupId);
      const enemy = content.enemies.find(({ id }) => id === group?.enemyId);
      if (!group || !enemy) return 'unknown';
      const wanted = objective?.kind === 'defeat' && objective.enemyId === enemy.id;
      if (group.onDemand && !wanted) return 'not-now';
      const credit = save.credit.groups[group.id] ?? 0;
      if (credit < 1) return 'too-fast';
      save.credit.groups[group.id] = credit - 1;
      gainXp(save, enemyStatsAt(enemy, group.level).xp, content, events);
      if (wanted) countForQuest(save, content, events, null);
      return null;
    }
    case 'talk': {
      const npc = content.npcs.find(({ id }) => id === action.npcId);
      if (!npc || !content.map.npcs.some(({ npcId }) => npcId === npc.id)) return 'unknown';
      for (const { itemId, quantity } of npc.restock) {
        const missing = quantity - itemCount(save, itemId);
        if (missing > 0) giveItem(save, content, itemId, missing, events);
      }
      if (objective?.kind === 'talk' && objective.npcId === npc.id) {
        countForQuest(save, content, events, null);
      }
      return null;
    }
    case 'interact': {
      const object = content.map.interactables.find(({ id }) => id === action.objectId);
      if (!object) return 'unknown';
      if (!openObjectIds(save, content).includes(action.objectId)) return 'not-now';
      countForQuest(save, content, events, action.objectId);
      save.spawnId = object.spawnId ?? save.spawnId;
      return null;
    }
    case 'use-item': {
      const item = content.items.find(({ id }) => id === action.itemId);
      if (!item) return 'unknown';
      if (!takeItem(save, item.id)) return 'no-item';
      events.push({ type: 'item-used', itemId: item.id });
      return null;
    }
    case 'checkpoint':
      if (!content.map.spawnPoints.some(({ id }) => id === action.spawnId)) return 'unknown';
      if (!isSpawnOpen(save, content, action.spawnId)) return 'not-now';
      save.spawnId = action.spawnId;
      return null;
  }
}

function gainXp(
  save: CharacterSave,
  amount: number,
  { levelXp }: ProgressContent,
  events: ProgressEvent[],
) {
  if (amount <= 0 || save.level > levelXp.length) return; // the highest level
  const { level, xp } = addXp(save, amount, levelXp);
  events.push({ type: 'xp', amount });
  for (let reached = save.level + 1; reached <= level; reached++) {
    events.push({ type: 'level-up', level: reached });
  }
  save.level = level;
  save.xp = xp;
}

/** One more for the open step. Opens the next step when it is complete, or ends the quest. */
function countForQuest(
  save: CharacterSave,
  content: ProgressContent,
  events: ProgressEvent[],
  objectId: string | null,
) {
  const open = openStep(save, content);
  if (!open) return;
  const { quest, progress, total } = open;
  progress.count++;
  if (objectId) progress.objects.push(objectId);
  if (progress.count < total) return;
  progress.step++;
  progress.count = 0;
  progress.objects = [];
  if (progress.step < quest.steps.length) {
    events.push({ type: 'quest-step', questId: quest.id, step: progress.step });
    return;
  }
  progress.status = 'done';
  events.push({ type: 'quest-done', questId: quest.id });
  for (const { itemId, quantity } of quest.rewards.items) {
    giveItem(save, content, itemId, quantity, events);
  }
  gainXp(save, quest.rewards.xp, content, events);
  if (quest.rewards.unlocksUltimate) unlockUltimate(save, content, events);
  startNextQuest(save, content);
}

function unlockUltimate(save: CharacterSave, content: ProgressContent, events: ProgressEvent[]) {
  const playerClass = content.classes.find(({ id }) => id === save.classId);
  const ultimate = content.skills.find(
    ({ id, ultimate: isUltimate }) => isUltimate && playerClass?.skillIds.includes(id),
  );
  if (!ultimate || save.unlockedSkillIds.includes(ultimate.id)) return;
  save.unlockedSkillIds.push(ultimate.id);
  events.push({ type: 'skill-unlocked', skillId: ultimate.id });
}

function startNextQuest(save: CharacterSave, { quests }: ProgressContent) {
  const next = quests.find(({ id }) => !save.quests.some(({ questId }) => questId === id));
  if (next) {
    save.quests.push({ questId: next.id, status: 'active', step: 0, count: 0, objects: [] });
  }
}

function giveItem(
  save: CharacterSave,
  content: ProgressContent,
  itemId: string,
  quantity: number,
  events: ProgressEvent[],
) {
  const given = addItem(save, content, itemId, quantity);
  if (given > 0) events.push({ type: 'item', itemId, quantity: given });
}

/** Fills stacks first, then free slots. Returns how many had room. */
export function addItem(
  save: CharacterSave,
  { items, bagSlots }: ProgressContent,
  itemId: string,
  quantity: number,
): number {
  const maxStack = items.find(({ id }) => id === itemId)?.maxStack ?? 1;
  let left = quantity;
  for (const stack of save.items) {
    if (stack.itemId !== itemId) continue;
    const more = Math.min(left, maxStack - stack.quantity);
    stack.quantity += more;
    left -= more;
  }
  for (let slot = 0; slot < bagSlots && left > 0; slot++) {
    if (save.items.some((stack) => stack.slot === slot)) continue;
    const more = Math.min(left, maxStack);
    save.items.push({ itemId, quantity: more, slot });
    left -= more;
  }
  save.items.sort((a, b) => a.slot - b.slot);
  return quantity - left;
}

function takeItem(save: CharacterSave, itemId: string): boolean {
  // The smallest stack first, so the bag gets tidier
  const [stack] = save.items
    .filter((item) => item.itemId === itemId)
    .sort((a, b) => a.quantity - b.quantity);
  if (!stack) return false;
  stack.quantity--;
  if (stack.quantity === 0) save.items = save.items.filter((item) => item !== stack);
  return true;
}

import type { QuestDefinition, QuestObjective } from '@aetheria/shared';
import type { World } from '../world/world';
import { countOf, takeFrom } from './bag';
import { giveExperience } from './experience';
import { giveItem } from './items';

/** What the player has done for a quest. Things to collect are counted in the bag instead. */
export interface QuestProgress {
  completed: boolean;
  /** One number for each objective. */
  counts: number[];
}
export type QuestState = 'locked' | 'available' | 'accepted' | 'ready' | 'completed';

const goalOf = (objective: QuestObjective) => ('count' in objective ? objective.count : 1);

/** How far each objective is. */
export function objectivesOf({ player }: World, quest: QuestDefinition) {
  const counts = player.quests[quest.id]?.counts ?? [];
  return quest.objectives.map((objective, index) => {
    const goal = goalOf(objective);
    const now =
      objective.type === 'collect' ? countOf(player.bag, objective.itemId) : (counts[index] ?? 0);
    return { text: objective.text, goal, now: Math.min(goal, now) };
  });
}

export function questState(world: World, quest: QuestDefinition): QuestState {
  const { quests } = world.player;
  const progress = quests[quest.id];
  if (progress?.completed) return 'completed';
  if (progress) {
    return objectivesOf(world, quest).every(({ now, goal }) => now >= goal) ? 'ready' : 'accepted';
  }
  return quest.after === undefined || quests[quest.after]?.completed ? 'available' : 'locked';
}

const ORDER = ['ready', 'available', 'accepted'] as const;
/** What someone wants to talk about: first a finished quest, then a new one. */
export function questOf(world: World, npcId: string) {
  for (const state of ORDER) {
    const quest = world.content.quests.find(
      (entry) => entry.npcId === npcId && questState(world, entry) === state,
    );
    if (quest) return { quest, state };
  }
  return null;
}

export function acceptQuest(world: World, questId: string): boolean {
  const quest = world.content.quests.find(({ id }) => id === questId);
  if (!quest || questState(world, quest) !== 'available') return false;
  world.player.quests[questId] = { completed: false, counts: quest.objectives.map(() => 0) };
  world.events.push({ type: 'quest-accepted', questId });
  noteVisit(world);
  return true;
}

/** Hands over and pays once. A second time does nothing, because the quest is then completed. */
export function completeQuest(world: World, questId: string): boolean {
  const { player, content } = world;
  const quest = content.quests.find(({ id }) => id === questId);
  const progress = player.quests[questId];
  if (!quest || !progress || questState(world, quest) !== 'ready') return false;
  for (const objective of quest.objectives) {
    if (objective.type === 'collect')
      player.bag = takeFrom(player.bag, objective.itemId, objective.count) ?? player.bag;
  }
  progress.completed = true;
  const { experience, coins, items, gearIds } = quest.rewards;
  player.coins += coins;
  for (const { itemId, count } of items) {
    const left = giveItem(world, itemId, count);
    // A full bag loses nothing: the rest lies at the feet
    if (left > 0) {
      const position = { ...player.position };
      world.drops.push({ id: ++world.lastDropId, itemId, count: left, position, ageMs: 0 });
    }
  }
  player.earned = [...player.earned, ...gearIds];
  world.events.push({ type: 'quest-completed', questId });
  giveExperience(world, experience);
  return true;
}

export const noteDefeat = (world: World, monsterId: string) =>
  note(world, (objective) => objective.type === 'defeat' && objective.monsterId === monsterId);
export const noteVisit = (world: World) =>
  note(world, (objective) => objective.type === 'visit' && objective.mapId === world.map.id);

function note(world: World, fits: (objective: QuestObjective) => boolean) {
  for (const quest of world.content.quests) {
    const progress = world.player.quests[quest.id];
    if (!progress || progress.completed) continue;
    quest.objectives.forEach((objective, index) => {
      const count = progress.counts[index] ?? 0;
      if (fits(objective) && count < goalOf(objective)) progress.counts[index] = count + 1;
    });
  }
}

/** Tells when something for a quest has changed, whatever the reason was. */
export function watchQuests(world: World) {
  for (const quest of world.content.quests) {
    const progress = world.player.quests[quest.id];
    if (!progress || progress.completed) continue;
    const text = objectivesOf(world, quest)
      .map(({ now }) => now)
      .join();
    const before = world.questTexts[quest.id];
    world.questTexts[quest.id] = text;
    if (before === undefined || before === text) continue;
    const ready = questState(world, quest) === 'ready';
    world.events.push({ type: ready ? 'quest-ready' : 'quest-progress', questId: quest.id });
  }
}

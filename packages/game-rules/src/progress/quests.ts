import type { QuestDefinition, QuestObjective } from '@aetheria/shared';
import type { Player } from '../world/player';
import type { Zone } from '../world/world';
import { countOf, takeFrom } from './bag';
import { giveExperience } from './experience';
import { giveItem } from './items';
import { giveGear } from './strength';

/** What the player has done for a quest. Things to collect are counted in the bag instead. */
export interface QuestProgress {
  completed: boolean;
  /** One number for each objective. */
  counts: number[];
}
export type QuestState = 'locked' | 'available' | 'accepted' | 'ready' | 'completed';

/** Gear from a person is better than what lies on a field. */
const QUEST_GRADE = 'rare';

const goalOf = (objective: QuestObjective) => ('count' in objective ? objective.count : 1);

/** How far each objective is. */
export function objectivesOf(player: Player, quest: QuestDefinition) {
  const counts = player.quests[quest.id]?.counts ?? [];
  return quest.objectives.map((objective, index) => {
    const goal = goalOf(objective);
    const now =
      objective.type === 'collect' ? countOf(player.bag, objective.itemId) : (counts[index] ?? 0);
    return { text: objective.text, goal, now: Math.min(goal, now) };
  });
}

export function questState(player: Player, quest: QuestDefinition): QuestState {
  const { quests } = player;
  const progress = quests[quest.id];
  if (progress?.completed) return 'completed';
  if (progress) {
    return objectivesOf(player, quest).every(({ now, goal }) => now >= goal) ? 'ready' : 'accepted';
  }
  return quest.after === undefined || quests[quest.after]?.completed ? 'available' : 'locked';
}

const ORDER = ['ready', 'available', 'accepted'] as const;
/** What someone wants to talk about: first a finished quest, then a new one. */
export function questOf({ content }: Zone, player: Player, npcId: string) {
  for (const state of ORDER) {
    const quest = content.quests.find(
      (entry) => entry.npcId === npcId && questState(player, entry) === state,
    );
    if (quest) return { quest, state };
  }
  return null;
}

export function acceptQuest(zone: Zone, player: Player, questId: string): boolean {
  const quest = zone.content.quests.find(({ id }) => id === questId);
  if (!quest || questState(player, quest) !== 'available') return false;
  player.quests[questId] = { completed: false, counts: quest.objectives.map(() => 0) };
  zone.events.push({ type: 'quest-accepted', playerId: player.id, questId });
  noteVisit(zone, player);
  return true;
}

/** Hands over and pays once. A second time does nothing, because the quest is then completed. */
export function completeQuest(zone: Zone, player: Player, questId: string): boolean {
  const { content } = zone;
  const quest = content.quests.find(({ id }) => id === questId);
  const progress = player.quests[questId];
  if (!quest || !progress || questState(player, quest) !== 'ready') return false;
  for (const objective of quest.objectives) {
    if (objective.type === 'collect')
      player.bag = takeFrom(player.bag, objective.itemId, objective.count) ?? player.bag;
  }
  progress.completed = true;
  const { experience, coins, items, gearIds } = quest.rewards;
  player.coins += coins;
  for (const { itemId, count } of items) {
    const left = giveItem(zone, player, itemId, count);
    // A full bag loses nothing: the rest lies at the feet
    if (left > 0) {
      const position = { ...player.position };
      zone.drops.push({
        ...{ id: ++zone.lastDropId, ownerId: player.id, itemId, count: left, grade: null },
        ...{ position, ageMs: 0 },
      });
    }
  }
  for (const id of gearIds) giveGear(content, player, id, QUEST_GRADE);
  zone.events.push({ type: 'quest-completed', playerId: player.id, questId });
  giveExperience(zone, player, experience);
  return true;
}

export const noteDefeat = (zone: Zone, player: Player, monsterId: string) =>
  note(
    zone,
    player,
    (objective) => objective.type === 'defeat' && objective.monsterId === monsterId,
  );
export const noteVisit = (zone: Zone, player: Player) =>
  note(zone, player, (objective) => objective.type === 'visit' && objective.mapId === zone.map.id);

function note(zone: Zone, player: Player, fits: (objective: QuestObjective) => boolean) {
  for (const quest of zone.content.quests) {
    const progress = player.quests[quest.id];
    if (!progress || progress.completed) continue;
    quest.objectives.forEach((objective, index) => {
      const count = progress.counts[index] ?? 0;
      if (fits(objective) && count < goalOf(objective)) progress.counts[index] = count + 1;
    });
  }
}

/** Tells when something for a quest has changed, whatever the reason was. */
export function watchQuests(zone: Zone, player: Player) {
  for (const quest of zone.content.quests) {
    const progress = player.quests[quest.id];
    if (!progress || progress.completed) continue;
    const text = objectivesOf(player, quest)
      .map(({ now }) => now)
      .join();
    const before = player.questTexts[quest.id];
    player.questTexts[quest.id] = text;
    if (before === undefined || before === text) continue;
    const ready = questState(player, quest) === 'ready';
    zone.events.push({
      ...{ type: ready ? 'quest-ready' : 'quest-progress', playerId: player.id, questId: quest.id },
    });
  }
}

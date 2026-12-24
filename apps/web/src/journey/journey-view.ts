import { QUICK_ITEMS } from '@astraria/content';
import { itemCount, openStep, type ProgressContent } from '@astraria/game-rules';
import type { Appearance, CharacterSave } from '@astraria/shared';
import type { Journey, SaveState } from './journey';

export interface BagItem {
  slot: number;
  itemId: string;
  name: string;
  description: string;
  quantity: number;
}
export interface JournalStep {
  goal: string;
  state: 'done' | 'open';
  /** For example "2 / 5". null when there is only one thing to do. */
  count: string | null;
  lines: readonly string[];
}
export interface JournalQuest {
  id: string;
  name: string;
  done: boolean;
  /** Later steps stay a surprise. */
  steps: JournalStep[];
}

/** Everything the page shows about a character. Words and numbers only, no rules. */
export interface JourneyView {
  name: string;
  look: Appearance;
  level: number;
  xp: number;
  /** For the next level. null = the highest level. */
  xpNeeded: number | null;
  quest: { name: string; goal: string; count: string | null } | null;
  quickItems: { itemId: string; name: string; count: number }[];
  bagSlots: number;
  bag: BagItem[];
  journal: JournalQuest[];
  saveState: SaveState;
  place: 'device' | 'account';
}

const countText = (done: number, total: number) => (total > 1 ? `${done} / ${total}` : null);

/** The open goal, for the tracker and the list of characters. */
export function questOf(save: CharacterSave, content: ProgressContent): JourneyView['quest'] {
  const open = openStep(save, content);
  if (!open) return null;
  const { quest, step, done, total } = open;
  return { name: quest.name, goal: step.goal, count: countText(done, total) };
}

export function readJourney(journey: Journey, content: ProgressContent): JourneyView {
  const { save, saveState, place } = journey;
  const item = (id: string) => content.items.find((entry) => entry.id === id);
  const open = openStep(save, content);
  return {
    name: save.name,
    look: save.appearance,
    level: save.level,
    xp: save.xp,
    xpNeeded: content.levelXp[save.level - 1] ?? null,
    quest: questOf(save, content),
    quickItems: QUICK_ITEMS.map((itemId) => ({
      itemId,
      name: item(itemId)?.name ?? itemId,
      count: itemCount(save, itemId),
    })),
    bagSlots: content.bagSlots,
    bag: save.items.map(({ itemId, slot, quantity }) => ({
      ...{ itemId, slot, quantity },
      name: item(itemId)?.name ?? itemId,
      description: item(itemId)?.description ?? '',
    })),
    journal: content.quests.flatMap(({ id, name, steps }) => {
      const progress = save.quests.find(({ questId }) => questId === id);
      if (!progress) return [];
      const done = progress.status === 'done';
      const shown = done ? steps : steps.slice(0, progress.step + 1);
      return {
        ...{ id, name, done },
        steps: shown.map(({ goal, dialogue }, index): JournalStep => {
          const isOpen = !done && index === progress.step;
          const count = isOpen && open ? countText(open.done, open.total) : null;
          return { goal, state: isOpen ? 'open' : 'done', count, lines: dialogue };
        }),
      };
    }),
    saveState,
    place,
  };
}

export interface JourneyStore {
  getSnapshot(): JourneyView;
  subscribe(listener: () => void): () => void;
}

/** The same object until something changes, as React wants it. */
export function createJourneyStore(journey: Journey, content: ProgressContent): JourneyStore {
  let save: CharacterSave | null = null;
  let state: SaveState | null = null;
  let view = readJourney(journey, content);
  return {
    subscribe: journey.subscribe,
    getSnapshot() {
      if (journey.save !== save || journey.saveState !== state) {
        ({ save, saveState: state } = journey);
        view = readJourney(journey, content);
      }
      return view;
    },
  };
}

import { POTION_COOLDOWN_MS } from '@astraria/game-rules';
import { progressContent } from '@astraria/content';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import type { Journey, SaveState } from '../journey/journey';
import { createJourneyStore, type JourneyStore } from '../journey/journey-view';
import type { SettingsStore } from '../settings/settings-store';
import { Bag } from './Bag';
import { DialogueBox } from './DialogueBox';
import { Hud } from './Hud';
import { Journal } from './Journal';
import { PauseMenu } from './PauseMenu';

interface Props {
  game: GameHandle;
  settings: SettingsStore;
  /** null = practice. */
  journey: Journey | null;
  settingsOpen: boolean;
  onSettings(open: boolean): void;
  onLeave(): void;
}

const SAVE_TEXTS: Record<SaveState, string> = {
  saved: 'Everything is saved.',
  waiting: 'Saving…',
  offline: 'No connection. Your progress waits on this device.',
  lost: 'You were signed out, so nothing more is saved. Leave and sign in again.',
};
const NO_STORE = { getSnapshot: () => null, subscribe: () => () => undefined };

/** Everything around the world while someone plays. */
export function PlayPage({ game, settings, journey, settingsOpen, onSettings, onLeave }: Props) {
  const store = useMemo<JourneyStore | typeof NO_STORE>(
    () => (journey ? createJourneyStore(journey, progressContent) : NO_STORE),
    [journey],
  );
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const hud = useSyncExternalStore(game.hud.subscribe, game.hud.getSnapshot);
  const [paused, setPaused] = useState(false);
  const [panel, setPanel] = useState<'bag' | 'journal' | null>(null);
  const { dialogue } = hud;
  const canOpen = journey !== null && !dialogue && !paused && hud.status === 'alive';

  useEffect(() => game.setPaused(paused || panel !== null), [game, paused, panel]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.code === 'Escape') {
        if (dialogue) game.endDialogue();
        else if (settingsOpen) onSettings(false);
        else if (panel) setPanel(null);
        else setPaused(!paused);
        return;
      }
      if (!canOpen || event.ctrlKey || event.metaKey || event.altKey) return;
      const { keys } = settings.get();
      for (const name of ['bag', 'journal'] as const) {
        if (keys[name].includes(event.code)) setPanel(panel === name ? null : name);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, settings, dialogue, settingsOpen, onSettings, panel, paused, canOpen]);

  useEffect(() => {
    // A call or another tab must not cost the player their HP, and phones close hidden pages
    const onVisibilityChange = () => {
      if (!document.hidden) return;
      setPaused(true);
      journey?.leavePage();
    };
    const onPageHide = () => journey?.leavePage();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [journey]);

  const pause = useCallback(() => setPaused(true), []);
  return (
    <>
      <Hud
        game={game}
        hud={hud}
        journey={view}
        settings={settings}
        potionShare={hud.potionMs / POTION_COOLDOWN_MS}
        stopped={paused || panel !== null}
        warning={
          view && (view.saveState === 'offline' || view.saveState === 'lost')
            ? SAVE_TEXTS[view.saveState]
            : null
        }
        onPause={pause}
        onPanel={setPanel}
      />
      {dialogue && !paused && (
        <DialogueBox
          dialogue={dialogue}
          interactKeys={settings.get().keys.interact}
          onDone={() => game.endDialogue()}
        />
      )}
      {view && panel === 'bag' && !paused && (
        <Bag
          journey={view}
          onUse={(itemId) => {
            setPanel(null);
            game.useItem(itemId);
          }}
          onClose={() => setPanel(null)}
        />
      )}
      {view && panel === 'journal' && !paused && (
        <Journal journey={view} onClose={() => setPanel(null)} />
      )}
      {paused && !settingsOpen && (
        <PauseMenu
          game={game}
          settings={settings}
          saving={view && SAVE_TEXTS[view.saveState]}
          onResume={() => setPaused(false)}
          onSettings={() => onSettings(true)}
          onLeave={onLeave}
        />
      )}
    </>
  );
}

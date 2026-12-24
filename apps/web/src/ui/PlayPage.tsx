import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import type { SettingsStore } from '../settings/settings-store';
import { DialogueBox } from './DialogueBox';
import { Hud } from './Hud';
import { PauseMenu } from './PauseMenu';

interface Props {
  game: GameHandle;
  settings: SettingsStore;
  settingsOpen: boolean;
  onSettings(open: boolean): void;
  onLeave(): void;
}

/** Everything around the world while someone plays. */
export function PlayPage({ game, settings, settingsOpen, onSettings, onLeave }: Props) {
  const hud = useSyncExternalStore(game.hud.subscribe, game.hud.getSnapshot);
  const [paused, setPaused] = useState(false);
  const { dialogue } = hud;

  useEffect(() => game.setPaused(paused), [game, paused]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.code !== 'Escape') return;
      if (settingsOpen) onSettings(false);
      else if (dialogue && !paused) game.endDialogue();
      else setPaused(!paused);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, dialogue, settingsOpen, onSettings, paused]);

  useEffect(() => {
    // A call or another tab must not cost the player their HP
    const onVisibilityChange = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const pause = useCallback(() => setPaused(true), []);
  const endDialogue = useCallback(() => game.endDialogue(), [game]);
  return (
    <>
      <Hud game={game} hud={hud} settings={settings} stopped={paused} onPause={pause} />
      {dialogue && !paused && (
        <DialogueBox
          dialogue={dialogue}
          interactKeys={settings.get().keys.interact}
          onDone={endDialogue}
        />
      )}
      {paused && !settingsOpen && (
        <PauseMenu
          game={game}
          settings={settings}
          onResume={() => setPaused(false)}
          onSettings={() => onSettings(true)}
          onLeave={onLeave}
        />
      )}
    </>
  );
}

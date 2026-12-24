import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import type { SettingsStore } from '../settings/settings-store';
import { DialogueBox } from './DialogueBox';
import { GearPanel } from './GearPanel';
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
  const [dressing, setDressing] = useState(false);
  const { dialogue, status, worn } = hud;
  const canDress = !dialogue && status === 'alive' && !paused;

  useEffect(() => game.setPaused(paused), [game, paused]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (settings.get().keys.gear.includes(event.code) && (dressing || canDress)) {
        setDressing(!dressing);
        return;
      }
      if (event.code !== 'Escape') return;
      if (dressing) setDressing(false);
      else if (settingsOpen) onSettings(false);
      else if (dialogue && !paused) game.endDialogue();
      else setPaused(!paused);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, settings, dialogue, settingsOpen, onSettings, paused, dressing, canDress]);

  useEffect(() => {
    // A call or another tab must not cost the player their HP
    const onVisibilityChange = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const pause = useCallback(() => setPaused(true), []);
  const openGear = useCallback(() => setDressing(true), []);
  const closeGear = useCallback(() => setDressing(false), []);
  const endDialogue = useCallback(() => game.endDialogue(), [game]);
  return (
    <>
      {!dressing && (
        <Hud
          game={game}
          hud={hud}
          settings={settings}
          stopped={paused}
          onPause={pause}
          onGear={openGear}
        />
      )}
      {dressing && !paused && <GearPanel game={game} worn={worn} onClose={closeGear} />}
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

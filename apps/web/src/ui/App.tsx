import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { DebugPanel } from './DebugPanel';
import { Hud } from './Hud';
import { PauseMenu } from './PauseMenu';
import { createSettingsStore } from '../settings/settings-store';
import { RotateNotice } from './RotateNotice';
import { SettingsMenu } from './SettingsMenu';
import { TitleScreen } from './TitleScreen';
import { useGame } from './use-game';
import { useHash } from './use-hash';
import { useMediaQuery } from './use-media-query';

const settings = createSettingsStore();

export function App() {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const portrait = useMediaQuery('(orientation: portrait)');
  const debug = useHash() === '#debug';
  const { containerRef, loadState, game, fail } = useGame(settings);
  useSyncExternalStore(settings.subscribe, settings.get);
  const classId = game?.classId() ?? settings.get().classId;
  const [starting, setStarting] = useState(false);

  const chooseClass = (id: string) => {
    game?.chooseClass(id);
    settings.change({ classId: id });
  };
  const play = () => {
    if (!game) return;
    setStarting(true);
    game
      .play()
      .then(() => {
        setPaused(false);
        setPlaying(true);
      }, fail)
      .finally(() => setStarting(false));
  };
  const leave = () => {
    game?.showTitle();
    setPaused(false);
    setPlaying(false);
  };
  const pause = useCallback(() => setPaused(true), []);
  const resume = useCallback(() => setPaused(false), []);
  const openSettings = () => setSettingsOpen(true);
  const playSound = (id: string) => game?.playSound(id);

  useEffect(() => game?.setPaused(paused), [game, paused]);
  useEffect(() => game?.setHidden(portrait), [game, portrait]);
  useEffect(() => game?.setDebug(debug), [game, debug]);

  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.repeat) return;
      if (settingsOpen) setSettingsOpen(false);
      else setPaused((value) => !value);
    };
    // A call or another tab must not cost the player their HP
    const onVisibilityChange = () => {
      if (document.hidden) setPaused(true);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [playing, settingsOpen]);

  return (
    <>
      <div
        className="app"
        inert={portrait}
        onClick={(event) => {
          if ((event.target as Element).closest('button:not(.act)')) playSound('click');
        }}
      >
        <div ref={containerRef} className="game" data-state={loadState} aria-hidden="true" />
        {playing && game ? (
          <>
            <Hud game={game} settings={settings} paused={paused} onPause={pause} />
            {paused && !settingsOpen && (
              <PauseMenu
                game={game}
                settings={settings}
                onResume={resume}
                onSettings={openSettings}
                onLeave={leave}
              />
            )}
          </>
        ) : (
          !settingsOpen && (
            <TitleScreen
              loadState={loadState}
              game={game}
              classId={classId}
              starting={starting}
              onChoose={chooseClass}
              onPlay={play}
              onSettings={openSettings}
            />
          )
        )}
        {settingsOpen && (
          <SettingsMenu
            settings={settings}
            playSound={playSound}
            onClose={() => setSettingsOpen(false)}
          />
        )}
        {debug && game && <DebugPanel game={game} />}
      </div>
      {portrait && <RotateNotice />}
    </>
  );
}

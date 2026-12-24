import { Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import type { Journey } from '../journey/journey';
import { createSettingsStore } from '../settings/settings-store';
import { DebugPanel } from './DebugPanel';
import { CharacterPages, PlayPage } from './pages';
import { RotateNotice } from './RotateNotice';
import { SettingsMenu } from './SettingsMenu';
import { TitleScreen } from './TitleScreen';
import { useGame } from './use-game';
import { useHash } from './use-hash';
import { useMediaQuery } from './use-media-query';

const settings = createSettingsStore();
const NOTHING_TO_SAVE = Promise.resolve();

export function App() {
  const [page, setPage] = useState<'title' | 'characters' | 'playing'>('title');
  /** The character that is played. null = practice. */
  const [journey, setJourney] = useState<Journey | null>(null);
  const [saved, setSaved] = useState<Promise<void>>(NOTHING_TO_SAVE);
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
  const play = (next: Journey | null) => {
    if (!game) return;
    setStarting(true);
    game
      .play(next)
      .then(() => {
        setJourney(next);
        setPage('playing');
      })
      .catch((error: unknown) => {
        fail(error);
        setPage('title'); // it shows what went wrong
      })
      .finally(() => setStarting(false));
  };
  const leave = () => {
    game?.showTitle();
    if (journey) setSaved(journey.close());
    else game?.chooseClass(classId);
    setPage(journey ? 'characters' : 'title');
    setJourney(null);
  };
  const playSound = (id: string) => game?.playSound(id);

  useEffect(() => game?.setHidden(portrait), [game, portrait]);
  useEffect(() => game?.setDebug(debug), [game, debug]);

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
        {page === 'title' && !settingsOpen && (
          <TitleScreen
            loadState={loadState}
            game={game}
            classId={classId}
            starting={starting}
            onChoose={chooseClass}
            onPlay={() => setPage('characters')}
            onPractice={() => play(null)}
            onSettings={() => setSettingsOpen(true)}
          />
        )}
        <Suspense>
          {game && page === 'characters' && (
            <CharacterPages
              game={game}
              starting={starting}
              saved={saved}
              onPlay={play}
              onBack={() => setPage('title')}
            />
          )}
          {game && page === 'playing' && (
            <PlayPage
              game={game}
              settings={settings}
              journey={journey}
              settingsOpen={settingsOpen}
              onSettings={setSettingsOpen}
              onLeave={leave}
            />
          )}
        </Suspense>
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

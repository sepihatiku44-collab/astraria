import { useEffect, useState } from 'react';
import { createSettingsStore } from '../settings/settings-store';
import { DebugPanel } from './DebugPanel';
import { PlayPage } from './PlayPage';
import { SettingsMenu } from './SettingsMenu';
import { TitleScreen } from './TitleScreen';
import { useGame } from './use-game';
import { useHash } from './use-hash';

const settings = createSettingsStore();

export function App() {
  const [page, setPage] = useState<'title' | 'playing'>('title');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const debug = useHash() === '#debug';
  const { containerRef, loadState, game } = useGame(settings);
  const playSound = (id: string) => game?.playSound(id);

  useEffect(() => game?.setDebug(debug), [game, debug]);

  return (
    <div
      className="app"
      onClick={(event) => {
        if ((event.target as Element).closest('button:not(.act)')) playSound('click');
      }}
    >
      <div ref={containerRef} className="game" data-state={loadState} aria-hidden="true" />
      {page === 'title' && !settingsOpen && (
        <TitleScreen
          loadState={loadState}
          onPlay={() => {
            game?.play();
            setPage('playing');
          }}
          onSettings={() => setSettingsOpen(true)}
        />
      )}
      {game && page === 'playing' && (
        <PlayPage
          game={game}
          settings={settings}
          settingsOpen={settingsOpen}
          onSettings={setSettingsOpen}
          onLeave={() => {
            game.showTitle();
            setPage('title');
          }}
        />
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
  );
}

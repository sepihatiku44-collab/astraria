import { useEffect, useState } from 'react';
import { createSettingsStore } from '../settings/settings-store';
import { DebugPanel } from './DebugPanel';
import { PlayPage } from './PlayPage';
import { Practice } from './Practice';
import { SettingsMenu } from './SettingsMenu';
import { TitleScreen } from './TitleScreen';
import { OnlinePages } from './online/OnlinePages';
import { readCloudConfig } from '../network/cloud-config';
import { useGame } from './use-game';
import { useHash } from './use-hash';

const settings = createSettingsStore();
/** Empty = this copy of the page has no server, and is for one player. "/" = the server of this page. */
const { VITE_SERVER_URL } = import.meta.env;
const serverUrl = VITE_SERVER_URL === '/' ? window.location.origin : VITE_SERVER_URL;
const connect = async () => {
  const { connectOnline } = await import('../network/online');
  return connectOnline(serverUrl ?? '', readCloudConfig(import.meta.env));
};

export function App() {
  const [page, setPage] = useState<'title' | 'practice' | 'playing' | 'online'>('title');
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
          onOnline={serverUrl ? () => setPage('online') : null}
          onPlay={() => setPage('practice')}
          onSettings={() => setSettingsOpen(true)}
        />
      )}
      {game && page === 'practice' && (
        <Practice
          game={game}
          onPlay={(classId) => {
            game.practice(classId);
            setPage('playing');
          }}
          onBack={() => {
            game.showTitle();
            setPage('title');
          }}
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
      {game && page === 'online' && (
        <OnlinePages
          {...{ game, connect, settings, settingsOpen }}
          onSettings={setSettingsOpen}
          onBack={() => setPage('title')}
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

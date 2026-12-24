import { useState } from 'react';
import type { SceneMode } from '../game/create-game';
import { RotateNotice } from './RotateNotice';
import { TestOverlay } from './TestOverlay';
import { TitleScreen } from './TitleScreen';
import { useGame } from './use-game';
import { useMediaQuery } from './use-media-query';

export function App() {
  const [mode, setMode] = useState<SceneMode>('title');
  const portrait = useMediaQuery('(orientation: portrait)');
  const { containerRef, loadState, game } = useGame(mode, portrait);

  return (
    <>
      <div className="app" inert={portrait}>
        <div ref={containerRef} className="game" data-state={loadState} aria-hidden="true" />
        {mode === 'title' ? (
          <TitleScreen loadState={loadState} onStart={() => setMode('explore')} />
        ) : (
          <TestOverlay game={game} onExit={() => setMode('title')} />
        )}
      </div>
      {portrait && <RotateNotice />}
    </>
  );
}

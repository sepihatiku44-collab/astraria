import { useCallback, useEffect, useState } from 'react';
import { DebugPanel } from './DebugPanel';
import { Hud } from './Hud';
import { PauseMenu } from './PauseMenu';
import { RotateNotice } from './RotateNotice';
import { TitleScreen } from './TitleScreen';
import { useGame } from './use-game';
import { useHash } from './use-hash';
import { useMediaQuery } from './use-media-query';

export function App() {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const portrait = useMediaQuery('(orientation: portrait)');
  const debug = useHash() === '#debug';
  const { containerRef, loadState, game } = useGame();

  const play = () => {
    game?.play();
    setPaused(false);
    setPlaying(true);
  };
  const leave = () => {
    game?.showTitle();
    setPaused(false);
    setPlaying(false);
  };
  const pause = useCallback(() => setPaused(true), []);
  const resume = useCallback(() => setPaused(false), []);

  useEffect(() => game?.setPaused(paused), [game, paused]);
  useEffect(() => game?.setHidden(portrait), [game, portrait]);
  useEffect(() => game?.setDebug(debug), [game, debug]);

  useEffect(() => {
    if (!playing) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape' && !event.repeat) setPaused((value) => !value);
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
  }, [playing]);

  return (
    <>
      <div className="app" inert={portrait}>
        <div ref={containerRef} className="game" data-state={loadState} aria-hidden="true" />
        {playing && game ? (
          <>
            <Hud game={game} paused={paused} onPause={pause} />
            {paused && <PauseMenu onResume={resume} onLeave={leave} />}
          </>
        ) : (
          <TitleScreen loadState={loadState} onPlay={play} />
        )}
        {debug && game && <DebugPanel game={game} />}
      </div>
      {portrait && <RotateNotice />}
    </>
  );
}

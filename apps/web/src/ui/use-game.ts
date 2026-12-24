import { useEffect, useRef, useState, type RefObject } from 'react';
import type { GameHandle, SceneMode } from '../game/create-game';

export type LoadState = 'loading' | 'ready' | 'error';

interface GameState {
  containerRef: RefObject<HTMLDivElement | null>;
  loadState: LoadState;
  game: GameHandle | null;
}

/** Creates the game once and keeps it in step with the React state. */
export function useGame(mode: SceneMode, paused: boolean): GameState {
  const containerRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<GameHandle | null>(null);
  const [loadState, setLoadState] = useState<LoadState>('loading');

  useEffect(() => {
    let cancelled = false;
    let handle: GameHandle | undefined;
    const fail = () => {
      if (!cancelled) setLoadState('error');
    };
    // Phaser is large, so it loads after the title is already on screen
    import('../game/create-game')
      .then(({ createGame }) => {
        if (cancelled || !containerRef.current) return;
        handle = createGame(containerRef.current, {
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => {
            if (!cancelled) setLoadState('ready');
          },
          onError: fail,
        });
        setGame(handle);
      })
      .catch((error: unknown) => {
        console.error(error);
        fail();
      });
    return () => {
      cancelled = true;
      handle?.destroy();
    };
  }, []);

  const ready = loadState === 'ready';
  useEffect(() => {
    if (ready) game?.setMode(mode);
  }, [game, mode, ready]);
  useEffect(() => {
    if (ready) game?.setPaused(paused);
  }, [game, paused, ready]);

  return { containerRef, loadState, game };
}

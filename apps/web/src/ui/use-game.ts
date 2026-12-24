import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { GameHandle } from '../game/create-game';
import type { SettingsStore } from '../settings/settings-store';
import { loadCharacterPages, loadPlayPage } from './pages';

export type LoadState = 'loading' | 'ready' | 'error';

interface GameState {
  containerRef: RefObject<HTMLDivElement | null>;
  loadState: LoadState;
  /** Set once everything is loaded. */
  game: GameHandle | null;
  /** Something that the game needs could not be loaded later on. */
  fail(error: unknown): void;
}

/** Creates the game once and removes it again with the page. */
export function useGame(settings: SettingsStore): GameState {
  const containerRef = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<GameHandle | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let handle: GameHandle | undefined;
    const fail = () => {
      if (!cancelled) setFailed(true);
    };
    // Phaser is large, so it loads after the title is already on screen. The other pages come with
    // it, so nobody waits for them later.
    Promise.all([import('../game/create-game'), loadPlayPage(), loadCharacterPages()])
      .then(([{ createGame }]) => {
        if (cancelled || !containerRef.current) return;
        handle = createGame(containerRef.current, {
          settings,
          onReady: () => {
            if (!cancelled && handle) setGame(handle);
          },
          onError: fail,
        });
      })
      .catch((error: unknown) => {
        console.error(error);
        fail();
      });
    return () => {
      cancelled = true;
      setGame(null);
      handle?.destroy();
    };
  }, [settings]);

  const fail = useCallback((error: unknown) => {
    console.error(error);
    setFailed(true);
  }, []);

  return { fail, containerRef, loadState: failed ? 'error' : game ? 'ready' : 'loading', game };
}

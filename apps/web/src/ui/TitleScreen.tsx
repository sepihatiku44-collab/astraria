import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import type { LoadState } from './use-game';

interface Props {
  loadState: LoadState;
  onPlay(): void;
}

export function TitleScreen({ loadState, onPlay }: Props) {
  return (
    <main className="title">
      <h1>
        Astraria <span>Realms Online</span>
      </h1>
      {loadState === 'error' ? (
        <div role="alert" className="panel">
          <p>The game could not load. Check your connection, then try again.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      ) : (
        <div className="start">
          <div className="row">
            <button type="button" onClick={onPlay} disabled={loadState === 'loading'}>
              {loadState === 'loading' ? 'Loading…' : 'Play'}
            </button>
            {canUseFullscreen() && (
              <button type="button" className="quiet" onClick={() => void toggleFullscreen()}>
                Full screen
              </button>
            )}
          </div>
          <p className="note">
            Test build for one player. Only the Vanguard can be played, and nothing is saved.
          </p>
        </div>
      )}
    </main>
  );
}

import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import type { LoadState } from './use-game';

interface Props {
  loadState: LoadState;
  onPlay(): void;
  onSettings(): void;
}

export function TitleScreen({ loadState, onPlay, onSettings }: Props) {
  return (
    <main className="title">
      <h1>
        Aetheria <span>Online</span>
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
          <button type="button" onClick={onPlay} disabled={loadState === 'loading'}>
            {loadState === 'loading' ? 'Loading…' : 'Play'}
          </button>
          <button type="button" className="quiet" onClick={onSettings}>
            Settings
          </button>
          {canUseFullscreen() && (
            <button type="button" className="quiet" onClick={() => void toggleFullscreen()}>
              Full screen
            </button>
          )}
        </div>
      )}
      <p className="fine-print">Early prototype for one player. Nothing is saved yet.</p>
    </main>
  );
}

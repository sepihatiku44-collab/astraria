import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import type { LoadState } from './use-game';

interface Props {
  loadState: LoadState;
  /** null = there is no server. */
  onOnline: (() => void) | null;
  onPlay(): void;
  onSettings(): void;
}

export function TitleScreen({ loadState, onOnline, onPlay, onSettings }: Props) {
  const loading = loadState === 'loading';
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
          {onOnline && (
            <button type="button" onClick={onOnline} disabled={loading}>
              {loading ? 'Loading…' : 'Play online'}
            </button>
          )}
          <button
            type="button"
            className={onOnline ? 'quiet' : undefined}
            onClick={onPlay}
            disabled={loading}
          >
            {onOnline ? 'Practice alone' : loading ? 'Loading…' : 'Play'}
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
      <p className="fine-print">
        {onOnline
          ? 'Early prototype. Only heroes who play online are saved.'
          : 'Early prototype for one player. Nothing is saved yet.'}
      </p>
    </main>
  );
}

import type { GameHandle } from '../game/create-game';
import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import { PixelPicture } from './PixelPicture';
import type { LoadState } from './use-game';

interface Props {
  loadState: LoadState;
  game: GameHandle | null;
  classId: string;
  /** The effects of the chosen class are still on their way. */
  starting: boolean;
  onChoose(classId: string): void;
  /** With a character that is kept. */
  onPlay(): void;
  /** The chosen class with all skills, and nothing is kept. */
  onPractice(): void;
  onSettings(): void;
}

export function TitleScreen({
  loadState,
  game,
  classId,
  starting,
  onChoose,
  onPlay,
  onPractice,
  onSettings,
}: Props) {
  const loading = loadState === 'loading' || starting;
  const chosen = game?.classes.find(({ id }) => id === classId);
  return (
    <main className="title">
      <h1>
        Astraria <span>Realms Online</span>
      </h1>
      <p className="fine-print">
        <span>Test build for one player.</span>
        <span>Practice is not saved.</span>
      </p>
      {canUseFullscreen() && (
        <button type="button" className="quiet corner" onClick={() => void toggleFullscreen()}>
          Full screen
        </button>
      )}
      {loadState === 'error' ? (
        <div role="alert" className="panel">
          <p>The game could not load. Check your connection, then try again.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      ) : (
        <div className="start">
          {game && (
            <div className="heroes" role="radiogroup" aria-label="Choose your hero">
              {game.classes.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={id === classId}
                  aria-label={name}
                  onClick={() => onChoose(id)}
                >
                  <PixelPicture id={`portrait-${id}`} scale={1.5} />
                </button>
              ))}
            </div>
          )}
          <p className="note hero-note" aria-live="polite">
            {chosen ? (
              <>
                <strong>{chosen.name}</strong> {chosen.summary}
              </>
            ) : (
              'The heroes are on their way.'
            )}
          </p>
          <div className="row">
            <button type="button" onClick={onPlay} disabled={loading}>
              {loading ? 'Loading…' : 'Play'}
            </button>
            <button type="button" className="quiet" onClick={onPractice} disabled={loading}>
              Practice
            </button>
            <button type="button" className="quiet" onClick={onSettings}>
              Settings
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

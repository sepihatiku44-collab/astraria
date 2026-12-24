import type { LoadState } from './use-game';

interface Props {
  loadState: LoadState;
  onStart(): void;
}

export function TitleScreen({ loadState, onStart }: Props) {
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
        <button type="button" onClick={onStart} disabled={loadState === 'loading'}>
          {loadState === 'loading' ? 'Loading…' : 'Open test scene'}
        </button>
      )}
      <p className="note">Phase 0: foundation build. No character or combat yet.</p>
    </main>
  );
}

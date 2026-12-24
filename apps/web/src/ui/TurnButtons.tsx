import type { GameHandle } from '../game/create-game';

/** Turns the hero who stands in front of the camera. */
export function TurnButtons({ game }: { game: GameHandle }) {
  return (
    <div className="row">
      <button
        type="button"
        className="square"
        aria-label="Turn left"
        onClick={() => game.turnMirror(1)}
      >
        <Arrow />
      </button>
      <button
        type="button"
        className="square"
        aria-label="Turn right"
        onClick={() => game.turnMirror(-1)}
      >
        <Arrow right />
      </button>
    </div>
  );
}

function Arrow({ right = false }: { right?: boolean }) {
  return (
    <svg viewBox="0 0 10 10" width="20" height="20" aria-hidden="true">
      <path fill="currentColor" d={right ? 'M3 1h2l4 4-4 4H3l3-4z' : 'M7 1H5L1 5l4 4h2L4 5z'} />
    </svg>
  );
}

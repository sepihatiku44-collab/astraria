import { useEffect, useState } from 'react';
import type { GameHandle } from '../game/create-game';

const INTERVAL_MS = 250; // slow on purpose: React must not redraw every frame

/** For testing: add #debug to the address. Also shows the hit areas in the game. */
export function DebugPanel({ game }: { game: GameHandle }) {
  const [status, setStatus] = useState(() => game.readStatus());
  useEffect(() => {
    const timer = setInterval(() => setStatus(game.readStatus()), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [game]);

  return (
    <pre
      className="debug"
      data-testid="debug"
      data-x={status.x}
      data-y={status.y}
      data-state={status.state}
      data-sound={status.sound}
      data-effects={status.effects}
    >
      {`${Math.round(status.fps)} FPS, slowest frame ${Math.round(status.slowestFrameMs)} ms
x ${status.x}, y ${status.y}, ${status.state}, ${status.enemies} enemies
view ${status.width}×${status.height}, sound ${status.sound}
effects ${status.effects}`}
    </pre>
  );
}

import { useEffect, useState } from 'react';
import type { GameHandle } from '../game/create-game';

const INTERVAL_MS = 100; // slow on purpose: React must not redraw every frame

/** For testing: add #debug to the address. Also shows the solids of the map. */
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
      data-map={status.map}
      data-x={status.x}
      data-y={status.y}
      data-facing={status.facing}
      data-nearest={status.nearest}
      data-drop={status.drop}
      data-monsters={status.monsters}
      data-state={status.state}
      data-sound={status.sound}
      data-effects={status.effects}
      data-auras={status.auras}
      data-layers={status.layers}
      data-helpers={status.helpers}
      data-others={status.others}
    >
      {`${Math.round(status.fps)} FPS, slowest frame ${Math.round(status.slowestFrameMs)} ms
x ${status.x}, y ${status.y}, ${status.facing}, ${status.state}, ${status.monsters} monsters
view ${status.width}×${status.height}, sound ${status.sound}
effects ${status.effects}`}
    </pre>
  );
}

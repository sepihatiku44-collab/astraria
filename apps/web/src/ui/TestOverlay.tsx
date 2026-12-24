import { useEffect, useState } from 'react';
import type { GameHandle } from '../game/create-game';
import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import { useMediaQuery } from './use-media-query';

const STATUS_INTERVAL_MS = 500; // slow on purpose: React must not redraw every frame

interface Props {
  game: GameHandle | null;
  onExit(): void;
}

export function TestOverlay({ game, onExit }: Props) {
  const touch = useMediaQuery('(pointer: coarse)');
  const [status, setStatus] = useState(() => game?.getStatus());

  useEffect(() => {
    const timer = setInterval(() => setStatus(game?.getStatus()), STATUS_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [game]);

  return (
    <div className="overlay">
      <div className="bar">
        <button type="button" className="small" onClick={onExit}>
          Back
        </button>
        {canUseFullscreen() && (
          <button type="button" className="small" onClick={() => void toggleFullscreen()}>
            Full screen
          </button>
        )}
        {status && (
          <output className="status">
            Camera {Math.round(status.cameraX)} | View {status.width}×{status.height} |{' '}
            {Math.round(status.fps)} FPS
          </output>
        )}
      </div>
      <p className="hint">
        {touch
          ? 'Hold the left or right side of the screen to move the camera'
          : 'Move the camera with A and D, or the arrow keys'}
      </p>
    </div>
  );
}

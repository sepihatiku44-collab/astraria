import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import { useMediaQuery } from './use-media-query';

interface Props {
  onResume(): void;
  onLeave(): void;
}

const KEYS = [
  ['A D or ← →', 'Move'],
  ['Space', 'Jump, hold it to jump higher'],
  ['S + Space', 'Drop through a platform'],
  ['J', 'Attack, three times for a combo'],
  ['1', 'Cleave, hits all around you'],
  ['Esc', 'Pause'],
] as const;

const TOUCH = [
  ['Left side', 'Drag to move'],
  ['Arrow', 'Jump, hold it to jump higher'],
  ['Drag down + arrow', 'Drop through a platform'],
  ['Sword', 'Attack, three times for a combo'],
  ['Spin', 'Cleave, hits all around you'],
] as const;

export function PauseMenu({ onResume, onLeave }: Props) {
  const touch = useMediaQuery('(pointer: coarse)');
  return (
    <div className="pause" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div className="menu">
        <h2 id="pause-title">Paused</h2>
        <button type="button" autoFocus onClick={onResume}>
          Resume
        </button>
        {canUseFullscreen() && (
          <button type="button" className="quiet" onClick={() => void toggleFullscreen()}>
            Full screen
          </button>
        )}
        <button type="button" className="quiet" onClick={onLeave}>
          Leave to title
        </button>
      </div>
      <dl className="keys">
        {(touch ? TOUCH : KEYS).map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

import type { GameHandle } from '../game/create-game';
import { keyName } from '../settings/key-names';
import type { Settings } from '../settings/settings';
import type { SettingsStore } from '../settings/settings-store';
import { canUseFullscreen, toggleFullscreen } from './fullscreen';
import { useMediaQuery } from './use-media-query';

interface Props {
  game: GameHandle;
  settings: SettingsStore;
  onResume(): void;
  onSettings(): void;
  onLeave(): void;
}

type Lines = readonly (readonly [string, string])[];

const keyLines = (
  { left, right, down, jump, attack, ...skills }: Settings['keys'],
  [skill = '', ultimate = '']: readonly string[],
): Lines => [
  [`${keyName(left[0])} ${keyName(right[0])} or ${keyName(left[1])} ${keyName(right[1])}`, 'Move'],
  [keyName(jump[0]), 'Jump, and once more in the air'],
  [`${keyName(down[0])} + ${keyName(jump[0])}`, 'Drop through a platform'],
  [keyName(attack[0]), 'Attack, three times for a combo'],
  [keyName(skills['skill-1'][0]), skill],
  [keyName(skills['skill-2'][0]), `${ultimate}, the ultimate`],
  ['Esc', 'Pause'],
];

const touchLines = ([skill = '', ultimate = '']: readonly string[]): Lines => [
  ['Left side', 'Drag to move'],
  ['Arrow', 'Jump, and once more in the air'],
  ['Drag down + arrow', 'Drop through a platform'],
  ['Big button', 'Attack, three times for a combo'],
  ['Upper left', skill],
  ['Upper right', `${ultimate}, the ultimate`],
];

export function PauseMenu({ game, settings, onResume, onSettings, onLeave }: Props) {
  const touch = useMediaQuery('(pointer: coarse)');
  const skills = game.hud.getSnapshot().skills.map(({ name }) => name);
  return (
    <div className="pause" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div className="menu">
        <h2 id="pause-title">Paused</h2>
        <button type="button" autoFocus onClick={onResume}>
          Resume
        </button>
        <button type="button" className="quiet" onClick={onSettings}>
          Settings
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
        {(touch ? touchLines(skills) : keyLines(settings.get().keys, skills)).map(
          ([name, text]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ),
        )}
      </dl>
    </div>
  );
}

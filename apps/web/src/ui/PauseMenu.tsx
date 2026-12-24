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

const keyLines = (keys: Settings['keys'], skill: string): Lines => {
  const walk = (slot: 0 | 1) =>
    (['up', 'left', 'down', 'right'] as const).map((way) => keyName(keys[way][slot])).join(' ');
  return [
    [walk(0), 'Walk'],
    [walk(1), 'Walk'],
    [keyName(keys.attack[0]), 'Attack. Hold it to go on'],
    [keyName(keys['skill-1'][0]), skill],
    [keyName(keys.interact[0]), 'Talk'],
    [keyName(keys.gear[0]), 'Gear'],
    ['Esc', 'Pause'],
  ];
};

const touchLines = (skill: string): Lines => [
  ['Left side', 'Drag to walk'],
  ['Big button', 'Attack. Hold it to go on'],
  ['Small button', skill],
  ['Yellow button', 'Talk'],
  ['Shirt', 'Gear'],
];

export function PauseMenu({ game, settings, onResume, onSettings, onLeave }: Props) {
  const touch = useMediaQuery('(pointer: coarse)');
  const skill = game.hud.getSnapshot().skills[0]?.name ?? '';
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
        {(touch ? touchLines(skill) : keyLines(settings.get().keys, skill)).map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

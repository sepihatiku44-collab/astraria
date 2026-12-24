import type { GameHandle } from '../game/create-game';
import { keyName } from '../settings/key-names';
import { SKILL_ACTIONS, type Settings } from '../settings/settings';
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

const keyLines = (keys: Settings['keys'], skills: readonly string[]): Lines => {
  const walk = (slot: 0 | 1) =>
    (['up', 'left', 'down', 'right'] as const).map((way) => keyName(keys[way][slot])).join(' ');
  return [
    [walk(0), 'Walk'],
    [walk(1), 'Walk'],
    [keyName(keys.attack[0]), 'Attack. Hold it to go on'],
    [keyName(keys.dash[0]), 'Dash out of danger'],
    ...skills.map((skill, i) => [keyName(keys[SKILL_ACTIONS[i] ?? 'skill-1'][0]), skill] as const),
    [keyName(keys.item[0]), 'Drink Clover Tea'],
    [keyName(keys.interact[0]), 'Talk'],
    [`${keyName(keys.gear[0])} ${keyName(keys.bag[0])}`, 'Gear, bag'],
    ['Esc', 'Pause'],
  ];
};

const touchLines = (skills: readonly string[]): Lines => [
  ['Left side', 'Drag to walk'],
  ['Big button', 'Attack. Hold it to go on'],
  ['Green gust', 'Dash out of danger'],
  ['Round buttons', skills.join(', ')],
  ['Yellow button', 'Talk'],
  ['Small cup', 'Drink Clover Tea'],
  ['Shirt, bag', 'Gear, bag'],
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

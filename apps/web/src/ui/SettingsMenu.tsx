import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { canUseKey, keyName } from '../settings/key-names';
import {
  ACTIONS,
  BUTTON_SIZE,
  changeKey,
  DEFAULT_KEYS,
  EFFECT_OPACITY,
  type Action,
  type EffectsQuality,
  type Settings,
  type VolumeName,
} from '../settings/settings';
import type { SettingsStore } from '../settings/settings-store';
import { useMediaQuery } from './use-media-query';

interface Props {
  settings: SettingsStore;
  /** Lets the player hear a new volume. */
  playSound(id: string): void;
  onClose(): void;
}

const TABS = ['Sound', 'Picture', 'Controls'] as const;
const VOLUMES: [VolumeName, string][] = [
  ['master', 'All sounds'],
  ['music', 'Music'],
  ['ambience', 'Surroundings'],
  ['sfx', 'Effects'],
];
const QUALITIES: [EffectsQuality, string][] = [
  ['auto', 'Auto'],
  ['low', 'Low'],
  ['medium', 'Medium'],
  ['high', 'High'],
];
const ACTION_NAMES: Record<Action, string> = {
  up: 'Up',
  left: 'Left',
  down: 'Down',
  right: 'Right',
  attack: 'Attack',
  dash: 'Dash',
  'skill-1': 'Skill 1',
  'skill-2': 'Skill 2',
  'skill-3': 'Skill 3',
  'skill-4': 'Skill 4',
  'skill-5': 'Skill 5',
  item: 'Clover Tea',
  interact: 'Talk',
  gear: 'Gear',
  bag: 'Bag',
};

export function SettingsMenu({ settings, playSound, onClose }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Sound');
  const current = useSyncExternalStore(settings.subscribe, settings.get);
  return (
    <div className="settings" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <header>
        <h2 id="settings-title">Settings</h2>
        <div role="tablist" aria-label="Settings">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              className="quiet"
              aria-selected={name === tab}
              onClick={() => setTab(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <button type="button" autoFocus onClick={onClose}>
          Done
        </button>
      </header>
      <div className="options" role="tabpanel" aria-label={tab}>
        {tab === 'Sound' && (
          <SoundTab current={current} settings={settings} playSound={playSound} />
        )}
        {tab === 'Picture' && <PictureTab current={current} settings={settings} />}
        {tab === 'Controls' && <ControlsTab current={current} settings={settings} />}
      </div>
    </div>
  );
}

interface TabProps {
  current: Settings;
  settings: SettingsStore;
}

function SoundTab({ current, settings, playSound }: TabProps & Pick<Props, 'playSound'>) {
  return VOLUMES.map(([name, label]) => (
    <Slider
      key={name}
      label={label}
      value={current.volumes[name]}
      min={0}
      max={100}
      onChange={(value) => settings.change({ volumes: { ...current.volumes, [name]: value } })}
      onDone={() => {
        if (name === 'sfx' || name === 'master') playSound('hit');
      }}
    />
  ));
}

function PictureTab({ current, settings }: TabProps) {
  return (
    <>
      <fieldset className="option">
        <legend>Skill effects</legend>
        <div className="choices">
          {QUALITIES.map(([quality, label]) => (
            <button
              key={quality}
              type="button"
              className="quiet"
              aria-pressed={current.effects === quality}
              onClick={() => settings.change({ effects: quality })}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <Slider
        label="Strength of effects"
        value={current.effectOpacity}
        {...EFFECT_OPACITY}
        onChange={(effectOpacity) => settings.change({ effectOpacity })}
      />
      <Switch
        label="Screen shake"
        on={current.shake}
        onChange={(shake) => settings.change({ shake })}
      />
      <Switch
        label="Bright flashes"
        on={current.flashes}
        onChange={(flashes) => settings.change({ flashes })}
      />
      <Switch
        label="Reduced motion"
        on={current.reducedMotion}
        onChange={(reducedMotion) => settings.change({ reducedMotion })}
      />
    </>
  );
}

function ControlsTab({ current, settings }: TabProps) {
  const touch = useMediaQuery('(pointer: coarse)');
  const [waiting, setWaiting] = useState<{ action: Action; slot: number } | null>(null);
  useEffect(() => {
    if (!waiting) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === 'Escape') setWaiting(null);
      if (event.repeat || !canUseKey(event.code)) return;
      const { keys } = settings.get();
      settings.change({ keys: changeKey(keys, waiting.action, waiting.slot, event.code) });
      setWaiting(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [waiting, settings]);

  if (touch) {
    return (
      <Slider
        label="Size of the buttons"
        value={current.buttonSize}
        {...BUTTON_SIZE}
        onChange={(buttonSize) => settings.change({ buttonSize })}
      />
    );
  }
  return (
    <>
      <div className="bindings">
        {ACTIONS.map((action) => (
          <div key={action} className="binding">
            <span>{ACTION_NAMES[action]}</span>
            {current.keys[action].map((code, slot) => {
              const active = waiting?.action === action && waiting.slot === slot;
              return (
                <button
                  key={DEFAULT_KEYS[action][slot]}
                  type="button"
                  className="quiet key"
                  aria-label={`${ACTION_NAMES[action]}: ${keyName(code)}. Change`}
                  aria-pressed={active}
                  onClick={() => setWaiting(active ? null : { action, slot })}
                >
                  {active ? '…' : keyName(code)}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="option">
        <span role="status">
          {waiting
            ? `Press the new key for “${ACTION_NAMES[waiting.action]}”. Esc keeps the old one.`
            : 'Choose a key to change it.'}
        </span>
        <button
          type="button"
          className="quiet"
          onClick={() => settings.change({ keys: DEFAULT_KEYS })}
        >
          Reset keys
        </button>
      </div>
    </>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange(value: number): void;
  onDone?(): void;
}

function Slider({ label, value, min, max, onChange, onDone }: SliderProps) {
  return (
    <label className="option">
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={5}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onDone}
        onKeyUp={onDone}
      />
      <output>{value}%</output>
    </label>
  );
}

function Switch(props: { label: ReactNode; on: boolean; onChange(on: boolean): void }) {
  return (
    <button
      type="button"
      role="switch"
      className="option switch"
      aria-checked={props.on}
      onClick={() => props.onChange(!props.on)}
    >
      <span>{props.label}</span>
      <b>{props.on ? 'On' : 'Off'}</b>
    </button>
  );
}

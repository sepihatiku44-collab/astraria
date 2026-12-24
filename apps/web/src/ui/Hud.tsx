import { useEffect, useState, useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import { keyName } from '../settings/key-names';
import type { Settings } from '../settings/settings';
import type { SettingsStore } from '../settings/settings-store';
import { PixelPicture } from './PixelPicture';
import { cooldownStyle } from './cooldown';
import { SKILL_ACTIONS } from './skill-actions';
import { TouchControls } from './TouchControls';
import { UltimateBanner } from './UltimateBanner';
import { useMediaQuery } from './use-media-query';

const HELP_MS = 9000;

interface Props {
  game: GameHandle;
  settings: SettingsStore;
  paused: boolean;
  onPause(): void;
}

/** Changes only when a number on it changes, never every frame. */
export function Hud({ game, settings, paused, onPause }: Props) {
  const hud = useSyncExternalStore(game.hud.subscribe, game.hud.getSnapshot);
  const { keys, buttonSize } = useSyncExternalStore(settings.subscribe, settings.get);
  const touch = useMediaQuery('(pointer: coarse)');
  const alive = hud.status === 'alive';
  const ultimate = hud.skills.find(({ id }) => id === hud.ultimate) ?? null;

  return (
    <div className="hud" inert={paused}>
      <section className="vitals" aria-label={hud.className}>
        <PixelPicture id={`portrait-${hud.classId}`} scale={1.5} />
        <div>
          <Bar name="HP" value={hud.hp} max={hud.maxHp} />
          <Bar name="MP" value={hud.mp} max={hud.maxMp} />
        </div>
      </section>

      <section className="place">
        <p>
          <strong>{hud.mapName}</strong>
          <span>
            Mosslings defeated: <span className="count">{hud.defeatedEnemies}</span>
          </span>
        </p>
        <button type="button" className="square" aria-label="Pause" onClick={onPause}>
          <svg viewBox="0 0 10 10" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M1 1h3v8H1zM6 1h3v8H6z" />
          </svg>
        </button>
      </section>

      {alive && (
        <p className="notice" role="status">
          {hud.notice}
        </p>
      )}
      {alive && !touch && (
        <>
          <Help keys={keys} />
          <div className="slots">
            <Slot keyName={keyName(keys.attack[0])} label="Attack">
              <PixelPicture id={`icon-attack-${hud.classId}`} scale={1.5} />
            </Slot>
            {hud.skills.map((skill, index) => (
              <Slot
                key={skill.id}
                keyName={keyName(keys[SKILL_ACTIONS[index] ?? 'skill-1'][0])}
                label={skill.name}
                skill={skill}
                mp={hud.mp}
              >
                <PixelPicture id={`icon-${skill.id}`} scale={1.5} />
              </Slot>
            ))}
          </div>
        </>
      )}
      {alive && touch && !paused && (
        <TouchControls
          game={game}
          classId={hud.classId}
          skills={hud.skills}
          mp={hud.mp}
          size={buttonSize}
        />
      )}
      <UltimateBanner classId={hud.classId} skill={ultimate} />
      {!alive && (
        <div className="defeat" role="alertdialog" aria-labelledby="defeat-title">
          <h2 id="defeat-title">You were defeated</h2>
          {hud.status === 'can-respawn' && (
            <button type="button" autoFocus onClick={() => game.respawn()}>
              Respawn
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Bar({ name, value, max }: { name: 'HP' | 'MP'; value: number; max: number }) {
  return (
    <div
      className={`meter ${name.toLowerCase()}`}
      role="meter"
      aria-label={name}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <i style={{ transform: `scaleX(${value / max})` }} />
      <b>{name}</b>
      <span>
        {value} / {max}
      </span>
    </div>
  );
}

interface SlotProps {
  keyName: string;
  label: string;
  skill?: { mpCost: number; cooldownMs: number; remainingMs: number };
  mp?: number;
  children: React.ReactNode;
}

function Slot({ keyName, label, skill, mp = 0, children }: SlotProps) {
  const weak = skill !== undefined && mp < skill.mpCost;
  return (
    <div className="slot" data-weak={weak} style={cooldownStyle(skill)}>
      {children}
      <kbd>{keyName}</kbd>
      <span>
        {label}
        {skill && <small> {skill.mpCost} MP</small>}
      </span>
    </div>
  );
}

/** The keys, for the first seconds of a run. They are always in the pause menu too. */
function Help({ keys }: { keys: Settings['keys'] }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), HELP_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <p className="help">
      <kbd>{keyName(keys.left[0])}</kbd> <kbd>{keyName(keys.right[0])}</kbd> move{' '}
      <kbd>{keyName(keys.jump[0])}</kbd> jump, twice to go higher{' '}
      <kbd>{keyName(keys.attack[0])}</kbd> attack, three times for a combo{' '}
      <kbd>{keyName(keys['skill-1'][0])}</kbd> <kbd>{keyName(keys['skill-2'][0])}</kbd> skills
    </p>
  );
}

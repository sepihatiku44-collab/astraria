import { sunleafMeadow, warrior } from '@astraria/content';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import { PixelPicture } from './PixelPicture';
import { cooldownStyle } from './cooldown';
import { TouchControls } from './TouchControls';
import { useMediaQuery } from './use-media-query';

const HELP_MS = 9000;

interface Props {
  game: GameHandle;
  paused: boolean;
  onPause(): void;
}

/** Changes only when a number on it changes, never every frame. */
export function Hud({ game, paused, onPause }: Props) {
  const hud = useSyncExternalStore(game.hud.subscribe, game.hud.getSnapshot);
  const touch = useMediaQuery('(pointer: coarse)');
  const alive = hud.status === 'alive';

  return (
    <div className="hud" inert={paused}>
      <section className="vitals" aria-label={warrior.name}>
        <PixelPicture frame="portrait" scale={1.5} />
        <div>
          <Bar name="HP" value={hud.hp} max={hud.maxHp} />
          <Bar name="MP" value={hud.mp} max={hud.maxMp} />
        </div>
      </section>

      <section className="place">
        <p>
          <strong>{sunleafMeadow.name}</strong>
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
          <Help />
          <div className="slots">
            <Slot keyName="J" label="Attack">
              <PixelPicture frame="icon_attack" scale={1.5} />
            </Slot>
            <Slot keyName="1" label={hud.skill.name} skill={hud.skill} mp={hud.mp}>
              <PixelPicture frame="icon_cleave" scale={1.5} />
            </Slot>
          </div>
        </>
      )}
      {alive && touch && !paused && <TouchControls game={game} skill={hud.skill} mp={hud.mp} />}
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
function Help() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), HELP_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <p className="help">
      <kbd>A</kbd> <kbd>D</kbd> move <kbd>Space</kbd> jump <kbd>J</kbd> attack, three times for a
      combo
    </p>
  );
}

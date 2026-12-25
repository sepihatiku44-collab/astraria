import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { GameHandle } from '../game/create-game';
import type { HudState } from '../game/hud-store';
import { keyName } from '../settings/key-names';
import { SKILL_ACTIONS, type Settings } from '../settings/settings';
import type { SettingsStore } from '../settings/settings-store';
import { cooldownStyle } from './cooldown';
import { PixelPicture } from './PixelPicture';
import { TouchControls } from './TouchControls';
import { useMediaQuery } from './use-media-query';

const HELP_MS = 9000;

interface Props {
  game: GameHandle;
  hud: HudState;
  settings: SettingsStore;
  stopped: boolean;
  onPause(): void;
  onGear(): void;
  bagOpen: boolean;
  onBag(): void;
  /** Set while others are there. */
  onChat: (() => void) | null;
}

/** Changes only when something on it changes, never every frame. */
export function Hud({
  game,
  hud,
  settings,
  stopped,
  onPause,
  onGear,
  bagOpen,
  onBag,
  onChat,
}: Props) {
  const { keys, buttonSize } = useSyncExternalStore(settings.subscribe, settings.get);
  const touch = useMediaQuery('(pointer: coarse)');
  const alive = hud.status === 'alive';
  const free = alive && !hud.dialogue;

  return (
    <div className="hud" inert={stopped}>
      <div className="side">
        <section className="vitals" aria-label={hud.heroName}>
          {hud.portrait && <img className="picture head" src={hud.portrait} alt="" />}
          <div>
            <p>
              <b>{hud.heroName}</b> <span>Level {hud.level}</span>
            </p>
            <HpBar value={hud.hp} max={hud.maxHp} />
            <ExperienceBar value={hud.experience} max={hud.toNext} />
          </div>
        </section>
        {hud.quests.map((quest) => (
          <section key={quest.id} className="quest" aria-label={quest.name}>
            <b>{quest.name}</b>
            {quest.next ? (
              <p>{quest.next}</p>
            ) : (
              quest.objectives.map(({ text, now, goal }) => (
                <p key={text} data-done={now >= goal}>
                  {text}{' '}
                  <span>
                    {now} / {goal}
                  </span>
                </p>
              ))
            )}
          </section>
        ))}
        {hud.buffs.length > 0 && (
          <ul className="buffs" aria-label="Active effects">
            {hud.buffs.map(({ id, name, seconds }) => (
              <li key={id}>
                <PixelPicture id={`icon-${id}`} scale={1} />
                <span>
                  {name} <b>{seconds} s</b>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <section className="place">
        <p>
          <strong>{hud.mapName}</strong>
          <span>
            Defeated: <span className="count">{hud.defeated}</span>
          </span>
        </p>
        <button
          type="button"
          className="square"
          aria-label="Gear"
          disabled={!free}
          data-news={hud.better.length > 0}
          onClick={onGear}
        >
          <svg viewBox="0 0 10 10" width="26" height="26" aria-hidden="true">
            <path fill="currentColor" d="M3 1h1v1h2V1h1l3 2v2H8v4H2V5H0V3z" />
          </svg>
        </button>
        <button
          type="button"
          className="square"
          aria-label="Bag"
          aria-pressed={bagOpen}
          disabled={!free}
          onClick={onBag}
        >
          <svg viewBox="0 0 10 10" width="26" height="26" aria-hidden="true">
            <path
              fill="currentColor"
              d="M3 0h1v1h2V0h1v2H6v1h1v1h1v1h1v4H8v1H2V9H1V5h1V4h1V3h1V2H3z"
            />
          </svg>
        </button>
        {onChat && (
          <button
            type="button"
            className="square"
            aria-label="Chat"
            disabled={!free}
            onClick={onChat}
          >
            <svg viewBox="0 0 10 10" width="26" height="26" aria-hidden="true">
              <path fill="currentColor" d="M1 1h8v1h1v4H9v1H5v1H4v1H3V7H1V6H0V2h1z" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className="square"
          aria-label={onChat ? 'Menu' : 'Pause'}
          onClick={onPause}
        >
          <svg viewBox="0 0 10 10" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M1 1h3v8H1zM6 1h3v8H6z" />
          </svg>
        </button>
      </section>

      {free && !touch && (
        <>
          {/* Whoever has a level or a quest knows the keys */}
          {hud.level === 1 && hud.quests.every(({ objectives }) => objectives.length === 0) && (
            <Help keys={keys} />
          )}
          {hud.talkTo && (
            <p className="prompt">
              <kbd>{keyName(keys.interact[0])}</kbd> Talk to {hud.talkTo}
            </p>
          )}
          <div className="slots">
            <Slot keyName={keyName(keys.attack[0])} label={hud.attack.name}>
              <PixelPicture id={`icon-${hud.attack.id}`} scale={1.5} />
            </Slot>
            {hud.skills.map((skill, index) => (
              <Slot
                key={skill.id}
                keyName={keyName(keys[SKILL_ACTIONS[index] ?? 'skill-1'][0])}
                label={skill.name}
                style={cooldownStyle(skill)}
              >
                <PixelPicture id={`icon-${skill.id}`} scale={1.5} />
              </Slot>
            ))}
            <Slot
              keyName={keyName(keys.dash[0])}
              label={hud.dash.name}
              style={cooldownStyle(hud.dash)}
            >
              <PixelPicture id={`icon-${hud.dash.id}`} scale={1.5} />
            </Slot>
            {hud.quickItem && (
              <Slot
                keyName={keyName(keys.item[0])}
                label={`${hud.quickItem.name} ${hud.quickItem.count}`}
                style={cooldownStyle(hud.quickItem)}
              >
                <PixelPicture id={`icon-${hud.quickItem.id}`} scale={1.5} />
              </Slot>
            )}
          </div>
        </>
      )}
      {free && touch && !stopped && !bagOpen && (
        <TouchControls game={game} hud={hud} size={buttonSize} />
      )}
      <div className="toasts" role="status">
        {hud.toasts.map(({ id, kind, text }) => (
          <p key={id} className={kind}>
            {text}
          </p>
        ))}
      </div>
      {!alive && (
        <div className="defeat" role="alertdialog" aria-labelledby="defeat-title">
          <h2 id="defeat-title">You were defeated</h2>
          {hud.status === 'can-respawn' && (
            <button type="button" autoFocus onClick={() => game.respawn()}>
              Get up again
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function HpBar({ value, max }: { value: number; max: number }) {
  return (
    <div
      className="meter"
      role="meter"
      aria-label="HP"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <i style={{ transform: `scaleX(${value / max})` }} />
      <b>HP</b>
      <span>
        {value} / {max}
      </span>
    </div>
  );
}

function ExperienceBar({ value, max }: { value: number; max: number | null }) {
  const text = max === null ? 'Highest level' : `${value} / ${max}`;
  return (
    <div
      className="meter experience"
      role="meter"
      aria-label="EXP"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max ?? 0}
      aria-valuetext={text}
    >
      <i style={{ transform: `scaleX(${max === null ? 1 : value / max})` }} />
      <b>EXP</b>
      <span>{text}</span>
    </div>
  );
}

interface SlotProps {
  keyName: string;
  label: string;
  style?: CSSProperties;
  children: ReactNode;
}

function Slot({ keyName, label, style, children }: SlotProps) {
  return (
    <div className="slot" style={style}>
      {children}
      <kbd>{keyName}</kbd>
      <span>{label}</span>
    </div>
  );
}

/** The keys, for the first seconds. They are always in the pause menu too. */
function Help({ keys }: { keys: Settings['keys'] }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), HELP_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <p className="help">
      {(['up', 'left', 'down', 'right'] as const).map((action) => (
        <kbd key={action}>{keyName(keys[action][0])}</kbd>
      ))}{' '}
      walk <kbd>{keyName(keys.attack[0])}</kbd> attack{' '}
      {SKILL_ACTIONS.map((action) => (
        <kbd key={action}>{keyName(keys[action][0])}</kbd>
      ))}{' '}
      skills <kbd>{keyName(keys.dash[0])}</kbd> dash <kbd>{keyName(keys.interact[0])}</kbd> talk{' '}
      <kbd>{keyName(keys.gear[0])}</kbd> gear <kbd>{keyName(keys.bag[0])}</kbd> bag
    </p>
  );
}

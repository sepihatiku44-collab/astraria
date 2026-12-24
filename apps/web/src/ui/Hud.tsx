import { useEffect, useState, useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import type { HudSkill, HudState } from '../game/hud-store';
import type { JourneyView } from '../journey/journey-view';
import { keyName } from '../settings/key-names';
import type { Settings } from '../settings/settings';
import type { SettingsStore } from '../settings/settings-store';
import { cooldownStyle, shareStyle } from './cooldown';
import { HeroPicture } from './HeroPicture';
import { PixelPicture } from './PixelPicture';
import { SKILL_ACTIONS } from './skill-actions';
import { TouchControls } from './TouchControls';
import { UltimateBanner } from './UltimateBanner';
import { useMediaQuery } from './use-media-query';

const HELP_MS = 9000;

interface Props {
  game: GameHandle;
  hud: HudState;
  /** null = practice: no level, no quest, no bag. */
  journey: JourneyView | null;
  settings: SettingsStore;
  /** Part of the time between two potions that is still left, 0 to 1. */
  potionShare: number;
  stopped: boolean;
  /** Something is wrong with saving. */
  warning: string | null;
  onPause(): void;
  onPanel(panel: 'bag' | 'journal'): void;
}

/** Changes only when a number on it changes, never every frame. */
export function Hud(props: Props) {
  const { game, hud, journey, settings, potionShare, stopped, warning, onPause, onPanel } = props;
  const { keys, buttonSize } = useSyncExternalStore(settings.subscribe, settings.get);
  const touch = useMediaQuery('(pointer: coarse)');
  const alive = hud.status === 'alive';
  const talking = hud.dialogue !== null;
  const ultimate = hud.skills.find(({ id }) => id === hud.ultimate) ?? null;
  const quickItems = journey?.quickItems ?? [];

  return (
    <div className="hud" inert={stopped}>
      <div className="corner-left">
        <section className="vitals" aria-label={journey?.name ?? hud.className}>
          <div className="face">
            <HeroPicture
              id={`portrait-${hud.classId}`}
              classId={hud.classId}
              look={journey?.look ?? null}
              scale={1.5}
            />
            {journey && <b aria-label={`Level ${journey.level}`}>{journey.level}</b>}
          </div>
          <div className="bars">
            <Bar name="HP" value={hud.hp} max={hud.maxHp} />
            <Bar name="MP" value={hud.mp} max={hud.maxMp} />
            {journey && <XpBar xp={journey.xp} needed={journey.xpNeeded} />}
          </div>
        </section>
        {journey?.quest && (
          <section className="tracker" aria-label="Quest">
            <b>{journey.quest.name}</b>
            <span>
              {hud.goal === 'left' && <i aria-label="to the left">◀</i>} {journey.quest.goal}{' '}
              {journey.quest.count && <strong>{journey.quest.count}</strong>}{' '}
              {hud.goal === 'right' && <i aria-label="to the right">▶</i>}
            </span>
          </section>
        )}
      </div>

      <section className="place" data-journey={journey !== null}>
        <p>
          <strong>{hud.mapName}</strong>
          {!journey && (
            <span>
              Defeated: <span className="count">{hud.defeatedEnemies}</span>
            </span>
          )}
        </p>
        {journey && (
          <>
            <button
              type="button"
              className="square"
              aria-label="Bag"
              onClick={() => onPanel('bag')}
              disabled={!alive || talking}
            >
              <PixelPicture id="icon-bag" scale={1} />
            </button>
            <button
              type="button"
              className="square"
              aria-label="Quests"
              onClick={() => onPanel('journal')}
              disabled={!alive || talking}
            >
              <PixelPicture id="icon-journal" scale={1} />
            </button>
          </>
        )}
        <button type="button" className="square" aria-label="Pause" onClick={onPause}>
          <svg viewBox="0 0 10 10" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M1 1h3v8H1zM6 1h3v8H6z" />
          </svg>
        </button>
      </section>

      {warning && (
        <p className="warning" role="alert">
          {warning}
        </p>
      )}
      {alive && (
        <p className="notice" role="status" data-story={hud.notice?.story}>
          {hud.notice?.text}
        </p>
      )}
      {alive && !touch && !talking && (
        <>
          <Help keys={keys} practice={!journey} />
          {hud.target && (
            <p className="prompt">
              <kbd>{keyName(keys.interact[0])}</kbd> {hud.target.text}
            </p>
          )}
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
                {skill.locked && <PixelPicture id="icon-lock" scale={1} className="lock" />}
              </Slot>
            ))}
            {quickItems.map(({ itemId, name, count }, index) => (
              <div
                key={itemId}
                className="slot item"
                role="img"
                aria-label={`${name}, ${count} left`}
                data-weak={count === 0}
                style={shareStyle(potionShare)}
              >
                <PixelPicture id={`item-${itemId}`} scale={1.5} />
                <kbd>{keyName(keys[index === 0 ? 'item-1' : 'item-2'][0])}</kbd>
                <span>{count}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {alive && touch && !stopped && !talking && (
        <TouchControls
          game={game}
          classId={hud.classId}
          skills={hud.skills}
          mp={hud.mp}
          quickItems={quickItems}
          potionShare={potionShare}
          target={hud.target}
          size={buttonSize}
        />
      )}
      <UltimateBanner classId={hud.classId} skill={ultimate} look={journey?.look ?? null} />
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

function XpBar({ xp, needed }: { xp: number; needed: number | null }) {
  return (
    <div
      className="xp"
      role="meter"
      aria-label="XP"
      aria-valuenow={xp}
      aria-valuemin={0}
      aria-valuemax={needed ?? xp}
      title={needed === null ? 'Highest level' : `${xp} / ${needed} XP`}
    >
      <i style={{ transform: `scaleX(${needed === null ? 1 : xp / needed})` }} />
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
  skill?: HudSkill;
  mp?: number;
  children: React.ReactNode;
}

function Slot({ keyName, label, skill, mp = 0, children }: SlotProps) {
  const weak = skill !== undefined && (skill.locked || mp < skill.mpCost);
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
function Help({ keys, practice }: { keys: Settings['keys']; practice: boolean }) {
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
      {!practice && (
        <>
          {' '}
          <kbd>{keyName(keys.interact[0])}</kbd> talk
        </>
      )}
    </p>
  );
}

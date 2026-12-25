import { gear, grades, startContent } from '@aetheria/content';
import { strengthOf, worthOf } from '@aetheria/game-rules';
import { GEAR_SLOTS, GRADES, type GearDefinition, type Strength } from '@aetheria/shared';
import { useSyncExternalStore } from 'react';
import type { GameHandle } from '../game/create-game';
import { GRADE_NAMES, SLOT_NAMES, type HudState } from '../game/hud-store';
import type { SettingsStore } from '../settings/settings-store';
import { PixelPicture } from './PixelPicture';

const percent = (share: number) => `${Number((share * 100).toFixed(1))}%`;
/** In the order in which they are shown. */
const STATS: [keyof Strength, string, (value: number) => string][] = [
  ['power', 'Attack', String],
  ['defense', 'Defense', String],
  ['maxHp', 'HP', String],
  ['criticalChance', 'Critical', percent],
];
const shortOf = (strength: Strength) =>
  STATS.filter(([key]) => strength[key] > 0)
    .map(([key, name, text]) => `${name} +${text(strength[key])}`)
    .join(', ');

interface Props {
  game: GameHandle;
  hud: HudState;
  settings: SettingsStore;
}

/** Gear that was found, and how strong it makes the hero. */
export function StrengthShelves({ game, hud, settings }: Props) {
  const { gearLook } = useSyncExternalStore(settings.subscribe, settings.get);
  const { owned, armed, better, strength } = hud;
  const slots = GEAR_SLOTS.filter((slot) => slot !== 'costume');
  return (
    <div className="shelves">
      <dl className="stats">
        {STATS.map(([key, name, text]) => (
          <div key={key}>
            <dt>{name}</dt>
            <dd>{text(strength[key])}</dd>
          </div>
        ))}
      </dl>
      <div className="row">
        <button
          type="button"
          disabled={better.length === 0}
          onClick={() => better.forEach((id) => game.arm(id, gearLook))}
        >
          Use the strongest
        </button>
        <button
          type="button"
          role="switch"
          className="quiet"
          aria-checked={gearLook}
          onClick={() => settings.change({ gearLook: !gearLook })}
        >
          Change my look too: {gearLook ? 'On' : 'Off'}
        </button>
      </div>
      <p>Monsters leave gear in small chests. What you find is yours for good.</p>
      {slots.map((slot) => {
        const items = gear.flatMap((item) => {
          const grade = owned[item.id];
          const adds = grade && item.slot === slot && strengthOf(item, grade, grades);
          return grade && adds ? [{ item, grade, adds, worth: worthOf(adds) }] : [];
        });
        items.sort((a, b) => b.worth - a.worth);
        return (
          <section key={slot} aria-label={SLOT_NAMES[slot]}>
            <h3>
              {SLOT_NAMES[slot]}
              {items.length === 0 && <small> nothing found yet</small>}
            </h3>
            <div>
              {items.map(({ item, grade, adds }) => {
                const on = armed[slot] === item.id;
                const early = item.level > hud.level;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`item grade-${grade}`}
                    aria-pressed={on}
                    disabled={early}
                    onClick={() => (on ? game.disarm(slot) : game.arm(item.id, gearLook))}
                  >
                    <PixelPicture id={`gear-${item.id}`} scale={1} />
                    <span>
                      <b>{item.name}</b>
                      <small>
                        <em>{GRADE_NAMES[grade]}</em>
                        {early
                          ? ` from level ${item.level}`
                          : better.includes(item.id) && ' stronger!'}
                      </small>
                      <small>{shortOf(adds)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      <Chances />
    </div>
  );
}

const levelsOf = (pieces: readonly string[]) => {
  const levels = gear
    .filter(({ id }) => pieces.includes(id))
    .map(({ level }: GearDefinition) => level);
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  return low === high ? `level ${low}` : `level ${low} to ${high}`;
};

/** Nobody should have to guess: the same numbers that the rules use. */
function Chances() {
  return (
    <details className="chances">
      <summary>Chances</summary>
      <ul>
        {startContent.monsters.flatMap(({ id, name, gear: lines }) =>
          lines.map(({ chance, pieces }, index) => (
            <li key={`${id}-${index}`}>
              {name}: {percent(chance)} for a piece of {levelsOf(pieces)}
            </li>
          )),
        )}
      </ul>
      <p>A piece that was found is:</p>
      <ul>
        {GRADES.map((grade) => (
          <li key={grade} className={`grade-${grade}`}>
            <em>{GRADE_NAMES[grade]}</em> {percent(grades[grade].chance)}, strength ×
            {grades[grade].share}
          </li>
        ))}
      </ul>
      <p>A piece you already have, as good or better, turns into coins.</p>
    </details>
  );
}

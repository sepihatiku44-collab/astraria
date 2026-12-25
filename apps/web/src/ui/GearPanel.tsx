import { gear, gearSets } from '@aetheria/content';
import {
  GEAR_SLOTS,
  type GearDefinition,
  type GearSlot,
  type OwnedGear,
  type WornGear,
} from '@aetheria/shared';
import { useEffect, useState } from 'react';
import type { GameHandle, MirrorClip } from '../game/create-game';
import { SLOT_NAMES, type HudState } from '../game/hud-store';
import type { SettingsStore } from '../settings/settings-store';
import { PixelPicture } from './PixelPicture';
import { StrengthShelves } from './StrengthShelves';
import { TurnButtons } from './TurnButtons';

interface Props {
  game: GameHandle;
  hud: HudState;
  settings: SettingsStore;
  onClose(): void;
}

const CLIPS: [MirrorClip, string][] = [
  ['idle', 'Stand'],
  ['walk', 'Walk'],
  ['swing', 'Attack'],
  ['crescent', 'Skill'],
  ['cast', 'Cast'],
  ['shoot', 'Shoot'],
  ['nova', 'Jump'],
];

/** The hero stands beside the panel, in the game itself. Here is only what can be chosen. */
export function GearPanel({ game, hud, settings, onClose }: Props) {
  // Whoever has found something better came for that
  const [tab, setTab] = useState<'looks' | 'strength'>(
    hud.better.length > 0 ? 'strength' : 'looks',
  );
  const [clip, setClip] = useState<MirrorClip>('idle');
  useEffect(() => {
    game.setMirror(true);
    return () => game.setMirror(false);
  }, [game]);

  return (
    <section className="wardrobe" role="dialog" aria-modal="true" aria-labelledby="gear-title">
      <div className="mirror">
        <TurnButtons game={game} />
        <div className="row" role="group" aria-label="Movement">
          {CLIPS.map(([id, name]) => (
            <button
              key={id}
              type="button"
              className="quiet"
              aria-pressed={id === clip}
              onClick={() => {
                setClip(id);
                game.showInMirror(id);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="closet">
        <header>
          <h2 id="gear-title">Gear</h2>
          <div className="row" role="group" aria-label="What to change">
            {(['looks', 'strength'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="quiet"
                aria-pressed={tab === id}
                data-news={id === 'strength' && hud.better.length > 0}
                onClick={() => setTab(id)}
              >
                {id === 'looks' ? 'Looks' : 'Strength'}
              </button>
            ))}
          </div>
          <button type="button" autoFocus onClick={onClose}>
            Done
          </button>
        </header>
        {tab === 'looks' ? (
          <LookShelves game={game} worn={hud.worn} owned={hud.owned} />
        ) : (
          <StrengthShelves game={game} hud={hud} settings={settings} />
        )}
      </div>
    </section>
  );
}

type LookProps = Omit<ShelfProps, 'slot'>;

function LookShelves({ game, worn, owned }: LookProps) {
  return (
    <div className="shelves">
      <p>Every look is free to try. It never changes how strong you are.</p>
      {gearSets.map(({ id, name, pieces }) => {
        const count = pieces.filter((piece) => Object.values(worn).includes(piece)).length;
        return (
          <div key={id} className="set" data-complete={count === pieces.length}>
            <p>
              <b>
                {name} set {count} / {pieces.length}
              </b>
              {count === pieces.length ? 'Its aura is awake.' : 'All pieces wake its aura.'}
            </p>
            <button
              type="button"
              aria-label={`Wear the whole ${name} set`}
              disabled={count === pieces.length}
              onClick={() => pieces.forEach((piece) => game.wear(piece))}
            >
              Wear all
            </button>
          </div>
        );
      })}
      {GEAR_SLOTS.map((slot) => (
        <Shelf key={slot} game={game} slot={slot} worn={worn} owned={owned} />
      ))}
    </div>
  );
}

interface ShelfProps {
  game: GameHandle;
  slot: GearSlot;
  worn: WornGear;
  owned: OwnedGear;
}

function Shelf({ game, slot, worn, owned }: ShelfProps) {
  // What must be earned is a surprise until then
  const items = gear.filter((item) => item.slot === slot && (!item.earned || owned[item.id]));
  const cover = gear.find(({ id, slot: at, hides }) => worn[at] === id && hides.includes(slot));
  return (
    <section aria-label={SLOT_NAMES[slot]}>
      <h3>
        {SLOT_NAMES[slot]}
        {cover && worn[slot] && <small> under the {cover.name}</small>}
        {items.length === 0 && <small> empty: something for it can be earned</small>}
      </h3>
      <div>
        {items.map((item) => (
          <Item key={item.id} game={game} item={item} on={worn[slot] === item.id} />
        ))}
      </div>
    </section>
  );
}

function Item({ game, item, on }: { game: GameHandle; item: GearDefinition; on: boolean }) {
  return (
    <button
      type="button"
      className="item"
      aria-pressed={on}
      onClick={() => (on ? game.takeOff(item.slot) : game.wear(item.id))}
    >
      <PixelPicture id={`gear-${item.id}`} scale={1} />
      <span>
        <b>{item.name}</b>
        <small>{item.description}</small>
      </span>
    </button>
  );
}

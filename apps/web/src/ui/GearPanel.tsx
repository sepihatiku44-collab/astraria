import { gear, gearSets } from '@aetheria/content';
import { GEAR_SLOTS, type GearDefinition, type GearSlot, type WornGear } from '@aetheria/shared';
import { useEffect, useState } from 'react';
import type { GameHandle, MirrorClip } from '../game/create-game';
import { PixelPicture } from './PixelPicture';

interface Props {
  game: GameHandle;
  worn: WornGear;
  earned: readonly string[];
  onClose(): void;
}

const SLOT_NAMES: Record<GearSlot, string> = {
  weapon: 'Weapon',
  offhand: 'Off hand',
  head: 'Head',
  body: 'Body',
  gloves: 'Gloves',
  boots: 'Boots',
  'accessory-1': 'Accessory 1',
  'accessory-2': 'Accessory 2',
  costume: 'Costume',
};
const CLIPS: [MirrorClip, string][] = [
  ['idle', 'Stand'],
  ['walk', 'Walk'],
  ['swing', 'Attack'],
  ['crescent', 'Skill'],
  ['nova', 'Jump'],
];

/** The hero stands beside the panel, in the game itself. Here is only what can be chosen. */
export function GearPanel({ game, worn, earned, onClose }: Props) {
  const [clip, setClip] = useState<MirrorClip>('idle');
  useEffect(() => {
    game.setMirror(true);
    return () => game.setMirror(false);
  }, [game]);

  return (
    <section className="wardrobe" role="dialog" aria-modal="true" aria-labelledby="gear-title">
      <div className="mirror">
        <div className="row">
          <button
            type="button"
            className="square"
            aria-label="Turn left"
            onClick={() => game.turnMirror(1)}
          >
            <Arrow />
          </button>
          <button
            type="button"
            className="square"
            aria-label="Turn right"
            onClick={() => game.turnMirror(-1)}
          >
            <Arrow right />
          </button>
        </div>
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
          <button type="button" autoFocus onClick={onClose}>
            Done
          </button>
        </header>
        <div className="shelves">
          <p>Everything here is free to try. It changes how you look, not how strong you are.</p>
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
            <Shelf key={slot} game={game} slot={slot} worn={worn} earned={earned} />
          ))}
        </div>
      </div>
    </section>
  );
}

interface ShelfProps {
  game: GameHandle;
  slot: GearSlot;
  worn: WornGear;
  earned: readonly string[];
}

function Shelf({ game, slot, worn, earned }: ShelfProps) {
  // What must be earned is a surprise until then
  const items = gear.filter(
    (item) => item.slot === slot && (!item.earned || earned.includes(item.id)),
  );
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

function Arrow({ right = false }: { right?: boolean }) {
  return (
    <svg viewBox="0 0 10 10" width="20" height="20" aria-hidden="true">
      <path fill="currentColor" d={right ? 'M3 1h2l4 4-4 4H3l3-4z' : 'M7 1H5L1 5l4 4h2L4 5z'} />
    </svg>
  );
}

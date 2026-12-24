import { startContent } from '@aetheria/content';
import { BAG_SIZE } from '@aetheria/game-rules';
import { useState } from 'react';
import type { GameHandle } from '../game/create-game';
import type { HudState } from '../game/hud-store';
import { PixelPicture } from './PixelPicture';

interface Props {
  game: GameHandle;
  hud: HudState;
  onClose(): void;
}

/** What the hero carries. The world goes on beside it. */
export function BagPanel({ game, hud: { bag, coins }, onClose }: Props) {
  const [chosen, setChosen] = useState(0);
  const slot = bag[Math.min(chosen, bag.length - 1)];
  const item = startContent.items.find(({ id }) => id === slot?.itemId);
  return (
    <section className="bag" role="dialog" aria-labelledby="bag-title">
      <header>
        <h2 id="bag-title">Bag</h2>
        <p className="coins" aria-label={`${coins} coins`}>
          <PixelPicture id="item-coin" scale={1} /> {coins}
        </p>
        <button type="button" onClick={onClose}>
          Done
        </button>
      </header>
      <ul>
        {Array.from({ length: BAG_SIZE }, (_, index) => {
          const { itemId, count } = bag[index] ?? {};
          const name = startContent.items.find(({ id }) => id === itemId)?.name;
          return (
            <li key={index}>
              {itemId ? (
                <button
                  type="button"
                  aria-label={`${name}, ${count}`}
                  aria-pressed={bag[index] === slot}
                  onClick={() => setChosen(index)}
                >
                  <PixelPicture id={`item-${itemId}`} scale={1.6} />
                  <span>{count}</span>
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="about">
        {item ? (
          <>
            <p>
              <b>{item.name}</b> {item.description}
            </p>
            {item.use && (
              <button type="button" onClick={() => game.useItem(item.id)}>
                Use
              </button>
            )}
          </>
        ) : (
          <p>Nothing in it yet. Monsters drop things: walk over them to pick them up.</p>
        )}
      </div>
    </section>
  );
}

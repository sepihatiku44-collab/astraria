import { useState } from 'react';
import type { JourneyView } from '../journey/journey-view';
import { PixelPicture } from './PixelPicture';

interface Props {
  journey: JourneyView;
  onUse(itemId: string): void;
  onClose(): void;
}

export function Bag({ journey: { bag, bagSlots }, onUse, onClose }: Props) {
  const [chosen, setChosen] = useState(bag[0]?.slot ?? 0);
  const item = bag.find(({ slot }) => slot === chosen);
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="bag-title">
      <div className="panel bag">
        <header>
          <h2 id="bag-title">Bag</h2>
          <span>
            {bag.length} / {bagSlots}
          </span>
          <button type="button" autoFocus onClick={onClose}>
            Close
          </button>
        </header>
        <div className="grid">
          {Array.from({ length: bagSlots }, (_, slot) => {
            const entry = bag.find((candidate) => candidate.slot === slot);
            if (!entry) return <span key={slot} className="cell" />;
            return (
              <button
                key={slot}
                type="button"
                className="cell"
                aria-label={`${entry.name}, ${entry.quantity}`}
                aria-pressed={slot === chosen}
                onClick={() => setChosen(slot)}
              >
                <PixelPicture id={`item-${entry.itemId}`} scale={1} />
                <b className="amount">{entry.quantity}</b>
              </button>
            );
          })}
        </div>
        <footer>
          {item ? (
            <>
              <p>
                <b>{item.name}</b> {item.description}
              </p>
              <button type="button" onClick={() => onUse(item.itemId)}>
                Use
              </button>
            </>
          ) : (
            <p>Nothing here.</p>
          )}
        </footer>
      </div>
    </div>
  );
}

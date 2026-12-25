import { startContent } from '@aetheria/content';
import { MAX_CHARACTERS, type CharacterSummary } from '@aetheria/shared';
import { useState } from 'react';
import type { GameHandle } from '../../game/create-game';
import { PixelPicture } from '../PixelPicture';
import { callingOf, portraitOf } from '../CallingChoice';
import { HeroStage } from './HeroStage';

interface Props {
  game: GameHandle;
  heroes: readonly CharacterSummary[];
  selected: CharacterSummary;
  who: string;
  busy: boolean;
  message: string | null;
  onSelect(id: string): void;
  onEnter(): void;
  onCreate(): void;
  onDelete(): void;
  onSignOut(): void;
  onBack(): void;
}

export function HeroList(props: Props) {
  const { game, heroes, selected, who, busy, message } = props;
  const [asking, setAsking] = useState<string | null>(null);
  const placeOf = (mapId: string) =>
    startContent.maps.find(({ id }) => id === mapId)?.name ?? 'Somewhere new';
  return (
    <HeroStage
      {...{
        game,
        classId: selected.classId,
        look: selected.look,
        worn: selected.worn,
        title: 'Your heroes',
      }}
      action={
        <button type="button" className="quiet" onClick={props.onBack}>
          Back
        </button>
      }
    >
      <div className="cards" role="radiogroup" aria-label="Your heroes">
        {heroes.map(({ id, name, classId, level, mapId }) => (
          <button
            key={id}
            type="button"
            role="radio"
            className="item"
            aria-checked={id === selected.id}
            onClick={() => {
              setAsking(null);
              props.onSelect(id);
            }}
          >
            <PixelPicture id={portraitOf(classId)} scale={1} />
            <span>
              <b>{name}</b>
              <small>
                {callingOf(classId)}, level {level}, {placeOf(mapId)}
              </small>
            </span>
          </button>
        ))}
        {heroes.length < MAX_CHARACTERS && (
          <button type="button" className="item new" onClick={props.onCreate}>
            New hero
          </button>
        )}
      </div>
      {message && (
        <p role="status" className="warning">
          {message}
        </p>
      )}
      {asking === selected.id ? (
        <div className="ask" role="alertdialog" aria-label={`Delete ${selected.name}?`}>
          <p>Delete {selected.name} for ever? This cannot be undone.</p>
          <div className="row">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAsking(null);
                props.onDelete();
              }}
            >
              Delete
            </button>
            <button type="button" className="quiet" autoFocus onClick={() => setAsking(null)}>
              Keep
            </button>
          </div>
        </div>
      ) : (
        <div className="row">
          <button type="button" className="go" disabled={busy} onClick={props.onEnter}>
            {busy ? 'One moment…' : 'Enter the world'}
          </button>
          <button type="button" className="quiet" onClick={() => setAsking(selected.id)}>
            Delete
          </button>
        </div>
      )}
      <p>
        Signed in as {who}.{' '}
        <button type="button" className="link" onClick={props.onSignOut}>
          Sign out
        </button>
      </p>
    </HeroStage>
  );
}

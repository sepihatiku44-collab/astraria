import { progressContent } from '@aetheria/content';
import type { CharacterSave } from '@aetheria/shared';
import { useState } from 'react';
import { questOf } from '../../journey/journey-view';
import { HeroPicture } from '../HeroPicture';

interface Props {
  characters: readonly CharacterSave[];
  selected: CharacterSave;
  most: number;
  busy: boolean;
  /** Where they are kept, in words. */
  place: string;
  placeAction: { text: string; run(): void } | null;
  error: string | null;
  onSelect(id: string): void;
  onPlay(): void;
  onCreate(): void;
  onDelete(id: string): void;
  onBack(): void;
}

export function CharacterList(props: Props) {
  const { characters, selected, most, busy, place, placeAction, error } = props;
  const [asking, setAsking] = useState<string | null>(null);
  const className = progressContent.classes.find(({ id }) => id === selected.classId)?.name;
  const quest = questOf(selected, progressContent);
  return (
    <>
      <section className="side panel">
        <h2>Your characters</h2>
        <div className="cards" role="radiogroup" aria-label="Your characters">
          {characters.map(({ id, name, classId, level, appearance }) => (
            <button
              key={id}
              type="button"
              role="radio"
              className="card quiet"
              aria-checked={id === selected.id}
              aria-label={`${name}, level ${level}`}
              onClick={() => {
                setAsking(null);
                props.onSelect(id);
              }}
            >
              <HeroPicture
                id={`portrait-${classId}`}
                classId={classId}
                look={appearance}
                scale={1.25}
              />
              <span>
                <b>{name}</b>
                <small>Level {level}</small>
              </span>
            </button>
          ))}
          {characters.length < most && (
            <button type="button" className="card quiet new" onClick={props.onCreate}>
              New character
            </button>
          )}
        </div>
        <p className="fine">
          {place}{' '}
          {placeAction && (
            <button type="button" className="link" onClick={placeAction.run}>
              {placeAction.text}
            </button>
          )}
        </p>
      </section>

      <section className="side panel">
        <h2>{selected.name}</h2>
        <p>
          {className}, level {selected.level}
        </p>
        <p className="goal">
          {quest ? (
            <>
              <b>{quest.name}</b> {quest.goal} {quest.count}
            </>
          ) : (
            'All quests are done.'
          )}
        </p>
        <p role="status" className="error">
          {error}
        </p>
        {asking === selected.id ? (
          <div className="ask">
            <p>Delete {selected.name} for ever? This cannot be undone.</p>
            <div className="row">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setAsking(null);
                  props.onDelete(selected.id);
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
          <>
            <button type="button" className="go" disabled={busy} onClick={props.onPlay}>
              {busy ? 'Loading…' : 'Enter the world'}
            </button>
            <div className="row">
              <button type="button" className="quiet" onClick={props.onBack}>
                Back
              </button>
              <button type="button" className="quiet" onClick={() => setAsking(selected.id)}>
                Delete
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

import { LOOKS } from '@aetheria/content';
import {
  APPEARANCE_PARTS,
  characterNameSchema,
  type Appearance,
  type AppearancePart,
} from '@aetheria/shared';
import { useState, type MouseEvent } from 'react';
import type { GameHandle } from '../../game/create-game';
import { CallingChoice, firstCalling } from '../CallingChoice';
import { HeroStage } from './HeroStage';

interface Props {
  game: GameHandle;
  /** Returns what is wrong, in words, or null. */
  onCreate(name: string, classId: string, look: Appearance): Promise<string | null>;
  onBack(): void;
}

const PART_NAMES: Record<AppearancePart, string> = {
  face: 'Face',
  hair: 'Hair',
  hairColour: 'Hair colour',
  skin: 'Skin',
  eyes: 'Eyes',
};
const oneOf = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function CreateHero({ game, onCreate, onBack }: Props) {
  const [calling, setCalling] = useState(firstCalling);
  const [chosen, setLook] = useState<Appearance | null>(null);
  // Until somebody chooses, each Calling shows its own hero
  const look = chosen ?? calling.look;
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const create = async (event: MouseEvent) => {
    event.preventDefault();
    const checked = characterNameSchema.safeParse(name.trim());
    if (!checked.success) {
      setError(`${checked.error.issues[0]?.message ?? 'Choose another name'}.`);
      return;
    }
    setBusy(true);
    setError(await onCreate(checked.data, calling.id, look));
    setBusy(false);
  };
  const surprise = () => {
    const parts = APPEARANCE_PARTS.map((part) => [part, oneOf(LOOKS[part])?.id ?? look[part]]);
    setLook(Object.fromEntries(parts) as Appearance);
  };

  return (
    <HeroStage
      {...{ game, look, classId: calling.id, worn: null, title: 'New hero' }}
      action={
        <button type="button" className="quiet" onClick={onBack}>
          Back
        </button>
      }
    >
      <form className="create">
        <div className="name">
          <label>
            Name
            <input
              name="hero"
              value={name}
              maxLength={16}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              aria-invalid={error !== null}
              aria-describedby="name-error"
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
            />
          </label>
          <button type="submit" disabled={busy} onClick={(event) => void create(event)}>
            {busy ? 'One moment…' : 'Create'}
          </button>
        </div>
        <p id="name-error" role="status" className="warning">
          {error}
        </p>
        <CallingChoice chosen={calling} onChoose={setCalling} />
        {(Object.keys(PART_NAMES) as AppearancePart[]).map((part) => (
          <fieldset key={part}>
            <legend>{PART_NAMES[part]}</legend>
            <div role="radiogroup" aria-label={PART_NAMES[part]} className="choices">
              {LOOKS[part].map(({ id, name: option, ramp }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  className={ramp ? 'swatch' : 'quiet'}
                  aria-checked={look[part] === id}
                  {...(ramp && {
                    'aria-label': option,
                    title: option,
                    style: { background: ramp[ramp.length > 1 ? 3 : 0] },
                  })}
                  onClick={() => setLook({ ...look, [part]: id })}
                >
                  {ramp ? null : option}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        <button type="button" className="quiet" onClick={surprise}>
          Surprise me
        </button>
      </form>
    </HeroStage>
  );
}

import { originalLook, swatches, type Swatch } from '@astraria/content';
import {
  APPEARANCE_PARTS,
  characterNameSchema,
  type Appearance,
  type AppearancePart,
  type CharacterSave,
} from '@astraria/shared';
import { useEffect, useState, type MouseEvent } from 'react';
import type { GameHandle } from '../../game/create-game';
import { paints } from '../../game/looks';
import { ERROR_TEXTS, type GameService } from '../../network/game-service';
import { HeroPicture } from '../HeroPicture';

interface Props {
  game: GameHandle;
  service: GameService;
  onCreated(character: CharacterSave): void;
  onSignedOut(): void;
  onBack(): void;
}

const PART_NAMES: Record<AppearancePart, string> = {
  hair: 'Hair',
  skin: 'Skin',
  eyes: 'Eyes',
  outfit: 'Outfit',
};

/** The middle tone. The original look has the colour of the hero. */
function colourOf(classId: string, part: AppearancePart, { ramp }: Swatch): string {
  if (ramp.length > 0) return ramp[part === 'eyes' ? 0 : 3] ?? '';
  const paint = paints.paints[paints.heroes[classId]?.[part] ?? ''];
  return `rgb(${paint?.colours[part === 'eyes' ? 1 : 3]?.join(' ') ?? '0 0 0'})`;
}
const oneOf = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function CreateCharacter({ game, service, onCreated, onSignedOut, onBack }: Props) {
  const [classId, setClassId] = useState(() => game.classId());
  const [look, setLook] = useState<Appearance>(originalLook);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = game.classes.find(({ id }) => id === classId);

  useEffect(() => game.showHero(classId, look), [game, classId, look]);

  // Not onSubmit: a page inside a frame may be forbidden to send forms. Enter clicks the button too.
  const create = async (event: MouseEvent) => {
    event.preventDefault();
    const checked = characterNameSchema.safeParse(name.trim());
    if (!checked.success) {
      setError(checked.error.issues[0]?.message ?? 'Choose another name');
      return;
    }
    setBusy(true);
    setError(null);
    const reply = await service.ask({
      ...{ op: 'create', name: checked.data, classId, appearance: look },
    });
    setBusy(false);
    if (reply.ok && 'character' in reply) onCreated(reply.character);
    else if (!reply.ok && reply.error === 'signed-out') onSignedOut();
    else setError(ERROR_TEXTS[reply.ok ? 'unavailable' : reply.error]);
  };
  const surprise = () => {
    const parts = APPEARANCE_PARTS.map((part) => [part, oneOf(swatches[part])?.id]);
    setLook(Object.fromEntries(parts) as Appearance);
  };

  return (
    <form className="create">
      <section className="side panel">
        <h2>New character</h2>
        <label>
          Name
          <input
            name="character"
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
        <p id="name-error" role="status" className="error">
          {error}
        </p>
        <div className="heroes" role="radiogroup" aria-label="Class">
          {game.classes.map(({ id, name: className }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={id === classId}
              aria-label={className}
              onClick={() => setClassId(id)}
            >
              <HeroPicture id={`portrait-${id}`} classId={id} look={null} scale={1} />
            </button>
          ))}
        </div>
        <p className="about">
          <b>{chosen?.name}</b> {chosen?.summary}
        </p>
      </section>

      <section className="side panel">
        <div className="scroll">
          {APPEARANCE_PARTS.map((part) => (
            <fieldset key={part} className="colours">
              <legend>{PART_NAMES[part]}</legend>
              <div role="radiogroup" aria-label={PART_NAMES[part]}>
                {swatches[part].map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    role="radio"
                    aria-checked={look[part] === entry.id}
                    aria-label={entry.name}
                    title={entry.name}
                    data-original={entry.ramp.length === 0}
                    style={{ background: colourOf(classId, part, entry) }}
                    onClick={() => setLook({ ...look, [part]: entry.id })}
                  />
                ))}
              </div>
            </fieldset>
          ))}
          <button type="button" className="link" onClick={surprise}>
            Surprise me
          </button>
        </div>
        <div className="row">
          <button type="submit" disabled={busy} onClick={(event) => void create(event)}>
            {busy ? 'One moment…' : 'Create'}
          </button>
          <button type="button" className="quiet" onClick={onBack}>
            Back
          </button>
        </div>
      </section>
    </form>
  );
}

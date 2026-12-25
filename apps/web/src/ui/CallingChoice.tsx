import { startContent } from '@aetheria/content';
import type { ClassDefinition } from '@aetheria/shared';
import { PixelPicture } from './PixelPicture';

const { heroes } = startContent;
const [first] = heroes;
if (!first) throw new Error('There are no Callings');
export const firstCalling: ClassDefinition = first;

export const callingOf = (classId: string) =>
  heroes.find(({ id }) => id === classId)?.name ?? firstCalling.name;
export const portraitOf = (classId: string) =>
  `portrait-${heroes.some(({ id }) => id === classId) ? classId : firstCalling.id}`;

interface Props {
  chosen: ClassDefinition;
  onChoose(calling: ClassDefinition): void;
}

/** What a hero is good at. It stays for ever, so everything about it is said here. */
export function CallingChoice({ chosen, onChoose }: Props) {
  return (
    <fieldset className="callings">
      <legend>Calling</legend>
      <div role="radiogroup" aria-label="Calling" className="choices">
        {heroes.map((hero) => (
          <button
            key={hero.id}
            type="button"
            role="radio"
            className="item"
            aria-checked={hero === chosen}
            onClick={() => onChoose(hero)}
          >
            <PixelPicture id={portraitOf(hero.id)} scale={1} />
            <span>
              <b>{hero.name}</b>
              <small>{hero.role}</small>
            </span>
          </button>
        ))}
      </div>
      <p>{chosen.summary}</p>
      <ul className="kit" aria-label={`Skills of the ${chosen.name}`}>
        {[...chosen.skills, chosen.dash].map(({ id, name, description }) => (
          <li key={id}>
            <PixelPicture id={`icon-${id}`} scale={1} />
            <span>
              <b>{name}</b>
              <small>{description}</small>
            </span>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

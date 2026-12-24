import type { Appearance } from '@aetheria/shared';
import { HeroPicture } from './HeroPicture';

interface Props {
  classId: string;
  skill: { id: string; name: string } | null;
  look: Appearance | null;
}

/** The hero and the name of an ultimate, for the moment in which it gathers its strength. */
export function UltimateBanner({ classId, skill, look }: Props) {
  if (!skill) return null;
  return (
    <div key={skill.id} className="ultimate" data-class={classId} role="status">
      <HeroPicture id={`cut-in-${classId}`} classId={classId} look={look} scale={3} />
      <strong>{skill.name}</strong>
    </div>
  );
}

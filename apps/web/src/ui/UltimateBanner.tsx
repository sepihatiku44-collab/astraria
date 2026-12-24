import { PixelPicture } from './PixelPicture';

interface Props {
  classId: string;
  skill: { id: string; name: string } | null;
}

/** The hero and the name of an ultimate, for the moment in which it gathers its strength. */
export function UltimateBanner({ classId, skill }: Props) {
  if (!skill) return null;
  return (
    <div key={skill.id} className="ultimate" data-class={classId} role="status">
      <PixelPicture id={`cut-in-${classId}`} scale={3} />
      <strong>{skill.name}</strong>
    </div>
  );
}

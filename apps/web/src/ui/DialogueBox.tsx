import { useEffect, useState } from 'react';
import type { HudDialogue } from '../game/hud-store';
import { PixelPicture } from './PixelPicture';

interface Props {
  dialogue: HudDialogue;
  /** The key that began the talk also goes on with it. */
  interactKeys: readonly string[];
  onDone(): void;
}

/** What someone says, one part after the other. The world goes on behind it. */
export function DialogueBox({
  dialogue: { npcId, speaker, role, lines },
  interactKeys,
  onDone,
}: Props) {
  const [index, setIndex] = useState(0);
  const isLast = index >= lines.length - 1;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !interactKeys.includes(event.code)) return;
      if (isLast) onDone();
      else setIndex(index + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [interactKeys, isLast, index, onDone]);

  return (
    <section className="dialogue" role="dialog" aria-label={speaker}>
      <PixelPicture id={`portrait-${npcId}`} scale={2.5} />
      <div>
        <h2>
          {speaker} <small>{role}</small>
        </h2>
        <p aria-live="polite">{lines[index]}</p>
      </div>
      <div className="row">
        {!isLast && (
          <button type="button" className="quiet" onClick={onDone}>
            Skip
          </button>
        )}
        <button type="button" autoFocus onClick={() => (isLast ? onDone() : setIndex(index + 1))}>
          {isLast ? 'Goodbye' : 'Next'}
        </button>
      </div>
    </section>
  );
}

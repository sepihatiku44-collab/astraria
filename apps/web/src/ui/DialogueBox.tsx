import { useEffect, useState } from 'react';
import type { HudDialogue } from '../game/hud-store';
import { PixelPicture } from './PixelPicture';

interface Props {
  dialogue: HudDialogue;
  /** The key that began the talk also goes on with it. */
  interactKeys: readonly string[];
  /** agreed: accepts the quest, or takes the reward. */
  onDone(agreed: boolean): void;
}

const LAST_WORDS = { offer: 'Accept', reward: 'Take reward', none: 'Goodbye' };

/** What someone says, one part after the other. The world goes on behind it. */
export function DialogueBox({
  dialogue: { npcId, speaker, role, lines, quest },
  interactKeys,
  onDone,
}: Props) {
  const [index, setIndex] = useState(0);
  const isLast = index >= lines.length - 1;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !interactKeys.includes(event.code)) return;
      if (isLast) onDone(true);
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
        {isLast && quest && (
          <ul className="rewards" aria-label="Reward">
            {quest.rewards.map(({ picture, text }) => (
              <li key={text}>
                {picture && (
                  <PixelPicture id={picture} scale={picture.startsWith('gear') ? 0.5 : 1} />
                )}
                {text}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="row">
        {!isLast && (
          <button type="button" className="quiet" onClick={() => setIndex(lines.length - 1)}>
            Skip
          </button>
        )}
        {isLast && quest?.kind === 'offer' && (
          <button type="button" className="quiet" onClick={() => onDone(false)}>
            Not now
          </button>
        )}
        <button
          type="button"
          autoFocus
          onClick={() => (isLast ? onDone(true) : setIndex(index + 1))}
        >
          {isLast ? LAST_WORDS[quest?.kind ?? 'none'] : 'Next'}
        </button>
      </div>
    </section>
  );
}

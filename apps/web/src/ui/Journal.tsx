import type { JourneyView } from '../journey/journey-view';

interface Props {
  journey: JourneyView;
  onClose(): void;
}

/** What to do, what is done, and everything that was said, to read it again. */
export function Journal({ journey: { journal }, onClose }: Props) {
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="journal-title">
      <div className="panel journal">
        <header>
          <h2 id="journal-title">Quests</h2>
          <button type="button" autoFocus onClick={onClose}>
            Close
          </button>
        </header>
        <div className="scroll">
          {journal.map(({ id, name, done, steps }) => (
            <section key={id}>
              <h3>
                {name}
                {done && <small> Complete</small>}
              </h3>
              {steps.map(({ goal, state, count, lines }) => (
                <details key={goal} open={state === 'open'} data-state={state}>
                  <summary>
                    <i aria-hidden="true">{state === 'done' ? '✓' : '◆'}</i>
                    {goal}
                    {count && <b>{count}</b>}
                    {state === 'done' && <span className="hidden">, done</span>}
                  </summary>
                  {lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </details>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

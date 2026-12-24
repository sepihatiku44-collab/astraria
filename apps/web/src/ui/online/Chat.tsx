import { MAX_CHAT_LETTERS, type ChatLine } from '@aetheria/shared';
import { useEffect, useRef, useState, type MouseEvent } from 'react';

/** A line in the box. from = null: the game itself says it. */
export interface ChatEntry {
  id: number;
  from: Pick<ChatLine, 'playerId' | 'name'> | null;
  text: string;
}

interface Props {
  entries: readonly ChatEntry[];
  heroId: string;
  open: boolean;
  onOpen(open: boolean): void;
  onSay(text: string): void;
  onBlock(playerId: string): void;
  onReport(playerId: string): void;
}

const LINES_CLOSED = 4;

/** What people on this map say. Closed, it only shows the last lines and takes no touches. */
export function Chat({ entries, heroId, open, onOpen, onSay, onBlock, onReport }: Props) {
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<ChatEntry['from']>(null);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [entries, open]);

  const say = (event: MouseEvent) => {
    event.preventDefault();
    if (text.trim()) onSay(text.trim());
    setText('');
    onOpen(false);
  };
  const act = (action: (playerId: string) => void) => {
    if (chosen) action(chosen.playerId);
    setChosen(null);
  };

  return (
    <section className="chat" data-open={open} aria-label="Chat">
      <ol ref={list} role="log">
        {(open ? entries : entries.slice(-LINES_CLOSED)).map(({ id, from, text: line }) => (
          <li key={id}>
            {from &&
              (open && from.playerId !== heroId ? (
                <button type="button" onClick={() => setChosen(from)}>
                  {from.name}
                </button>
              ) : (
                <b>{from.name}</b>
              ))}{' '}
            {line}
          </li>
        ))}
      </ol>
      {open && chosen && (
        <div className="row" role="group" aria-label={`About ${chosen.name}`}>
          <button type="button" className="quiet" onClick={() => act(onBlock)}>
            Block {chosen.name}
          </button>
          <button type="button" className="quiet" onClick={() => act(onReport)}>
            Report
          </button>
          <button type="button" className="quiet" onClick={() => setChosen(null)}>
            Cancel
          </button>
        </div>
      )}
      {open && !chosen && (
        <form>
          <input
            autoFocus
            aria-label="Say something"
            placeholder="Say something"
            value={text}
            maxLength={MAX_CHAT_LETTERS}
            autoComplete="off"
            enterKeyHint="send"
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" onClick={say}>
            Say
          </button>
          <button type="button" className="quiet" onClick={() => onOpen(false)}>
            Close
          </button>
        </form>
      )}
    </section>
  );
}
